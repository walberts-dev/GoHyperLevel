[CmdletBinding()]
param(
  [string]$HostName = 'vps01.neoworx.ai',
  [string]$User = 'root',
  [string]$IdentityFile,
  [switch]$AllowInteractive,
  [string]$OutputPath = (Join-Path (Get-Location) 'docs/releases/evidence/2026-12-14-rackzar-read-only-attestation.txt')
)

$ErrorActionPreference = 'Stop'

$remoteScript = @'
set -u
emit() { printf '%s=%s\n' "$1" "$2"; }
safe_count() { "$@" 2>/dev/null | wc -l | tr -d ' '; }

emit attestation_scope 'read-only'
emit utc_time "$(date -u +%Y-%m-%dT%H:%M:%SZ)"
emit hostname "$(hostname 2>/dev/null || true)"
emit kernel "$(uname -srmo 2>/dev/null || true)"
emit uid "$(id -u 2>/dev/null || true)"

if command -v apt >/dev/null 2>&1; then
  upgradable="$(apt list --upgradable 2>/dev/null | tail -n +2 | sed '/^$/d' | wc -l | tr -d ' ')"
  security="$(apt list --upgradable 2>/dev/null | tail -n +2 | grep -Ei 'security|ubuntu.*security|debian.*security' | wc -l | tr -d ' ')"
  emit apt_upgradable_count "$upgradable"
  emit apt_security_update_count "$security"
else
  emit apt_upgradable_count unavailable
  emit apt_security_update_count unavailable
fi
if [ -e /var/run/reboot-required ]; then emit reboot_required true; else emit reboot_required false; fi

if command -v docker >/dev/null 2>&1; then
  emit docker_server_version "$(docker version --format '{{.Server.Version}}' 2>/dev/null || echo unavailable)"
  emit docker_compose_version "$(docker compose version --short 2>/dev/null || echo unavailable)"
  echo '[docker_containers]'
  docker ps -a --format 'name={{.Names}}|image={{.Image}}|status={{.Status}}|ports={{.Ports}}' 2>/dev/null || true
  echo '[docker_networks]'
  docker network ls --format 'name={{.Name}}|driver={{.Driver}}' 2>/dev/null || true
  echo '[docker_volumes]'
  docker volume ls --format 'name={{.Name}}|driver={{.Driver}}' 2>/dev/null || true
  echo '[docker_images_security_reference]'
  for ref in 'neoworx-hyperlevel:node2240-candidate-20261214' 'neoworx-hyperlevel:english-501e100-teamcal-r35'; do
    docker image inspect "$ref" --format 'ref={{.RepoTags}}|id={{.Id}}|digest={{index .RepoDigests 0}}' 2>/dev/null || echo "ref=$ref|status=not-present"
  done
  emit docker_disk_summary "$(docker system df --format '{{.Type}}={{.Size}}' 2>/dev/null | tr '\n' ';' || echo unavailable)"
else
  emit docker_server_version unavailable
  emit docker_compose_version unavailable
fi

echo '[listen_sockets]'
if command -v ss >/dev/null 2>&1; then ss -ltnp 2>/dev/null || true; else netstat -ltnp 2>/dev/null || true; fi

emit disk_root "$(df -h / 2>/dev/null | tail -n 1 | tr -s ' ' || true)"
emit disk_data "$(df -h /var/lib/docker 2>/dev/null | tail -n 1 | tr -s ' ' || true)"
emit memory "$(free -h 2>/dev/null | awk '/^Mem:/ {print $2" total, "$3" used, "$7" available"}' || true)"

echo '[dns]'
for name in app.neoworx.ai aios.neoworx.ai vps01.neoworx.ai; do
  if command -v getent >/dev/null 2>&1; then
    printf '%s=' "$name"; getent ahostsv4 "$name" 2>/dev/null | awk '{print $1}' | sort -u | tr '\n' ','; printf '\n'
    printf '%s_ipv6=' "$name"; getent ahostsv6 "$name" 2>/dev/null | awk '{print $1}' | sort -u | tr '\n' ','; printf '\n'
  else
    emit "$name" unavailable
  fi
