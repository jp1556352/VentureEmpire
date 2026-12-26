# Expansion scope and state

Current remote main baseline: 4f657a3dfc881636b77710b28f2ddc083d2cac21 (26 December 2026). The local security/testing changes described in DEVELOPMENT-STATUS.md are pending review and deployment; this file records source scope and planning metadata, not live end-to-end verification. All eleven packs are planned, publicly view-only, and marked Coming Soon. Prices are planning metadata in GBP, not active checkout.

| Pack | Planned price | Baseline source status |
|---|---:|---|
| Europe | £1.99 | Continental markets integrated |
| North America | £3.58 | Continental markets integrated |
| South America | £2.39 | Continental markets integrated |
| Asia | £3.98 | Continental markets integrated |
| Africa | £3.18 | Continental markets integrated |
| Oceania | £2.59 | Continental markets integrated |
| Antarctica | £2.39 | Limited polar contract mechanism |
| Careers | £5.00 | Partial: 200 generated career options; salary/progression prototype, not product-industry gameplay |
| Industrial Revolution | £7.00 minimum | Partial: factory state, materials and research; animated layout not tied to production |
| Financial District | £1.99 | Partial: fictional fixed deposits and bonds, broader simulation incomplete |
| Corporate Empire | £10.00 | Partial: £100,000 one-off grant and planning records, no subsidiary economic effects |

The separate V-Money preview lists nine fictional business-fund bundles from £15,000 to £5,000,000. Approved planned prices: £15,000 for £3.00, £25,000 for £3.50, £50,000 for £7.00, £100,000 for £10.00, £250,000 for £15.00, £500,000 for £25.00, £1,000,000 for £50.00, £2,500,000 for £75.00, £5,000,000 for £90.00. It is not an expansion, and no checkout or balance-crediting feature is enabled. Backend pricing and entitlements are unchanged.

Continental planned prices use £1.99 per ten city or polar locations, rounded to the nearest penny for the current location counts; the seven planned prices total £20.10.

Catalogue and migration prices are stored as integer minor units (pence), not pounds: `199` represents £1.99, `500` represents £5.00, `700` represents £7.00, and Corporate Empire's `1000` represents £10.00. The earlier audit figures of £199/£299 for continental packs were a pence-as-pounds misread.

Known backend seed discrepancy for review: migration `20261224010000_ventureempire_expansion_access.sql` seeds all seven continental packs at flat `199` pence (Europe £1.99, Asia £1.99, North America £1.99, South America £1.99, Africa £1.99, Oceania £1.99, Antarctica £1.99), Corporate Empire at `500` pence (£5.00), Careers at `500` pence, Industrial Revolution at `700` pence, and Financial District at `199` pence. The latest source catalogue instead uses Europe `199`, Asia `398`, North America `358`, South America `239`, Africa `318`, Oceania `259`, Antarctica `239`, Corporate Empire `1000`, Careers `500`, Industrial Revolution `700`, Financial District `199`. Production settings and prices were not changed in this baseline; reconcile the seed in staging before enabling any purchase path.

The shared continental system contains 101 cities with regional data and a selector. Persist stable IDs, local currency quotes and the £1m overseas unlock. Developer toggles are in-memory, require server-verified developer permissions, are revoked in multiplayer, and must never convert to ownership. The `?ve-test-expansion=europe` override is restricted to localhost/127.0.0.1, is not saved, and grants no permanent ownership or multiplayer privilege.
Industrial Revolution priority: an actual editable factory floor with connected stations/conveyors; materials moving through valid routes; machine capacities, bottlenecks, downtime, costs and inventory changes derived from real simulation state. Test production, warehouse reconciliation, save/reload and invalid layouts.
Careers priority: review the existing brief and 200 career entries, industry-specific products, equipment and progression rather than generic fixed salaries.
Corporate Empire: grant once according to approved rules, then genuine subsidiary and executive effects and budgets. Financial District must remain entirely fictional simulation; review approved scope. Antarctica: expand beyond the lone contract based on approved design rather than invent geography.
All feature work must wait for the agreed verification baseline and staging review.
