# Venturely

[Play Venturely](https://jp1556352.github.io/Venturely/) · [Try practice mode](https://jp1556352.github.io/Venturely/?practice=1)

Start with £50,000 and compete with three simulated companies. Choose your headquarters from 23 UK locations, including Amesbury. Pick an industry, launch a product and choose **Advance week** to make a trading decision. Time passes only when you choose a plan. You can cancel and keep preparing.

## Playing version 0.7.0

| Section | Decisions and results |
| --- | --- |
| Dashboard | Check weekly results, market events and your charts. Move the pointer, tap the chart or use the arrow keys to inspect a week. |
| My Business | Review your industry advantage, headquarters and company valuation. |
| Locations | Check unlock progress, open a UK or overseas branch, swap locations and move cash between pots. |
| Products | Choose your budget and price. Pause sales or research automation, a premium edition and wider distribution. Each project costs money once and takes one to four weeks. |
| Warehouse | Manufacturing in batches saves 10%, or 20% for Food & Drink. Orders use stock first. Switch to stock only to stop selling when the warehouse runs out. |
| Marketing | Pay once for four trading weeks of extra demand. Marketing staff improve the reach of active campaigns. |
| Competition | Compare weekly share and lifetime scores. Rivals introduce new products and respond to your prices. |
| Employees | Staff collect wages every week. Train employees to improve their performance and qualify them for promotion. Low pay or negative cash reduces morale. Employees resign at zero morale. |
| Finances | Track local revenue, profit, costs, closing cash and market share. Review loan repayments and export up to 1,000 local transactions as CSV. |
| Company strategy | Manage company ownership, local suppliers, contracts, product designs, interviews and takeovers. |
| Achievements | Unlock eleven permanent milestones for your company, from the first sale to a £1bn valuation. |

## Expanding your business

Open **Locations** in the sidebar to see how close you are to each unlock. Both unlocks are permanent, even if your valuation falls.

- At **£500k** company value you can open UK branches. The first costs £12,000 and each subsequent one costs £8,000 more. Each adds 12% of base demand.
- At **£1m** you can enter Ireland, Canada, Japan, France, the United States, China or Australia, even with just a UK headquarters. Choose a market to see the current entry fee.

The local pot pays the opening fee. You stay at your current location until you select another one and press **Swap location**. Only the selected location's products, stock, staff, campaigns, suppliers, orders, contracts, market conditions and financial records appear in your workspace. The game remembers your selection.

### Funding a location

Each new branch starts with £0, no products and no staff. To give it £5,000, open **Locations** at your headquarters, enter 5000, choose **Shared pot** and press **Move money**. Swap to the branch, enter 5000, choose its local pot and press **Move money** again. Transfers leave revenue, expenses and company value unchanged.

Each location receives its own sales income and pays its own costs. The company shares one calendar, valuation, ownership structure, economy and set of exchange rates. **Advance week** applies your chosen plan at every location once, even when you are away. Each location gets a different random event. Any plan fee comes out of the active pot once.

Older saves keep their cash, products, staff and history at headquarters. Previously opened locations remain available, along with their demand bonuses. You can name any unassigned UK locations for free in **Locations**.

### Exchange rates

Each simulated week sets a new pound value for one unit of each currency. France and Ireland use the same euro rate. The entry fee in pounds equals the local fee multiplied by the rate. The local list price is the pound price divided by that rate. International sales still use the existing demand bonuses and pound ledger.

| Currency | Minimum | Maximum |
| --- | ---: | ---: |
| EUR | £0.73 | £1.55 |
| USD | £0.65 | £1.38 |
| JPY | £0.0040 | £0.0085 |
| CNY | £0.08 | £0.17 |
| CAD | £0.45 | £0.96 |
| AUD | £0.40 | £0.85 |

These are fictional ranges for gameplay. Reloading keeps the same quotes. Saves from before 0.6.2 start near the middle of each range until you advance a week.

## Reading the numbers

The charts keep up to 104 completed weeks. One-off purchases can change cash before a week closes. Weekly trading results reflect revenue less the production cost of units sold and wages. Net profit also includes other costs such as campaigns, development, interest and expansion.

Stock is paid for when manufactured and expensed as it sells. One location can hold the company loan at a time. It pays the weekly instalments from its local pot. You can swap there to repay it early. Three consecutive weeks with negative combined cash across all local pots and the shared pot end trading. You can still swap locations to check records.

## Saving

Progress saves to the current browser under `venturelyBusiness`. Older saves retain their existing cash, prices and products. New charts begin with the next completed week. The game keeps a separate practice company in the current tab under `venturelyPractice`. Clearing site data or confirming a reset under **My Business** removes the corresponding save.

## Development

Serve this directory with a static server such as `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). There is no build step.

- `simulation.js` contains the trading rules, accounting and save migration.
- `script.js` handles browser storage, navigation and controls.
- `locations.js` handles locked progress, expansion, transfers and swapping.
- `trends.js` renders the interactive charts and accessible weekly tables.
- `growth.js` contains warehouse, bank, achievement, research and weekly planning panels.

Use Node.js 20 or later to run the tests without installing packages.

```sh
node --test tests/*.test.js
```

The suite covers trading, controls, save compatibility, and two simulated years in each of the eight industries. For a browser check, open practice mode in a fresh tab, sell products for a few weeks, switch chart metrics, reload, and check that the totals and stock match.

## Company strategy

Open **Company strategy** to manage private investors, public share issues, takeovers, suppliers, product designs, contract bids and hiring interviews. Higher contract bids have a chance of rejection. Accepted contracts reserve stock automatically and pay on delivery.

Supplier orders reserve warehouse space and take time to arrive. Failed deliveries are refunded. Acquisitions add the rival's product range and customer reach. The economic cycle changes every four weeks and affects demand, production costs and the rate on new loans. Existing loans keep their original rate.

Public listing requires a £100,000 valuation and 60% founder ownership. Issuing further shares raises simulated capital and dilutes existing owners. All investors, currencies and market prices are part of the game.
