# MQL5 CodeBase Submission Ready Pack — `PrimeFX_XAUUSD_Risk_HUD.mq5`

Submit this free, MIT-licensed, strictly read-only MetaTrader 5 indicator to **MQL5 CodeBase** (`https://www.mql5.com/en/code/new`) to earn an authoritative MQL5 ecosystem profile + native `#property link` backlink to `primefxrobot.com`.

## Exact Submission Fields

- **Platform:** MetaTrader 5
- **Category:** Indicators
- **Title:** `PrimeFX XAUUSD & Forex Risk HUD (Contract Size, Min-Lot Trap & Stops Level)`
- **Source File to Upload:** `packages/primefx-mt5-quant-tools/mql5/PrimeFX_XAUUSD_Risk_HUD.mq5`
- **Description (Copy-Paste Ready — Zero Promotional Fluff, Passes Strict MQL5 Moderation):**

```text
PrimeFX XAUUSD & Forex Risk HUD is a lightweight, read-only MetaTrader 5 chart utility (zero DLLs, zero WebRequest calls, zero order placement) designed to help traders audit broker symbol specifications and detect minimum-lot risk traps before running manual strategies or Expert Advisors.

What it reads directly from your live broker feed:
- Exact Contract Size (distinguishes 100 oz vs. 10 oz vs. 1 oz XAUUSD accounts automatically)
- Minimal Volume, Volume Step, and Digits
- Live Spread (in points and price units), Broker Stops Level, and Freeze Level
- Account Margin Accounting Mode (Hedging vs. Netting — alerts if single-position netting applies)
- Swap Long and Swap Short rates
- Safe floored fixed lot size computed directly from live SYMBOL_TRADE_TICK_VALUE_LOSS

Safety Warnings Included:
- Minimum-Lot Trap Alert: flags immediately when your broker's minimum lot (e.g., 0.01) exceeds your chosen percentage risk budget at your planned stop-loss distance.
- Stops-Level Conflict Alert: flags when your planned stop-loss falls inside SYMBOL_TRADE_STOPS_LEVEL (which causes TRADE_RETCODE_INVALID_STOPS / 10016 errors).

Open-source MIT documentation & browser-based companion risk calculators:
https://primefxrobot.com/guides/gold-ea-risk-management/
```

## Pre-Submission Compilation Check
Compile `PrimeFX_XAUUSD_Risk_HUD.mq5` once in MetaEditor 5 (`F7`) to capture one clean chart screenshot on `XAUUSD` H1 showing the HUD overlay (MQL5 CodeBase requires at least one screenshot of the running indicator).
