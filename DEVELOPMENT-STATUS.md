# Development status — 26 December 2026

- Production source baseline: 8d0b518a3cb72e93e8c6623d88986f07f6e903c2.
- The five outstanding regression failures are resolved: two AI tests now cover rival learning, price response, market share and the deliberate removal of a blanket demand penalty; the location test covers mirrored catalogue and independent stock/staff; two current cooperative tests exercise solo isolation, join capital and revision conflicts. Legacy turn logic retains its own tests.
- Live database verification used synthetic team identities in a rolled-back subtransaction: non-member rejection, single £15,000 join grant, optimistic revision conflict and cleanup passed.
- Live migration 20261226100528 restricted developer permission reads to the owner, excluded anonymous sessions, and preserved read-only client privileges. Verified with role-scoped tests.
- Developer test cash validates the session and target before and after permission checks; failed saves roll back changes and backups. The separate dual-session server-side developer-access candidate is not in this release: staged verification and explicit account binding are still required before client cutover.
- Private team/chat tables are inaccessible directly to client roles. Privileged team/chat RPCs are service-only. Supabase's leaked-password protection requires Pro or above; no plan change made. Full server-authoritative simulation integrity and authenticated browser end-to-end verification remain future work. Public purchases remain disabled.

## Information and expansion store
- Reviewed production commit 9966c5fc40ece6aa977ab46c76bf024e5e2d8052. Updated Overview and Extra features to cover the shipped sidebar features, all three modes, industry perks, rates and expansion scope. Distinguishes playable base features from developer previews and planned functionality.
- Dedicated Expansion Store retains expansions.html and lists all eleven planned prices (from the existing catalogue), 101 continental locations, and disabled Coming Soon controls. The game sidebar opens it separately to preserve active play. No checkout, payment, entitlement, backend or expansion-branch configuration changed.
- Local Node suite: 150/150 passing.

## V-Money store preview and pricing
- Based on production commit a9902480e2381d3f2288a06ad20740b90d46483f. Corporate Empire's planned public price is now £10.00, with its existing £100,000 grant unchanged. A separate Coming Soon card lists £100,000 in V-Money for £10.00.
- All twelve store controls remain disabled. No checkout, payments, backend pricing, balances, entitlements, saves or expansion branches changed.
- Local Node suite: 151/151 passing; HTML validation confirmed unique IDs and twelve disabled buttons.

## V-Money bundle range
- Based on production commit f0262c1fe25e90289d1d1483f3b54892b9bcbdbd. Expanded the store preview to nine V-Money amounts from £15,000 to £5 million. The approved £15,000 (£3.00) and £100,000 (£10.00) prices are displayed; seven other prices are marked Price TBC.
- All twenty store purchase controls are disabled. No checkout, payment, backend or balance logic changed. Corporate Empire's £10.00 planned price remains unchanged.
- Local Node suite: 151/151 passing; HTML validation confirmed unique IDs and all twenty disabled purchase controls.
