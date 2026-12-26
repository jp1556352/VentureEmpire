# VentureEmpire contributor instructions

- Use current remote main as the production reference; inspect local changes and all relevant branches first.
- Use the existing architecture (static HTML/CSS/JS, Wix member/cloud-save integration, Supabase team and entitlement functions). Do not rebuild the application.
- Keep individual expansion branches intact. Never discard local work, force-push, merge, or deploy without the owner's explicit approval.
- Keep public purchases disabled and all packs labelled Coming Soon. Do not change checkout, payment settings or commercial entitlements during gameplay work.
- Protect player saves, public frozen snapshots, restricted branch funds, and account boundaries. Never commit secrets or real player data.
- Developer test access is intended for authorised solo Regular and Practice sessions, never multiplayer. Client-side flags do not establish security; developer permissions must be resolved server-side (service-role lookup, concrete Wix-email/Supabase-account binding, fail closed) and multiplayer/cloud/public payloads must not carry developer or privilege fields. Do not restore direct browser reads of `developer_access`, developer-token-only pack access without matching Wix account binding, or developer privileges in team saves. Require independent backend checks, staged tests and honest reporting of remaining gaps.
- Preserve internal storage keys and Wix collection identifiers (`venturely*` / `Venturely*`) for save and entitlement continuity; fix only stale visible branding and URLs. Expansion catalogue prices are integer pence (`199` = £1.99), not pounds.
- Node 24: run `node --test tests/*.test.js` (GitHub Actions uses Node 24 on Ubuntu). Keep failing tests visible; do not skip, delete, or weaken them. If an explicit gameplay change supersedes a test, explain it and assert the new behaviour.
- Read PROJECT-CONTEXT.md, EXPANSIONS.md, and DEVELOPMENT-STATUS.md. Update status with commit references, actual tests, and blocked work; distinguish source, pushed, applied-migration and browser-verified states. Never claim Edge Function, SQL migration or staging verification without evidence, and request owner approval before pushing, merging, deploying or changing production Supabase/Wix/Stripe settings.
- Use British English and GBP; preserve the current design palette. Confirm conflicts in requirements with Jayan.
