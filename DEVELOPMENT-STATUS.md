# Development status — 26 December 2026

- Production source baseline: 8d0b518a3cb72e93e8c6623d88986f07f6e903c2.
- The five outstanding regression failures are resolved: two AI tests now cover rival learning, price response, market share and the deliberate removal of a blanket demand penalty; the location test covers mirrored catalogue and independent stock/staff; two current cooperative tests exercise solo isolation, join capital and revision conflicts. Legacy turn logic retains its own tests.
- Live database verification used synthetic team identities in a rolled-back subtransaction: non-member rejection, single £15,000 join grant, optimistic revision conflict and cleanup passed.
- Live migration 20261226100528 restricted developer permission reads to the owner, excluded anonymous sessions, and preserved read-only client privileges. Verified with role-scoped tests.
- Developer test cash validates the session and target before and after permission checks; failed saves roll back changes and backups. The separate dual-session server-side developer-access candidate is not in this release: staged verification and explicit account binding are still required before client cutover.
- Private team/chat tables are inaccessible directly to client roles. Privileged team/chat RPCs are service-only. Supabase's leaked-password protection requires Pro or above; no plan change made. Full server-authoritative simulation integrity and authenticated browser end-to-end verification remain future work. Public purchases remain disabled.
