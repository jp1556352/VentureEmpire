# Development status — 26 December 2026

## Security and testing baseline — local, pending review

- Baseline: remote `main` at `4f657a3dfc881636b77710b28f2ddc083d2cac21`, isolated branch `codex/security-testing-baseline`. Changes are local and uncommitted; nothing has been pushed, merged or deployed. Production Supabase, Wix and Stripe settings, entitlements and prices were not changed. Earlier `8d0b518a3cb72e93e8c6623d88986f07f6e903c2` baseline references in the historical entries below are superseded.
- Server-side developer authorisation: `supabase/functions/_shared/developer-access.mjs` verifies the Supabase user token with the server-only key, rejects anonymous or malformed sessions, requires exactly one `developer_access` row (`master_access`, `test_funds`) and binds the verified Supabase email to the Wix member `loginEmail` fetched with `fieldsets=FULL`. `ve-expansion-access` adds `action:'developer'`, requires both `x-wix-token` and `x-developer-token`, and returns only server-verified permissions; missing, mismatched, unauthorised or backend-failing checks fail closed. Browser `developer-auth.js` stores its Supabase session in `sessionStorage` (clearing the legacy persistent `localStorage` key), calls the Edge Function with both tokens and no longer reads `developer_access` directly. In-memory pack toggles and solo-only `developerFunds` retain their multiplayer, member-change and rollback checks.
- Migration `20261226110000_ventureempire_server_developer_access.sql` enables/keeps row-level security, drops the previous read policy, revokes all client privileges on `developer_access` and grants select to `service_role`. Not yet applied to a live database.
- Multiplayer privilege isolation: `ve-team-account` rejects forbidden developer/test/privilege markers recursively on `create` and `save` before calling the RPC. Migration `20261226110100_ventureempire_team_privilege_isolation.sql` adds `ve_private.ve_team_payload_allowed(jsonb)` and replaces `ve_team_member` so the same check applies server-side while preserving £60,000 starting capital, one-time £15,000 join capital, revisions, approvals and delete voting. Cloud saves, public snapshots/publishing and the multiplayer save path also reject privileged payload fields. `supabase/config.toml` records `verify_jwt = false` for `ve-team-account` and `ve-team-chat` because those functions validate Wix tokens themselves.
- Price verification: catalogue and migration prices are integer pence. Continental base `199` is £1.99, not £199; the earlier £199/£299-style reading was a pence-as-pounds misread. Latest catalogue: Europe 199, Asia 398, North America 358, South America 239, Africa 318, Oceania 259, Antarctica 239 (total 2010 = £20.10), Careers 500, Industrial Revolution 700, Financial District 199, Corporate Empire 1000. Migration `20261224010000_ventureempire_expansion_access.sql` still seeds all seven continental packs at flat `199` and Corporate Empire at `500`; this seed/pricing discrepancy is documented for staging review and live settings were not changed.
- Visible branding: stale Venturely labels and URLs in `game.html`, `auth-callback.html`, `privacy.html` and `hosted-login.js` now use VentureEmpire. Internal storage keys, analytics identifiers, CSS filename and Wix collection IDs (`venturely*` / `Venturely*`) were intentionally preserved for save, backup and entitlement compatibility.
- Verification evidence: local `node --test tests/*.test.js` on Node v26.15.1 passed 173/173 with 0 failures and 0 skipped (baseline 157 + 16 new tests in `tests/developer-access.test.js`, `tests/multiplayer-isolation.test.js` and `tests/workspace.test.js`). The GitHub Actions workflow (Ubuntu, Node 24) is configured for push/PR but has not run remotely because the changes are unpushed.
- Scope decisions and residual risk: in-memory developer pack toggles remain preview-only (no persistent ownership write and no 3-argument `ve_expansion_access` RPC migration); each toggle action re-verifies server permissions. Test cash retains the existing direct solo-company behaviour and is not persisted as a marker, so a trusted `test_funds` developer could still publish a solo snapshot containing test cash. Shared team companies are created fresh on the server and cannot inherit solo saves, and privileged payload fields are rejected by the team/cloud/public guards. Full server-authoritative simulation integrity remains out of scope.
- Blocked/unverified locally: `deno`, `supabase`, `docker` and `psql` are not installed, so Edge Function runtime execution, live SQL migration/RPC application and role-scoped database checks were not run; no live Wix/Supabase browser session or remote CI run was performed. Staging migration application, Edge Function deployment and browser end-to-end verification require explicit owner approval.

