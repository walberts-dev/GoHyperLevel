# WVOS mobile command-centre upgrade

Reviewed: 2026-12-15

This is an extension specification and implementation backlog for the recovered
WVOS source at `C:\WVOS\dashboard`. The recovered source and runtime remain
authoritative; no duplicate dashboard or replacement implementation is created.

## Verified current state

- Source: `C:\WVOS\dashboard`, repository `walberts-dev/wvos-visual-command-centre`, development branch `codex/wvos-holiday-mobile-20261215`, commit `0b77c903bfbff340da3a9a00697494c8a432e261`.
- Local endpoint: `http://127.0.0.1:4186`; existing launcher and desktop shortcut are preserved.
- Local health, bootstrap and persistence checks pass; preserved state is 43 decisions, 7 actions and 1 project.
- Original syntax and test suite pass 62/62.
- Viewport metadata, mobile markup, ARIA labels and responsive CSS are present.
- Touch/visual browser validation passes with signed Chrome desktop and iPhone 13 emulation; no external requests were observed.
- Portfolio recovery coordination (2026-12-15): NeoStorage's recovered visual/STOWIE candidate is founder-approved and reconciled in a private branch with a protected Vercel preview; WVOS source, runtime data and hosted-access gate were not modified by that recovery.

## Implemented in the preserved checkout

- Five primary sections now render as Home, Ventures, Systems, AI and More while
  preserving the existing secondary views in the More panel.
- Issue detail cards now expose affected venture/system, origin, verified or
  suspected root cause, timestamp, impact, recommended resolution, owner,
  status and authoritative source.
- `Resolve with AI` creates a sanitized JSON diagnostic packet and copies it to
  the clipboard only. It does not send data, call an AI provider or mutate
  WVOS records.
- The standalone web manifest uses the preserved WVOS icon assets for mobile
  home-screen installation.
- The new targeted browser test is
  `tests/browser/holiday-upgrade.mjs`; the full Node suite and targeted suite
  pass 64/64.

## UI gap audit

The recovered `public/app.js` now renders the requested five-section model while
retaining the original routes behind progressive disclosure:

1. Home: executive overview and no more than three urgent priorities.
2. Ventures: venture status, evidence and next actions.
3. Systems: infrastructure, integrations, deployments and workflow health.
4. AI: contextual diagnostic packets, approvals and execution status.
5. More: registers, documents, settings and secondary resources.

The existing source-link and action-centre patterns are reused for issue
traceability. The copy-only diagnostic packet is intentionally provider-
independent and approval-gated.

## Safe implementation contract

- Keep all existing routes, records, decision history, launcher behavior and
  local persistence intact.
- Add the five-section shell only by regrouping existing views; do not delete
  existing views or alter record identifiers.
- Keep Home exception-driven: at most three urgent items, each with a status,
  evidence date and source link. Unknown or stale metrics must be labelled.
- Add a contextual `Resolve with AI` action to issue/action cards. It must
  generate a sanitized packet containing issue, venture/system, origin,
  verified or suspected cause, timestamp, impact, recommended outcome,
  responsible party, status and authoritative source link.
- Copying a packet to ChatGPT or another LLM is the initial integration. No
  credentials, applicant/customer data, raw service-account material or
  autonomous production action may enter the packet.
- Any future execution bridge must require founder approval, record dispatch
  and completion status, and verify the claimed resolution against the source.
- Hosted access requires authentication/RBAC, HTTPS, CSRF protection, private
  app binding behind a reverse proxy, isolated PostgreSQL persistence, secret
  management, backups, restore testing, monitoring and mobile browser
  acceptance. The local loopback server must not be exposed directly.

## Remaining implementation gates

- **Rollback:** the pre-change `public/app.js` copy is preserved at
  `C:\WVOS\rollback\app.js.rollback-20261215-113859`; the source
  repository is committed locally at `0b77c903bfbff340da3a9a00697494c8a432e261`
  on the development branch and remains unpushed.
- **Hosted target:** approve `wvos.neoworx.ai`, DNS, hosting placement and
  authenticated access policy. No deployment target is currently authorized.
- **Identity and data:** approve the founder/admin identity model, isolated
  database and read-only Google sync acceptance.
- **Mobile acceptance:** local desktop and iPhone emulation pass. Hosted mobile
  acceptance remains required after an authorized HTTPS deployment.
- **Recovery:** complete staged backup/restore and monitoring acceptance before
  any hosted publication.

## Holiday priority

The five-section shell and issue traceability are the smallest useful WVOS
upgrade. The provider-independent AI execution bridge remains deferred until
secure hosted access and NTOS completion are not at risk.
