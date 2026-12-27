# Factory Floor implementation plan

The Industrial Development Plan calls for a review and the preset interface in Phase 1. This branch stops there. The reference is main at `ced0082`, including the mobile shell, team pack checks and in-app expansion catalogue. The unmodified Node 24 suite passed 165 tests. The separate expansion prototypes and warehouse work were inspected without merging branches.

## Findings and boundaries

| Area | Existing owner | Consequence for the floor |
| --- | --- | --- |
| Navigation and saves | `index.html`, `script.js` | Use the existing workspace, hash routing, heading focus and escaping. Regular and Practice have separate device saves. Viewing must never call `finish`, `save`, `advance` or a purchase handler. |
| Products and sites | `studio.js`, `simulation.js` (`designs`, `launch`, `syncCatalogue`, `swapLocation`) | Industries can mix goods and services. The active site has a catalogue, warehouse, workforce and finances. Read the active site's products and capacity when opening a view. Rebuild after a change of company or site. |
| Stock and costs | `growth.js`, `simulation.js` (`manufacture`, `fulfil`, `reservedStock`, `tradeWeek`, `transaction`) | Batches and automatic restocks add stock. Sales can consume stock or trigger made-to-order production. Weekly production is recorded in money. Never display it as a unit count. |
| Logistics and staff | `strategy.js`, `simulation.js` (`orderSupply`, `closeSupply`, `closeContracts`, `staffPower`, `productionFactor`) | Suppliers deliver finished units. Operations, morale and other roles affect existing calculations. Base businesses have no raw-material ledger, per-station staffing or real-time machine states. Illustrations cannot establish these facts. |
| Industrial Revolution | `locations.js`, `simulation.js` (`factoryLayout`, `buildFactory`), `expansion-access.js` | The three-machine preview and industrial materials belong to the gated prototype. Its layout has no throughput effect. Leave the preview, purchase controls and saved layouts untouched. |
| Accounts and teams | `cloud-saves.js`, `coop.js`, `public-businesses.js` | Wix sync, Supabase room revisions and frozen snapshots must receive no view state. Observe existing location access. Do not reuse a previous team's selection or open a public snapshot as a game. |

## Phase 1 build order

1. Add a conditional **Factory Floor** workspace link beside Warehouse and a guarded `#factory-floor` route. A company qualifies when it has at least one product in Electronics, Automotive, Clothing, Food & Drink, Accessories or Other. Other is the game's general goods category and its legacy default. Exclude Software, Services and unknown categories. A paused product can still have physical stock. A stale link should explain how to find Products without creating a factory.
2. Derive a disposable preset for each qualifying product. Map processing and assembly equipment to its category. Use local warehouse capacity only to determine how many storage racks to illustrate. Keep stock quantities, staffing, machine activity and output out of the picture's claims. Avoid a new save schema or a requirement to own the expansion.
3. Draw the ten stages in the brief with Canvas 2D. Use the same ordered coordinates for conveyors, pallet routes, station controls and keyboard order. Fold the route on narrow screens. Keep visible labels, station descriptions and product selection in HTML so the flow works without canvas. Support zoom and scrolling without moving equipment. Discard observers on navigation, cap the drawing buffer and run no timer.
4. Update `index.html`, `script.js`, the guide and legacy hash redirects. Ship the renderer and its scoped CSS in the same offline shell revision. No new production dependencies, backend operations or data migrations.
5. Test the unchanged economy before and after viewing, physical and mixed catalogues, missing data, locked locations, team isolation, old saves, direct routes and offline restart. Inspect keyboard, touch, reduced-motion, narrow and ultrawide layouts in Chromium. Keep results and the release state in `DEVELOPMENT-STATUS.md`.

## Later phases and verification gates

| Phase | Work after Phase 1 | Check before moving on |
| --- | --- | --- |
| 2. Animation | Add a bounded renderer clock, pause, speed, low-power and reduced-motion options. Stop when hidden. Start with representative motion fixtures. | Pausing or changing visual speed leaves all business values unchanged. |
| 3. Simulation data | Capture actual completed activity by site and product at batch, fulfilment, supplier and contract boundaries. Keep missing metrics unavailable. Separate made, delivered, sold, missed and reserved units. | Reconcile opening stock plus additions minus withdrawals to closing stock. Test shortages and full stores without inventing raw-material rules. |
| 4. Progression and learning | Tie the five visual stages to agreed investment and capacity criteria. Explain observed constraints and simplified mechanics. | Reloading or changing sites shows the earned stage without granting capacity or cash. |
| 5. Industrial editor | Version existing layouts, retain automatic presets and validate grid connections, access, rotation, collisions and routes. Preview costs, undo, redo and confirm. Enforce the existing solo and team entitlement rules on writes. | No charge on cancel, invalid edits or lost access. Old factories recover and a borrowed pack stays in its room. |
| 6. Efficiency | Model transport, queue limits, downtime and storage in the simulation. Show the contributing factors and bound effects against the automatic layout. | Compare identical orders and inputs. Reconcile ledger, stock, margins and output. |
| 7. Equipment | Introduce specialist machinery with explicit trade-offs, investment and compatibility rules. | Confirm equipment cannot duplicate benefits or guarantee higher profit. |
| 8. Validation | Balance repeated seeded runs, profile lower-powered devices and test upgrades, offline saves, account changes, team access loss and public snapshots. | Record failures and release evidence separately. Obtain owner approval for merge and deployment. |

Maintenance, energy management, sustainability, multiple-factory allocation, further research, scheduling and safety training remain future work.
