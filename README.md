# Venturely

[Play Venturely](https://jp1556352.github.io/Venturely/) · [Try practice mode](https://jp1556352.github.io/Venturely/?practice=1)

A browser business simulator. Start with £50,000 and compete with three simulated companies. Time moves when you choose **Advance week**.

## Playing version 0.4

1. Create a company and choose an industry. Launch a product with a one-off development budget, a production cost and a selling price. The price guide shows the effect on your margin.
2. Advance a week to see sales, production costs and wages. The trading result on the dashboard excludes one-off purchases. **Finances** includes them in total profit.
3. Change prices or pause products under **Products**. Campaigns cost money up front and run for four trading weeks. Staff collect wages each week, including weeks with no sales.
4. Compare weekly market share and lifetime scores in **Competition**. Open another location under **My Business**. The first costs £12,000 and each subsequent one costs £8,000 more. Each adds 12% of base demand.
5. Check **Finances** for transactions and a CSV download. Starting funds are excluded from profit. The ledger and export retain up to 1,000 recent entries. Lifetime totals continue beyond that.

A larger development budget increases the guide price up to £70. Higher prices lower demand and prices above ten times the guide price attract no buyers. Active products share customers. Sales build reputation by 0.08 per unit, up to two points per week and 100 overall. Stronger rivals reduce demand and your sales reduce theirs.

## Saving and restarting

Progress saves in the current browser under `venturelyBusiness`. The original company, products and cash carry over. Older products without a production cost start at 40% of their selling price. Clearing site data or confirming a reset under **My Business** removes your company. Practice uses separate storage for the current tab only.

## Local development

The site uses plain HTML, CSS and JavaScript. Serve this directory with a static server such as `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). There is no build step.

The economy and save migration live in `simulation.js`. Rendering, browser storage and controls live in `script.js`. Run the tests with Node.js 20 or later, with no dependencies to install.

```sh
node --test tests/*.test.js
```

The tests cover the simulation and use in-memory browser objects for the UI handlers. For a manual check, open practice mode in a fresh tab, create a business, trade, reload, confirm that progress is still there, then reset the practice company.
