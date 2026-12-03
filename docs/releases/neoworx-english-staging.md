# NeoWorx English candidate staging gate

This is a review specification. No image has been built or published under it and no staging or production deployment has been performed. The pinned base-image index digests were resolved from Docker Hub on 3 December 2026. See [candidate specification](neoworx-english-candidate.json) and [progress and regression register](../english-localisation.md).

The immutable application source for this specification is [`d91fcf6`](https://github.com/walberts-dev/GoHyperLevel/commit/d91fcf6906342e7ee72b65782801e341fadb641f). The JSON records its full commit and tree IDs, lockfile hash, resolved Dockerfile hash and exact local tag. The following provenance-only commit changes release documentation. Actual candidate/rollback registry digests remain required before execution.

## Immutable build record

1. After review, resolve the exact full commit on `neoworx/english-localisation`. Require a clean source tree and record that commit, its tree ID and `sha256sum package-lock.json`. Archive that commit with `git archive` into an empty temporary build directory. A build from an uncommitted working tree does not qualify.
2. In the archived Dockerfile only, replace the two `FROM` image references with the exact builder and runtime references in the JSON specification. Retain `--platform=$BUILDPLATFORM` and all build, licence and runtime instructions. Use `linux/amd64` for this candidate. If the deployment requires arm64, build and validate a separate arm64 candidate first.
3. Build with the repository Dockerfile and unchanged lockfile. Label `org.opencontainers.image.revision` with the full source commit and use `neoworx-hyperlevel:english-<full-source-commit>` as a traceable local tag. Record `docker image inspect` image ID and build metadata. Retain the source archive, exact Dockerfile, build log, test report, `LICENSE`, `NOTICE` and corresponding AGPL source.
4. If publication is separately authorised, publish once and record the registry manifest digest. Verify that digest resolves to the built revision and platform. Promote the same digest between environments. Tags alone are insufficient. Keep the known-good image available by digest. The JSON's REQUIRED fields must be resolved in the release record before execution.

## Isolated staging verification

The [staging Compose file](../../deploy/examples/neoworx-staging/compose.yaml) has no build action, uses its own named volume, binds only to localhost and requires an image reference. Before using it, validate that `CANDIDATE_IMAGE` matches a registry reference ending in `@sha256:` and 64 hexadecimal characters. Run `docker compose -f deploy/examples/neoworx-staging/compose.yaml config --quiet`. Only configuration validation was performed during localisation. The example intentionally avoids loading the repository `.env.example` and its previously reported Compose parsing failure.

Once a staging run is separately scheduled, load or pull the reviewed digest explicitly. Start only that Compose project with `up -d --no-build --pull never`. Do not use production volumes, credentials, domains, mailboxes or customer data. Use a fresh staging administrator and fictional records. For remote staging access, obtain a neutral HTTPS host and approved proxy configuration before altering the loopback example.

- [ ] Resolve all required commit, candidate digest and rollback digest fields. Verify image revision, platform, licence files and source availability.
- [ ] Confirm healthy container, `/healthz`, `/api/version`, restart behaviour, non-root application process and persistent staging data. Scan the actual candidate image and its locked dependencies under the release security process.
- [ ] Inspect the running configuration for `PGHL_SUBSCRIPTION_SIGNIN=off` and `PGHL_HOSTED=1`. Do not supply `PGHL_CHATGPT_SIGNIN_APPROVED`. With an authorised staging admin, verify `GET /api/agent/agency-settings` returns `bridge_enabled: false`. If restoring an isolated staging backup, disable it through the existing admin API before allowing any integration use. Confirm subscription features report `off_env`, and bridge pairing/use are refused. Do not connect a provider account.
- [ ] New users start in English. Existing explicit English and German preferences survive sign-in, reload, restart and image replacement. English and German appearance defaults, inherited client locks and permissions render correctly and save the original enum values.
- [ ] Review Agency projects, clients, branding, domains, snapshots, API keys, audit and integration setup. Test a restricted member and a second isolated account. Verify direct API denials as well as hidden navigation.
- [ ] Check Assistant setup and usage, Agent templates/editor/tool labels, handover checks and live tours in both languages. Confirm the English copy loads separately and German tours work without the English catalogue.
- [ ] Use synthetic invoices to review legal settings, required-field and composed rule diagnostics. Retain rule IDs, identifiers, numeric values, payment option values and original document legal wording. Compare invoice totals and finalisation permissions with the baseline.
- [ ] Check customer portal sign-in, invalid/expired links, authorised file/course/appointment routes and cross-account denial in both languages. Exercise authentication and session invalidation without real external identity-provider accounts.
- [ ] Resolve or explicitly assess every recorded security regression. A baseline origin does not establish safety. Rerun the relevant isolation harness after any fix. Complete the outstanding full-suite, privacy teardown and MCP verification before a production decision.
- [ ] Exercise the rollback on this staging project and record recovery time and verification evidence. No production approval is implied by a successful build or browser smoke run.

## Rollback rehearsal

Before an independently approved rollout, record the running known-good digest and settings, take and verify a recoverable backup of the database, uploads and data key using [Backups](../backups.md), and rehearse recovery in a separate directory. Never attach two application versions to the same writable data volume at once.

For an application rollback, stop the candidate service, set `CANDIDATE_IMAGE` to the retained known-good digest and start the same staging project with `up -d --no-build --pull never`. Retain its volume and verify health, sign-in, saved languages, permissions, portal access and disabled subscription/bridge settings again. This localisation batch introduces no schema migration. Check the actual candidate and rollback revisions for other migrations before applying this assumption to a later release. If data restoration is needed, validate the restore separately before replacing a volume. Never use `down -v` for rollback.
