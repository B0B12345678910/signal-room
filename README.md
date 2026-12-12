# Signal Room

Read-only paper-trading dashboard. The GitHub Pages shell, source, and explicitly selected `?demo` mode are public. Demo data is fictional. Real telemetry is never committed and is available only from Supabase to an authenticated owner under row-level security. The browser uses a public publishable key with an in-memory user session. No broker connection, trade controls, or write capability are present here. Never commit private keys, `.env` files, raw logs, or reports.

The owner can change the viewer password after signing in via the account form. This changes only that user's Supabase Auth credential, not the read-only trade feed or either bot.

The session picker uses exchange dates (New York time). The scorecard counts positive, negative and flat realized closed-trade results for the selected date; positions, realized and unrealized P&L use the last reported snapshot when available. An empty date does not imply a bot ran or had zero P&L. Events are queried from Supabase, not recreated from reports.
