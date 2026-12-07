"""Verify disposable Linux amd64 release images with fictional local fixtures."""

import http.cookiejar
import ipaddress
import json
import os
from pathlib import Path
import secrets
import socket
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
import time
import urllib.error
import urllib.request
from uuid import uuid4


ROLLBACK = "sha256:1bbceac989869cea0a8577dce7e1d79fbc51e171dc6d422bceaba5d92918326c"
ROLLBACK_SOURCE = "fef7348ab829cfa9f54bb24c28ad9cc3cda2a17f"
APP_SOURCE = "e6a7bcadc6b2b33958400e712ddcd041246b02d1"


def check(condition, description):
    if not condition:
        raise RuntimeError(description)


def docker(*args):
    result = subprocess.run(["docker", *args], text=True, capture_output=True, timeout=180)
    check(result.returncode == 0, f"Docker {args[0]} failed: {result.stderr.strip()}")
    return result.stdout.strip()


def request(opener, url, method="GET", body=None, headers=None, expected=200):
    request_headers = {"Content-Type": "application/json", **(headers or {})}
    req = urllib.request.Request(url, json.dumps(body).encode() if body is not None else None,
                                 request_headers, method=method)
    try:
        response = opener.open(req, timeout=10)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        allowed = expected if isinstance(expected, tuple) else (expected,)
        check(response.code in allowed, f"{method} {req.selector}: expected {allowed}, got {response.code}")
        payload = response.read()
        return json.loads(payload) if payload and "json" in response.headers.get("Content-Type", "") else payload


def wait_for(callback, message, timeout=45):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if callback():
            return
        time.sleep(0.25)
    raise RuntimeError(message)


def responds(opener, url):
    try:
        request(opener, url)
        return True
    except (urllib.error.URLError, RuntimeError, TimeoutError):
        return False


class Session:
    def __init__(self, base, location=None):
        self.base = base
        self.location = location
        self.opener = urllib.request.build_opener(urllib.request.ProxyHandler({}),
                                                  urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, method, path, body=None, expected=200):
        headers = {"x-pghl": "1"}
        if self.location:
            headers["x-location-id"] = self.location
        return request(self.opener, self.base + path, method, body, headers, expected)


def login(base, credentials, location=None):
    session = Session(base, location)
    session.call("POST", "/api/auth/login", credentials)
    return session


def require_disabled(session):
    check(session.call("GET", "/api/agent/agency-settings")["bridge_enabled"] is False,
          "Subscription bridge is enabled")
    subscriptions = session.call("GET", "/api/ai-subscriptions")
    check(subscriptions["features"]["chatgpt"]["state"] == "off_env", "ChatGPT environment lock failed")
    session.call("POST", "/api/ai-subscriptions/chatgpt/start", {}, 403)
    session.call("POST", "/api/agent/bridge/code", {}, 403)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def browser_checks(base, credentials, location, record):
    routes = [
        ("agency/login", "Sign-in methods", "Anmeldearten"),
        ("agency/mcp-servers", "+ Custom server", "+ Eigener Server"),
        ("agency/partner-links", "Partner links", "Partner-Links"),
        ("agents/templates", "Sales Assistant", "Vertriebs-Assistent"),
    ]
    with socket.socket() as local:
        local.bind(("127.0.0.1", 0))
        port = local.getsockname()[1]
    driver_url = f"http://127.0.0.1:{port}"
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with subprocess.Popen([os.environ["NEOWORX_CHROMEDRIVER"], f"--port={port}"],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) as driver:
        try:
            wait_for(lambda: responds(opener, driver_url + "/status"), "ChromeDriver did not start", 15)
            for language, locale in (("en", "en-GB"), ("de", "de-DE")):
                options = {"binary": "/usr/bin/google-chrome", "args": [
                    "--headless=new", "--disable-dev-shm-usage", "--disable-background-networking",
                    "--disable-component-update", "--no-first-run", "--no-proxy-server", "--window-size=1440,1000",
                    "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost",
                ], "prefs": {"intl.accept_languages": locale}}
                capabilities = {"browserName": "chrome", "goog:chromeOptions": options,
                                "pageLoadStrategy": "eager", "timeouts": {"script": 8000, "pageLoad": 8000}}
                session = request(opener, driver_url + "/session", "POST",
                                  {"capabilities": {"alwaysMatch": capabilities}})["value"]["sessionId"]
                webdriver = driver_url + "/session/" + session

                def navigate(path):
                    request(opener, webdriver + "/url", "POST", {"url": base + path})

                def script(source, *args, asynchronous=False):
                    mode = "async" if asynchronous else "sync"
                    return request(opener, f"{webdriver}/execute/{mode}", "POST",
                                   {"script": source, "args": args})["value"]

                try:
                    navigate("/app")
                    check(script("""
const [credentials, language, done] = arguments;
const call = (url, method, body) => fetch(url, { method, headers: {
  'content-type': 'application/json', 'x-pghl': '1'
}, body: JSON.stringify(body) });
call('/api/auth/login', 'POST', credentials).then(login => login.ok &&
  call('/api/me/language', 'PUT', { lang: language }).then(result => result.ok)).then(done, () => done(false));
""", credentials, language, asynchronous=True), "Browser sign-in or language selection failed")
                    for route, english, german in routes:
                        navigate(f"/app/{route}?loc={location}")
                        expected = english if language == "en" else german
                        wait_for(lambda: script("""
const [language, label] = arguments;
const skip = [...document.querySelectorAll('.modal-bg button')].find(button =>
  ['Skip', 'Überspringen'].includes(button.textContent.trim()));
if (skip) { skip.click(); return false; }
return document.documentElement.lang === language && [...document.body.querySelectorAll('*')].some(element =>
  element.textContent.trim() === label && element.getClientRects().length &&
  getComputedStyle(element).visibility === 'visible');
""", language, expected), f"Browser did not show {language} copy at {route}", 20)
                        record(f"Chromium {language} {route}")
                    request(opener, webdriver + "/cookie", "DELETE")
                    navigate(f"/portal/{location}")
                    label = "Send sign-in link" if language == "en" else "Login-Link senden"
                    wait_for(lambda: script("""
return document.documentElement.lang === arguments[0] &&
  [...document.querySelectorAll('button')].some(button => button.textContent.trim() === arguments[1]);
""", language, label), f"Public portal did not show {language} copy", 20)
                    record(f"Chromium {language} public portal")
                finally:
                    request(opener, webdriver, "DELETE")
        finally:
            driver.terminate()


