# VentureEmpire contributor instructions

- Use current remote main as the production reference; inspect local changes and all relevant branches first.
- Use the existing architecture (static HTML/CSS/JS, Wix member/cloud-save integration, Supabase team and entitlement functions). Do not rebuild the application.
- Keep individual expansion branches intact. Never discard local work, force-push, merge, or deploy without the owner's explicit approval.
- Keep public purchases disabled and all packs labelled Coming Soon. Do not change checkout, payment settings or commercial entitlements during gameplay work.
- Protect player saves, public frozen snapshots, restricted branch funds, and account boundaries. Never commit secrets or real player data.
- Developer test access is intended for authorised solo Regular and Practice sessions, never multiplayer. Client-side flags do not establish security; require independent backend checks, staged tests and honest reporting of remaining gaps.
- Node 24: run `node --test tests/*.test.js`. Keep failing tests visible; do not skip, delete, or weaken them. If an explicit gameplay change supersedes a test, explain it and assert the new behaviour.
- Read PROJECT-CONTEXT.md, EXPANSIONS.md, and DEVELOPMENT-STATUS.md. Update status with commit references, actual tests, and blocked work; distinguish source, pushed and browser-verified states.
- Use British English and GBP; preserve the current design palette. Confirm conflicts in requirements with Jayan.
