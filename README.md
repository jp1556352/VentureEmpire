# VentureEmpire

[Play VentureEmpire](https://jp1556352.github.io/VentureEmpire/) · [Landing page](https://jp1556352.github.io/VentureEmpire/landing.html) · [Try practice mode](https://jp1556352.github.io/VentureEmpire/?practice=1)

Start with £50,000 and compete with three simulated companies. Choose your headquarters from 23 UK locations, including Amesbury. Pick an industry, launch a product and choose **Advance week** to make a trading decision. Time passes only when you choose a plan. You can cancel and keep preparing.

## Playing VentureEmpire

| Section | Decisions and results |
| --- | --- |
| Dashboard | Check weekly results, market events and your charts. Move the pointer, tap the chart or use the arrow keys to inspect a week. |
| Multiplayer | Cooperatively run one new shared company with account-based teammates. |
| My Business | Review your industry advantage, headquarters and company valuation. |
| Locations | Check unlock progress, open a UK or overseas branch, swap locations and move cash between pots. |
| Products | Choose a style, colour, pattern, label and category details. Edit your price and see stock, sales and development for each product. Pause sales or research automation, a premium edition and wider distribution. Each project costs money once and takes one to four weeks. |
| Warehouse | Manufacturing in batches saves 10%, or 20% for Food & Drink. Orders use stock first. Switch to stock only to stop selling when the warehouse runs out. |
| Marketing | Run four-week campaigns. Choose a fictional celebrity partner or type a name. Matching the partner’s industry increases reach by 25%, up to 50 base customers. |
| Competition | Select Easy, Standard, High or Expert. Rival cards show difficulty out of five. A new competitor joins at the end of every fifteenth week. |
| Market map | Compare current prices and reputation. Sort the spreadsheet, inspect a rival or download an Excel file with the chart or a CSV of the figures. |
| Employees | Hire for 11 roles. Staff collect wages every week. Train employees to improve their performance and qualify them for promotion. Low pay or negative cash reduces morale. Employees resign at zero morale. |
| Finances | Track local revenue, profit, costs, closing cash and market share. Apply for a business loan, review repayments and export up to 1,000 local transactions as CSV. |
| Company strategy | Manage company ownership, local suppliers, contracts, product designs, interviews and takeovers. |
| Achievements | Track 44 permanent milestones across the company. Filter by unlocked goals or those still in progress. |

## Playing together

**Multiplayer** uses account-based cooperative companies with shared cash, products, staff and the same week. A new team starts with £60,000 and receives £15,000 per new approved member once. Use a private invite with trusted players; existing members can reopen a shared company. Solo records remain separate. See [account-based multiplayer](MULTIPLAYER-ACCOUNTS.md) for current behaviour. Membership, one-time join capital and stale-revision rejection have automated coverage, including live-database verification in an earlier review; the latest server-side privilege checks and team payload isolation await staging application.

## Product design and the market

Product categories have searchable visual styles and optional details. For example, clothing has fabric and fit while cars have powertrain and trim. Change the appearance in **Products** at any time. Material and production upgrades in **Company strategy** still affect cost and appeal.

**Market map** compares the average list price of your active products with the current prices of local rivals. Select a dot or a name in the table to see the gap. Paused products have no effect on the average. Share uses units sold in the last completed week, while scores and revenue cover the full trading history.

Every fifteen weeks, one established competitor enters each open market with a lead over your local score. The lead is set only on arrival. AI difficulty is local to each branch. It affects rival sales, tax and the starting lead; a new branch starts Standard.

## Loans and hiring

Under **Finances**, give a purpose, choose £100 to £1,000,000 and set a term of 1 to 104 whole weeks. The economy reviews new offers every four weeks. Standard rates are 10% below £10,000 and 15% from £10,000, with a two-percentage-point change in a recession or expansion. The rate locks when you accept. Review the total and first payment before borrowing. Principal and interest split over the term to the nearest penny. Early repayment settles all remaining charges. Existing loans keep their agreed terms.

New roles include Human resources for morale, Public relations for reputation, Procurement for cheaper supply and production, Customer support for repeat demand, Quality assurance for product appeal and Logistics for shorter supplier lead times.

## Expanding your business

Open **Locations** in the sidebar to see how close you are to each unlock. Both unlocks are permanent, even if your valuation falls.

- At **£500k** company value you can open UK branches. The first costs £12,000 and each subsequent one costs £8,000 more. Each adds 12% of base demand.
- At **£1m** you can enter Ireland, Canada, Japan, France, the United States, China or Australia, even with just a UK headquarters. Choose a market to see the current entry fee.
- The seven continental packs use a shared city-market catalogue (101 cities in current source). Opening a pack city requires verified access, the £1m overseas threshold, and the quoted entry fee. See [EXPANSIONS.md](EXPANSIONS.md). Public purchases are disabled.

When the usual UK branch fee exceeds £20,000, a one-week offer can appear once per game year. It covers the randomly selected eligible branch city at £20,000.

The local pot pays the opening fee. You stay at your current location until you select another one and press **Swap location**. The catalogue is shared; stock, sales, staff, campaigns, suppliers, orders, contracts, conditions and financial records are local to the selected location. The game remembers your selection.

### Funding a location

Each newly opened branch starts with £50,000 in restricted local operating funds, the shared catalogue with zero stock, and no staff. The grant can cover local costs and wages, but cannot be transferred or counted as available expansion cash. After that, move unrestricted cash directly between locations or through the shared pot. Transfers leave revenue, expenses and company value unchanged. Existing saves keep their recorded branch balances.

Each location receives its own sales income and pays its own costs. Continental markets also have city-specific operating-cost, wage, demand, tax and growth modifiers, and their own competitors and weekly events. The company shares one calendar, valuation, ownership structure, broad economic cycle and exchange quote per currency. **Advance week** applies your chosen plan at every location once, even when you are away. Any plan fee comes out of the active pot once.

Older saves keep their cash, products, staff and history at headquarters. Previously opened locations remain available, along with their demand bonuses. You can name any unassigned UK locations for free in **Locations**.

### Exchange rates

Each simulated week sets a new pound value for one unit of each currency. France, Ireland and all Europe cities priced in euros share the same EUR rate. Zurich uses CHF and Stockholm uses SEK. The entry fee in pounds equals the local fee multiplied by the rate. The local list price is the pound price divided by that rate. International sales still use the existing demand bonuses and pound ledger.

| Currency | Minimum | Maximum |
| --- | ---: | ---: |
| EUR | £0.73 | £1.55 |
| USD | £0.65 | £1.38 |
| JPY | £0.0040 | £0.0085 |
| CNY | £0.08 | £0.17 |
| CAD | £0.45 | £0.96 |
| AUD | £0.40 | £0.85 |
| CHF | £0.70 | £1.40 |
| SEK | £0.050 | £0.150 |

These are fictional ranges for gameplay. Reloading keeps the same quotes. Saves from before 0.6.2 start near the middle of each range until you advance a week. SEK rates are shown to three decimal places.

## Reading the numbers

Solo companies use a 52-week calendar across all locations. Existing saves continue in the year and week that match their progress. Easter targets triple the previous week’s chocolate sales in week 15, with a minimum of 150 orders across the company and normal stock limits. Week 17 closes the simulated tax year and adds a summary to **Finances**. On week 47, choose a 25% or 50% Black Friday discount for extra demand. Christmas increases demand in weeks 51 and 52, and week 1 of each new year brings a shared random market event.

New purchases pause in weeks 15 through 17 across all locations. Plan stock, supplier orders and expansion by week 14. Trading, deliveries, wages and loan instalments continue during the freeze. Purchases resume in week 18.

In **Warehouse**, turn on **Auto-restock** for an active product and choose a stock threshold and batch size. At the start of trading, a qualifying batch costs 5% more than manual manufacturing and is paid from the local pot. It skips that week if there is too little cash or warehouse space, and pauses during the purchase freeze.

Charts retain financial summaries for the whole run and detailed results for the latest 104 weeks. One-off purchases can change cash before a week closes. Weekly trading results reflect revenue less the production cost of units sold and wages. Net profit also includes other costs such as campaigns, development, interest and expansion.

Stock is paid for when manufactured and expensed as it sells. One location can hold the company loan at a time. It pays the weekly instalments from its local pot. You can swap there to repay it early. Three consecutive weeks with negative combined cash across all local pots and the shared pot end trading. You can still swap locations to check records.

## Saving

Progress saves to the current browser under `venturelyBusiness`. Older saves retain their existing cash, prices, products and locations. Internal storage keys and collection identifiers keep the historical `venturely` spelling so existing saves, backups and entitlements remain compatible. Expansion branch data is preserved in saves; using an expansion location requires verified pack access. Expansion ownership is account-bound and is not copied into a save. New charts begin with the next completed week. The game keeps a separate practice company in the current tab under `venturelyPractice`. Multiplayer uses a separate account-bound team save on the server; it never replaces the solo save. Clearing site data or confirming a reset under **My Business** removes the corresponding save.

## Development

Serve this directory with a static server such as `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). There is no build step.

- `simulation.js` contains the trading rules, accounting and save migration.
- `script.js` handles browser storage, navigation and controls.
- `locations.js` handles locked progress, expansion, transfers and swapping.
- `expansion-catalog.js` holds stable pack and continental market IDs and simulation profiles; `expansion-access.js` checks account entitlements.
- `trends.js` renders the interactive charts and accessible weekly tables.
- `growth.js` contains warehouse, bank, achievement, research and weekly planning panels.
- `studio.js` draws product previews and handles design edits.
- `market.js` and `market-export.js` link the market table to the chart and Excel export.
- `coop.js` manages account-based cooperative teams; `match.js` and `multiplayer.js` hold the legacy turn mode.

Use Node.js 24 (the GitHub Actions version) or a current Node.js release to run the tests without installing packages.

```sh
node --test tests/*.test.js
```

The suite covers trading, controls, save compatibility, and two simulated years in each of the eight industries. For a browser check, open practice mode in a fresh tab, sell products for a few weeks, switch chart metrics, reload, and check that the totals and stock match.

For local Europe UI testing only, run the static server on localhost or 127.0.0.1 and add `?ve-test-expansion=europe` to the game URL. This override is ignored on other origins, is not saved, and grants no permanent ownership or multiplayer privilege.

Developer sidebar tools require a signed-in Wix member whose verified email matches a Supabase developer account with `master_access` (and `test_funds` for test cash). Permissions are resolved only by the `ve-expansion-access` Edge Function using the server-only key; the browser never reads `developer_access`. Pack toggles stay in memory and are revoked in multiplayer. Test cash changes only a solo company and never grants expansion ownership or a multiplayer privilege.

Internal storage keys and Wix collection identifiers retain the historical `venturely` spelling so existing saves, backups and entitlements keep loading. Visible product labels use VentureEmpire.

## Commercial availability

All eleven expansion packs and nine V-Money previews are Coming Soon and view-only. Published prices are planning metadata; catalogue values are stored as integer pence (for example `199` means £1.99). Public purchases remain disabled, and production Supabase, Wix and Stripe settings were not changed or verified in the 26 December 2026 baseline.

## Stripe test checkout

The local-only Europe checkout redirects to Stripe-hosted Checkout. It accepts only Stripe test keys and allowlisted Wix member IDs. A verified Stripe webhook creates a separate 24-hour test grant; it never creates permanent ownership. The checkout return page is not treated as proof of payment. Real payments remain disabled.

Set `supabaseUrl` and `publishableKey` in [expansion-checkout-config.js](./expansion-checkout-config.js) to a local or non-production Supabase project. Leave the defaults blank until that project is ready; the test checkout refuses the production project. The publishable key is public, but never put secret values in source or send them in chat.

Configure these only as local Supabase Edge Function secrets or in an ignored `supabase/functions/.env.local` file:

- `STRIPE_SECRET_KEY` — a Stripe `sk_test_` key
- `STRIPE_WEBHOOK_SECRET` — the signing secret for a Stripe test webhook
- `VE_EXPANSION_TEST_MODE=true`
- `VE_EXPANSION_TEST_MEMBER_IDS` — comma-separated Wix member UUIDs allowed to test
- `SUPABASE_SERVICE_ROLE_KEY` — the server-only key for that local or staging project

For local end-to-end testing, start a local Supabase stack, apply migrations, serve the Edge Functions with that ignored env file, and run Stripe CLI to forward `checkout.session.completed` and `checkout.session.async_payment_succeeded` to `http://127.0.0.1:54321/functions/v1/ve-stripe-webhook`. Put the Stripe CLI's test signing secret in the local env file. Serve the repository on port 8000, sign in with an allowlisted account, and open `http://localhost:8000/expansions.html?ve-test-checkout=europe`. The flow rejects the production Supabase project and live Stripe keys. No live database or payment processing is activated by these source changes.

## Company strategy

Open **Company strategy** to manage private investors, public share issues, takeovers, suppliers, product designs, contract bids and hiring interviews. Higher contract bids have a chance of rejection. Accepted contracts reserve stock automatically and pay on delivery.

Supplier orders reserve warehouse space and take time to arrive. Failed deliveries are refunded. Acquisitions add the rival's product range and customer reach. The economic cycle changes every four weeks and affects demand and production costs.

Public listing requires a £100,000 valuation and 60% founder ownership. Issuing further shares raises simulated capital and dilutes existing owners. All investors, currencies and market prices are part of the game.


## Accounts and business saves

Open **My Businesses** in the game to sign in or register with Wix. Save a local company as a new cloud business, open an existing business, or start a new one. Cloud autosave applies to the selected business; practice mode remains local to its tab. The Wix CMS restricts each record to its creating member. Previous local companies are backed up on the device when switching. Cloud business saves remain in Wix; Supabase supports account-based multiplayer. Expansion ownership schema and server-side verification exist in source; developer permissions and multiplayer payload isolation are enforced server-side, but the latest migrations and deployed Supabase/Wix configuration have not been verified in staging. Public checkout is disabled in the shipped game. Old Supabase accounts and cloud saves are not automatically migrated. GitHub Pages and Wix use the same public Wix client and private CMS collection.

### Public business profiles

Sign in and save a business online. In **My Businesses**, choose **Publish publicly** to put an explicitly limited public snapshot in the Public Businesses directory. The profile shows simulated company finances, game locations, product names, prices and sales, and aggregate staffing. It does not copy the cloud save payload, member email, descriptions, staff names, or transaction ledger. Use fictional names and never publish personal information. The published snapshot is frozen; subsequent successful cloud saves do not update it. **Make private** removes the public profile without deleting the real business. Wix separately enforces author-only update and remove permissions for public items and author-only read/write for private saves. Public statistics are player-published simulator data, not independently verified results.