def rehearse(candidate, rollback_archive, report, record, temporary):
    suffix = uuid4().hex[:12]
    network = f"neoworx-alpine-{suffix}"
    original_volume, restore_volume = network + "-original", network + "-restored"
    container = network + "-app"
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    credentials = {"email": "staging-admin@example.test", "password": secrets.token_urlsafe(30)}
    member_credentials = {"email": "member@example.test", "password": secrets.token_urlsafe(30)}

    def verify_image(image, source):
        info = json.loads(docker("image", "inspect", image))[0]
        check(info["Id"] == image and info["Os"] == "linux" and info["Architecture"] == "amd64" and
              info["Config"]["Labels"]["org.opencontainers.image.revision"] == source, "Image provenance mismatch")

    def health():
        wait_for(lambda: responds(opener, base + "/healthz?strict=1"), "Strict application health failed", 45)

    def create(image, volume):
        docker("create", "--name", container, "--pull=never", "--network", network, "--ip", ip,
               "--cap-drop=ALL", "--cap-add=CHOWN", "--cap-add=FOWNER", "--cap-add=DAC_OVERRIDE",
               "--cap-add=SETUID", "--cap-add=SETGID", "--security-opt=no-new-privileges:true",
               "--mount", f"type=volume,source={volume},target=/data",
               "-e", f"PGHL_BASE_URL={base}", "-e", "PGHL_HOST=0.0.0.0", "-e", "PGHL_BEHIND_PROXY=0",
               "-e", "PGHL_SUBSCRIPTION_SIGNIN=off", "-e", "PGHL_HOSTED=1",
               "-e", "HTTP_PROXY=", "-e", "HTTPS_PROXY=", "-e", "ALL_PROXY=",
               "-e", "http_proxy=", "-e", "https_proxy=", "-e", "all_proxy=", image)

    def start():
        docker("start", container)
        health()
        check(docker("exec", container, "node", "-p", "require('node:fs').readFileSync('/proc/1/status','utf8')"
                     ".match(/^Uid:\\s+(\\d+)/m)[1]") == "1000", "Application must run as UID 1000")
        check(request(opener, base + "/api/version")["name"] == "HyperLevel", "Unexpected application version endpoint")

    verify_image(candidate, APP_SOURCE)
    try:
        docker("network", "create", "--driver", "bridge", "--internal", network)
        settings = json.loads(docker("network", "inspect", network))[0]
        check(settings["Internal"], "Staging network must be isolated from outbound access")
        subnet = next(ipaddress.ip_network(setting["Subnet"]) for setting in settings["IPAM"]["Config"]
                      if ipaddress.ip_network(setting["Subnet"]).version == 4)
        ip = str(subnet.network_address + 5)
        base = f"http://{ip}:4700"
        for volume in (original_volume, restore_volume):
            docker("volume", "create", volume)
        create(candidate, original_volume)
        start()
        report["candidate_config_digest"] = candidate
        record("Strict health, API version, internal bridge and UID 1000")

        admin = Session(base)
        admin.call("POST", "/api/auth/setup", {**credentials, "name": "Fictional Admin", "locationName": "Fictional Alpha"})
        profile = admin.call("GET", "/api/me")
        check(profile["user"]["lang"] == "en", "A new profile must default to English")
        alpha = admin.location = profile["locations"][0]["id"]
        beta = admin.call("POST", "/api/locations", {"name": "Fictional Beta"})["id"]
        first = admin.call("POST", "/api/contacts", {"first_name": "Original fixture"})["id"]
        admin.location = beta
        foreign = admin.call("POST", "/api/contacts", {"first_name": "Foreign fixture"})["id"]
        admin.location = alpha
        member_id = admin.call("POST", "/api/users", {**member_credentials, "name": "Fictional Member",
                               "locations": [alpha], "permissions": ["contacts"], "readonly": ["contacts"]})["id"]
        role = admin.call("POST", "/api/role-templates", {"name": "Fictional read-only", "permissions": ["contacts"],
                                                           "readonly": ["contacts"]})["id"]
        admin.call("POST", f"/api/role-templates/{role}/assign", {"user_ids": [member_id]})
        member = login(base, member_credentials, alpha)
        check([location["id"] for location in member.call("GET", "/api/me")["locations"]] == [alpha],
              "Restricted member can see foreign accounts")
        member.call("GET", f"/api/contacts/{foreign}", expected=404)
        member.call("DELETE", f"/api/contacts/{foreign}", expected=403)
        member.call("POST", "/api/contacts", {"first_name": "Denied write"}, 403)
        member.call("GET", "/api/users", expected=403)
        member.location = beta
        member.call("GET", "/api/contacts", expected=403)
        admin.location = beta
        check(admin.call("GET", f"/api/contacts/{foreign}")["id"] == foreign, "Foreign contact changed")
        admin.location = alpha
        record("Authentication, custom role and tenant read, write, delete and admin denials")
        public = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
        for page in ("documents", "appointments"):
            request(public, f"{base}/portal/{alpha}/{page}", expected=(401, 302, 303))
        record("Protected customer portal routes deny unauthenticated access")
        require_disabled(admin)
        record("ChatGPT start and bridge pairing denied")

        browser_checks(base, credentials, alpha, record)
        docker("restart", container)
        health()
        admin = login(base, credentials, alpha)
        check(admin.call("GET", "/api/me")["user"]["lang"] == "de", "German preference lost after restart")
        require_disabled(admin)
        admin.call("PUT", "/api/me/language", {"lang": "en"})
        check(admin.call("POST", "/api/admin/backups", {}).get("name"), "Native snapshot missing")
        backup = temporary / "backup"
        backup.mkdir(mode=0o700)
        docker("stop", container)
        docker("cp", f"{container}:/data/.", str(backup))
        check((backup / "secret").is_file(), "Stopped backup is missing key material")
        with sqlite3.connect((backup / "pghl.db").as_uri() + "?mode=ro", uri=True) as database:
            check(database.execute("PRAGMA integrity_check").fetchall() == [("ok",)], "Backup integrity check failed")
        record("Native snapshot and stopped full-volume backup with SQLite integrity")

        start()
        admin = login(base, credentials, alpha)
        marker = admin.call("POST", "/api/contacts", {"first_name": "Post-backup marker"})["id"]
        admin.call("PUT", "/api/me/language", {"lang": "de"})
        docker("stop", container)
        docker("rm", container)
        docker("image", "load", "--input", str(rollback_archive))
        verify_image(ROLLBACK, ROLLBACK_SOURCE)
        before = time.monotonic()
        create(ROLLBACK, original_volume)
        start()
        admin = login(base, credentials, alpha)
        check(admin.call("GET", "/api/me")["user"]["lang"] == "de", "Rollback lost the saved German preference")
        admin.call("GET", f"/api/contacts/{first}")
        admin.call("GET", f"/api/contacts/{marker}")
        require_disabled(admin)
        report["rollback_config_digest"] = ROLLBACK
        report["rollback_seconds"] = round(time.monotonic() - before, 2)
        record("Rollback preserved both fictional fixtures, language and disabled subscription features")
        docker("stop", container)
        docker("rm", container)

        before = time.monotonic()
        create(candidate, restore_volume)
        docker("cp", str(backup) + "/.", f"{container}:/data/")
        start()
        admin = login(base, credentials, alpha)
        check(admin.call("GET", "/api/me")["user"]["lang"] == "en", "Restore lost the earlier English preference")
        admin.call("GET", f"/api/contacts/{first}")
        admin.call("GET", f"/api/contacts/{marker}", expected=404)
        require_disabled(admin)
        report["restore_seconds"] = round(time.monotonic() - before, 2)
        record("Separate-volume restore retained earlier data and language and excluded the later marker")
    finally:
        for args in (("rm", "-f", container), ("volume", "rm", original_volume, restore_volume),
                     ("network", "rm", network)):
            subprocess.run(["docker", *args], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20)


def main():
    candidate_path, rollback, output = map(Path, sys.argv[1:])
    report = {"status": "incomplete", "checks": []}

    def save():
        output.write_text(json.dumps(report, indent=2) + "\n")

    def record(description):
        print(description, flush=True)
        report["checks"].append(description)
        save()

    with TemporaryDirectory(prefix="neoworx-fixtures-") as temporary:
        try:
            rehearse(candidate_path.read_text().strip(), rollback, report, record, Path(temporary))
            report["status"] = "passed"
        except Exception as error:
            report.update(status="failed", error=str(error))
            raise
        finally:
            save()


if __name__ == "__main__":
    main()
