# Signal Room

A phone-friendly, view-only dashboard demo with one panel per fictional paper-trading bot. Open `index.html` in a browser, or serve this directory with any static web server. GitHub Pages can serve it from the repository root without a build step.

## Demo and data boundaries

- The public shell contains no real data. It contains no real trading data, private logs, account identifiers, or credentials. Every price, decision, position, and fill is fictional; nothing is live.
- Tabs, jump links, and decision replay only change what you see. The map highlights the stage of the selected fictional event; the left border shows the sign of the snapshot’s P&L. The site can't place or modify orders, pause a bot, or change any bot settings. It makes no API calls.
- The example P&L is in USD. Session P&L combines realized P&L from this session's closing fills and unrealized P&L on the open positions, before fees. Times are ET.
- Do not commit any `.env`, broker/Discord keys, raw logs, reports, or trading data. A future authenticated feed must stay separate from this static repo.
