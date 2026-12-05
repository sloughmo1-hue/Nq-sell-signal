# NQ Signal Pro

Installable PWA for manual NQ/MNQ futures analysis. No brokerage integration or order execution.

## Publish with GitHub Pages
1. Open repository Settings → Pages.
2. Under Build and deployment choose **Deploy from a branch**.
3. Select branch **main** and folder **/(root)**, then Save.
4. Wait for the Pages URL, open it in Chrome and choose Install app / Add to Home screen.

## Live data is not included
The app requires your own secure HTTPS candle endpoint. It sends GET parameters `symbol=NQ|MNQ`, `timeframe=1m`, `limit=1200` and expects JSON: `{"candles":[{"time":"2026-12-05T14:30:00Z","open":25450,"high":25455,"low":25448,"close":25453.25,"volume":1234}]}`. Provide at least 750 completed one-minute candles and configure CORS for your Pages origin. Never put provider API secrets in browser code. Verify CME real-time entitlements and display rights. The A+ rules are heuristic and unvalidated; backtest before use. A+ is not a win probability.

This static frontend does not supply market data, authenticate to Tradovate, or send/modify/close orders. Never trade on simulated or stale data.