---

## Historical entries (retained for audit trail; test counts reflect their dated commits)

## Information and expansion store
- Reviewed production commit 9966c5fc40ece6aa977ab46c76bf024e5e2d8052. Updated Overview and Extra features to cover the shipped sidebar features, all three modes, industry perks, rates and expansion scope. Distinguishes playable base features from developer previews and planned functionality.
- Dedicated Expansion Store retains expansions.html and lists all eleven planned prices (from the existing catalogue), 101 continental locations, and disabled Coming Soon controls. The game sidebar opens it separately to preserve active play. No checkout, payment, entitlement, backend or expansion-branch configuration changed.
- Local Node suite: 150/150 passing.

## V-Money store preview and pricing
- Based on production commit a9902480e2381d3f2288a06ad20740b90d46483f. Corporate Empire's planned public price is now £10.00, with its existing £100,000 grant unchanged. A separate Coming Soon card lists £100,000 in V-Money for £10.00.
- All twelve store controls remain disabled. No checkout, payments, backend pricing, balances, entitlements, saves or expansion branches changed.
- Local Node suite: 151/151 passing; HTML validation confirmed unique IDs and twelve disabled buttons.

## V-Money bundle range
- Based on production commit 3079c718fe864ed9a84589fed4960e0e0b684e2a. The previously proposed bundle preview was restored to the earlier release pending owner review. The owner has now approved nine V-Money amounts from £15,000 to £5 million, priced £3.00, £3.50, £7.00, £10.00, £15.00, £25.00, £50.00, £75.00 and £90.00 in ascending bundle order.
- All twenty store purchase controls are disabled. No checkout, payment, backend, entitlement or balance logic changed. Corporate Empire's £10.00 planned price remains unchanged.
- Local Node suite: 151/151 passing; HTML validation confirmed unique IDs and all twenty disabled purchase controls.

## Continental planned pricing
- Based on production commit 46ddee178998833351ccc5542de548938f34c509. Asia (20 cities) and North America (18 cities) have each doubled from £1.99 to £3.98 in public planned pricing and the shared display catalogue. All other prices, the nine V-Money previews and all disabled Coming Soon controls remain unchanged.
- No checkout, payment, backend pricing, entitlements, saves or expansion branches changed. Local Node suite: 151/151 passing.

## Proportional continental pricing
- Based on production commit 9e013772da2cf335ad3e2457a8070e097e1dfc75. Owner approved the calculated continental prices using £1.99 per ten city/polar locations (nearest penny): Europe £1.99, Asia £3.98, North America £3.58, South America £2.39, Africa £3.18, Oceania £2.59, Antarctica £2.39. Total £20.10.
- The eleven expansion and nine V-Money Coming Soon controls remain disabled, all other prices unchanged. No checkout, payments, backend pricing, entitlements, saves or expansion branches changed.
- Local Node suite: 151/151 passing, including checks for every proportional price and catalogue/store consistency.

## Career Mode · 26 December 2026

- Based on 13cf1566fd886b024d9d1fbed1c3de9b87fb5e75. See CAREERS.md for the comparison, retained catalogue and limitations. Store purchases remain disabled.
- Node 24 passed 157/157 tests, including six new tests. The screen harness uses mocked membership and permissions for access expiry, reload and sign-out.
- Outstanding checks include real browser layouts, live account and co-op sessions. Local Chromium lacked its executable. No backend migrations.