done

echo '[https]'
for url in https://app.neoworx.ai/healthz https://aios.neoworx.ai/healthz; do
  printf '%s=' "$url"
  curl -ksS --max-time 15 -o /dev/null -w 'http=%{http_code}|remote=%{remote_ip}|tls_verify=%{ssl_verify_result}\n' "$url" 2>/dev/null || echo 'request=failed'
done

echo '[caddy_validation]'
caddy_seen=0
if command -v docker >/dev/null 2>&1; then
  for container in $(docker ps --format '{{.ID}} {{.Names}}' 2>/dev/null | awk '$2 ~ /caddy|proxy/ {print $1}'); do
    caddy_seen=1
    if docker exec "$container" caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1; then
      emit "caddy_${container}" PASS
    else
      emit "caddy_${container}" FAIL_OR_UNAVAILABLE
    fi
  done
fi
if [ "$caddy_seen" -eq 0 ]; then emit caddy_container none_found; fi

echo '[compose_files_and_units]'
find /opt /srv /root /etc -maxdepth 4 -type f \( -name 'docker-compose.yml' -o -name 'docker-compose.yaml' -o -name 'compose.yml' -o -name 'compose.yaml' \) -printf '%p\n' 2>/dev/null | sort -u | head -100
if command -v systemctl >/dev/null 2>&1; then
  systemctl list-timers --all --no-legend 2>/dev/null | awk '{print $1"|"$2"|"$3"|"$4"|"$5"|"$6}' | head -100 || true
  systemctl list-units --type=service --all --no-legend 2>/dev/null | awk '{print $1"|"$3"|"$4}' | grep -Ei 'caddy|docker|postgres|n8n|backup|health|restic' | head -100 || true
fi

echo '[backup_and_monitoring_paths]'
for dir in /root/backups /var/backups /opt/backups /srv/backups /etc/healthchecks /etc/cron.d /etc/systemd/system; do
  if [ -d "$dir" ]; then
    echo "DIR=$dir"
    find "$dir" -maxdepth 3 -type f \( -iname '*backup*' -o -iname '*restic*' -o -iname '*health*' -o -iname '*monitor*' \) -printf '%p|%s bytes|%TY-%Tm-%TdT%TH:%TM:%TSZ\n' 2>/dev/null | sort -u | head -100
  fi
done

echo '[production_data_mounts]'
if command -v docker >/dev/null 2>&1; then
  for container in $(docker ps -a --format '{{.ID}}' 2>/dev/null); do
    docker inspect "$container" --format 'container={{.Name}}|image={{.Config.Image}}|mounts={{range .Mounts}}{{.Source}}->{{.Destination}}(rw={{.RW}});{{end}}' 2>/dev/null || true
  done
fi

emit prohibited_actions 'No apt update/upgrade, reboot, restart, install, write or configuration change performed'
'@

$sshTarget = "$User@$HostName"
$sshArgs = @('-o', 'StrictHostKeyChecking=yes', '-o', 'LogLevel=ERROR')
if (-not $AllowInteractive) { $sshArgs += @('-o', 'BatchMode=yes') }
if ($IdentityFile) {
  $resolved = [System.IO.Path]::GetFullPath($IdentityFile)
  if (-not (Test-Path -LiteralPath $resolved -PathType Leaf)) { throw "Identity file not found: $resolved" }
  $sshArgs += @('-o', 'IdentitiesOnly=yes', '-i', $resolved)
}

$parent = Split-Path -Parent $OutputPath
if ($parent) { New-Item -ItemType Directory -Force -Path $parent | Out-Null }
$remoteScript | & ssh @sshArgs $sshTarget 'bash -s' | Tee-Object -FilePath $OutputPath
if ($LASTEXITCODE -ne 0) { throw "SSH attestation failed with exit code $LASTEXITCODE" }
Write-Output "Attestation saved to $OutputPath"
