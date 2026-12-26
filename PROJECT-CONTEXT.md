# VentureEmpire project context

Source: https://github.com/jp1556352/VentureEmpire
Production: https://jp1556352.github.io/VentureEmpire/
Landing: https://jp1556352.github.io/VentureEmpire/landing.html
Notion project context was searched but no matching accessible pages were found. OneDrive and laptop-local worktrees are not available in this cloud environment. Historical requirements below should be reconciled with current code and newer explicit decisions. Current remote `main` baseline for the 26 December 2026 security/testing review: `4f657a3dfc881636b77710b28f2ddc083d2cac21`; the local changes in that review are pending staging and owner approval (see DEVELOPMENT-STATUS.md).

## Core simulation
- Regular and Practice stay separate; preserve saves. Weekly simulation and single active location; use Swap location rather than controlling many locations at once.
- UK unlock £500,000; overseas unlock £1,000,000. Amesbury included. New branch restricted grant £50,000, separate local and shared pots, unrestricted direct funding.
- Shared product catalogue across branches exists in current source; local stock/sales/staff remain distinct. Clarify exact catalogue policy before changing it.
- Random weekly location events; annual purchase freeze weeks 15–17. Auto-restock adds 5% to batch cost.
- Expert / High / Standard / Easy tax base 45/30/15/5%. Current source uses per-location difficulty and Standard for new branches. Preserve per-location settings.
- AI rivals enter every 15 weeks; entrants target at least 130% of local player market value, unique names where possible. Current source caps active rivals at ten by lowest rank; earlier oldest-removal requirement conflicts and needs confirmation. Current source removed a blanket competition demand penalty; two older tests disagree. Clarify intended difficulty and challenge before changing economic balance.
- Whole-pound price controls, searchable predefined shapes, market value wording, quality/price market map and bar charts where appropriate.
- Dark #15152B workspace, muted dark green cards, readable white text, two-column calendar and responsive ultrawide layouts.

## Accounts, teams and public views
- Google sign-in is desired; actual provider setup unverified. Wix-hosted member login and Wix cloud saves in current source.
- Multiplayer is one cooperative company (suffix -MP). £60,000 starting base, £15,000 for each newly joined teammate once. Link joins directly. Existing deletion vote currently permits one Yes; any intended unanimous change requires owner confirmation. Server/Edge validation rejects developer, test and privilege fields on team `create`/`save`; client cloud-save, public-snapshot and multiplayer paths reject them too.
- Public business is an immutable read-only snapshot, with product deduplication; private changes never mutate an existing published item. Developer/test or privilege payloads are not publishable.
- Developer tools have individual and all-pack activation/deactivation, £100k/£1m/£10m/£100m/£1bn test funds, Regular/Practice solo support. Permissions are resolved only by the `ve-expansion-access` Edge Function using the service-role lookup, with the Supabase developer account email bound to the signed-in Wix member's `loginEmail`; the browser uses `sessionStorage` and never reads `developer_access`. Pack toggles stay in memory and test funds are blocked in multiplayer. No privileges in multiplayer; do not grant ownership just for testing.
- Keep existing internal storage keys and Wix collection identifiers (`venturelyBusiness`, `venturelyPractice`, `venturelyDeviceBackups`, `VenturelyBusinessSaves`, `VenturelyPublicBusinesses`) unchanged for save and entitlement compatibility; correct only stale visible branding. Expansion catalogue prices are integer pence (`199` = £1.99), with the stale migration seed discrepancy documented in EXPANSIONS.md.
- Commercial availability is Coming Soon for all packs and nine V-Money previews. Purchases remain disabled. Preserve entitlements, production prices and player data; the local-only `?ve-test-expansion=europe` override works only on localhost/127.0.0.1 and grants no ownership.
