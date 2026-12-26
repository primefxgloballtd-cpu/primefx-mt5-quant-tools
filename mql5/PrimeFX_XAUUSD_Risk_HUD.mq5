//+------------------------------------------------------------------+
//|                                    PrimeFX_XAUUSD_Risk_HUD.mq5   |
//|                    Copyright 2026, PRIMEFX GLOBAL LTD (MIT)      |
//|         https://primefxrobot.com/guides/gold-ea-risk-management/ |
//+------------------------------------------------------------------+
#property copyright   "Copyright 2026, PRIMEFX GLOBAL LTD (UK Co. 16910538) - MIT License"
#property link        "https://primefxrobot.com/guides/gold-ea-risk-management/"
#property version     "1.10"
#property description "Read-only MetaTrader 5 chart HUD displaying live broker Contract Size, Spread, Stops/Freeze Levels, Hedging/Netting mode, safe fixed lot size, and Minimum-Lot Trap warnings. Zero DLLs, zero WebRequest, zero automated order placement."
#property indicator_chart_window
#property indicator_plots 0

//--- User inputs
input double   InpRiskPercent      = 1.0;     // Target Risk per Trade (% of Account Equity)
input double   InpStopLossPoints   = 1000;    // Planned Stop-Loss Distance (in Broker Points)
input bool     InpUseEquity        = true;    // Base Risk on Live Equity (false = Account Balance)
input ENUM_BASE_CORNER InpCorner   = CORNER_LEFT_UPPER; // HUD Screen Corner
input int      InpOffsetX          = 16;      // Horizontal Offset (px)
input int      InpOffsetY          = 26;      // Vertical Offset (px)
input color    InpTextColor        = clrGainsboro;      // Primary Label Color
input color    InpWarnColor        = clrTomato;         // Warning Highlight Color
input color    InpOkColor          = clrMediumAquamarine; // Safe / OK Highlight Color
input int      InpFontSize         = 9;       // Font Size

//--- Prefix for chart objects
const string   OBJ_PREFIX          = "PFX_HUD_";

//+------------------------------------------------------------------+
//| Helper: create or update a single HUD text line                  |
//+------------------------------------------------------------------+
void SetHudLine(const int row, const string text, const color clr)
{
   string name = OBJ_PREFIX + IntegerToString(row);
   if(ObjectFind(0, name) < 0)
   {
      ObjectCreate(0, name, OBJ_LABEL, 0, 0, 0);
      ObjectSetInteger(0, name, OBJPROP_CORNER, InpCorner);
      ObjectSetInteger(0, name, OBJPROP_XDISTANCE, InpOffsetX);
      ObjectSetInteger(0, name, OBJPROP_YDISTANCE, InpOffsetY + row * (InpFontSize + 7));
      ObjectSetString(0, name, OBJPROP_FONT, "Consolas");
      ObjectSetInteger(0, name, OBJPROP_FONTSIZE, InpFontSize);
      ObjectSetInteger(0, name, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, name, OBJPROP_HIDDEN, true);
   }
   ObjectSetString(0, name, OBJPROP_TEXT, text);
   ObjectSetInteger(0, name, OBJPROP_COLOR, clr);
}

//+------------------------------------------------------------------+
//| Helper: floor lot safely to broker volume step                   |
//+------------------------------------------------------------------+
double FloorToStep(const double rawLot, const double volStep)
{
   if(volStep <= 0.0) return rawLot;
   return MathFloor((rawLot + 1e-12) / volStep) * volStep;
}

//+------------------------------------------------------------------+
//| Render live broker & risk diagnostics                            |
//+------------------------------------------------------------------+
void UpdateHud()
{
   const string sym      = _Symbol;
   const double point    = SymbolInfoDouble(sym, SYMBOL_POINT);
   const int    digits   = (int)SymbolInfoInteger(sym, SYMBOL_DIGITS);
   const double ask      = SymbolInfoDouble(sym, SYMBOL_ASK);
   const double bid      = SymbolInfoDouble(sym, SYMBOL_BID);
   const long   spreadPt = SymbolInfoInteger(sym, SYMBOL_SPREAD);
   const double spreadPx = (ask > 0 && bid > 0) ? (ask - bid) : (spreadPt * point);

   const double contract = SymbolInfoDouble(sym, SYMBOL_TRADE_CONTRACT_SIZE);
   const double minLot   = SymbolInfoDouble(sym, SYMBOL_VOLUME_MIN);
   const double maxLot   = SymbolInfoDouble(sym, SYMBOL_VOLUME_MAX);
   const double volStep  = SymbolInfoDouble(sym, SYMBOL_VOLUME_STEP);
   const double tickVal  = SymbolInfoDouble(sym, SYMBOL_TRADE_TICK_VALUE_LOSS);
   const double tickSize = SymbolInfoDouble(sym, SYMBOL_TRADE_TICK_SIZE);
   const long   stopLvl  = SymbolInfoInteger(sym, SYMBOL_TRADE_STOPS_LEVEL);
   const long   frzLvl   = SymbolInfoInteger(sym, SYMBOL_TRADE_FREEZE_LEVEL);
   const double swapLong = SymbolInfoDouble(sym, SYMBOL_SWAP_LONG);
   const double swapShrt = SymbolInfoDouble(sym, SYMBOL_SWAP_SHORT);

   const long   acctMode = AccountInfoInteger(ACCOUNT_MARGIN_MODE);
   const string modeStr  = (acctMode == ACCOUNT_MARGIN_MODE_RETAIL_HEDGING) ? "HEDGING (Magic OK)"
                         : (acctMode == ACCOUNT_MARGIN_MODE_RETAIL_NETTING) ? "NETTING (Single Pos/Sym!)"
                         : "EXCHANGE";

   const double baseCap  = InpUseEquity ? AccountInfoDouble(ACCOUNT_EQUITY) : AccountInfoDouble(ACCOUNT_BALANCE);
   const string acctCur  = AccountInfoString(ACCOUNT_CURRENCY);
   const double riskAmt  = baseCap * (MathMax(0.01, InpRiskPercent) / 100.0);

   // Exact loss per 1.00 lot at InpStopLossPoints using live broker tick value
   const double slPriceDist = MathMax(1.0, InpStopLossPoints) * point;
   const double ticksInSl   = (tickSize > 0.0) ? (slPriceDist / tickSize) : 0.0;
   const double lossPerLot  = (ticksInSl > 0.0 && tickVal > 0.0) ? (ticksInSl * tickVal) : 0.0;

   double rawLot      = (lossPerLot > 0.0) ? (riskAmt / lossPerLot) : 0.0;
   double safeLot     = FloorToStep(rawLot, volStep);
   bool   minLotTrap  = (safeLot < minLot && lossPerLot > 0.0);
   double minLotRisk  = minLot * lossPerLot;
   double minLotPct   = (baseCap > 0.0) ? (minLotRisk / baseCap) * 100.0 : 0.0;

   if(safeLot > maxLot && maxLot > 0.0) safeLot = maxLot;

   bool stopsConflict = (stopLvl > 0 && InpStopLossPoints <= (double)stopLvl);

   int r = 0;
   SetHudLine(r++, StringFormat("PrimeFX MT5 Risk HUD v1.10 | %s (%s)", sym, modeStr), clrPlum);
   SetHudLine(r++, StringFormat("Contract: %.2f | Min/Step: %.2f / %.2f | Digits: %d", contract, minLot, volStep, digits), InpTextColor);
   SetHudLine(r++, StringFormat("Live Spread: %d pts (%.3f px) | StopsLvl: %d | FreezeLvl: %d", spreadPt, spreadPx, stopLvl, frzLvl),
              stopsConflict ? InpWarnColor : InpTextColor);
   SetHudLine(r++, StringFormat("Swaps (L/S): %.2f / %.2f | Base (%s): %.2f %s", swapLong, swapShrt, InpUseEquity ? "Equity" : "Balance", baseCap, acctCur), InpTextColor);
   SetHudLine(r++, StringFormat("Target Risk: %.2f%% (%.2f %s) | Planned SL: %.0f pts (%.3f px)", InpRiskPercent, riskAmt, acctCur, InpStopLossPoints, slPriceDist), InpTextColor);

   if(minLotTrap)
   {
      SetHudLine(r++, StringFormat("MIN-LOT TRAP! Safe lot < %.2f -> Min lot risks %.2f %s (%.2f%%)", minLot, minLotRisk, acctCur, minLotPct), InpWarnColor);
   }
   else if(lossPerLot > 0.0)
   {
      double actualLoss = safeLot * lossPerLot;
      double actualPct  = (baseCap > 0.0) ? (actualLoss / baseCap) * 100.0 : 0.0;
      SetHudLine(r++, StringFormat("Calibrated Safe Lot: %.2f | Est. SL Loss: %.2f %s (%.2f%%)", safeLot, actualLoss, acctCur, actualPct), InpOkColor);
   }
   else
   {
      SetHudLine(r++, "Waiting for live broker tick value...", clrKhaki);
   }

   if(stopsConflict)
   {
      SetHudLine(r++, StringFormat("WARNING: Planned SL (%.0f pts) <= Broker StopsLevel (%d pts) -> Retcode 10016!", InpStopLossPoints, stopLvl), InpWarnColor);
   }
   else
   {
      SetHudLine(r++, "Read-only diagnostic | Risk math & tools: primefxrobot.com/guides/", clrSlateGray);
   }
}

//+------------------------------------------------------------------+
//| Indicator initialization                                         |
//+------------------------------------------------------------------+
int OnInit()
{
   EventSetTimer(2);
   UpdateHud();
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Indicator deinitialization                                       |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   ObjectsDeleteAll(0, OBJ_PREFIX);
}

//+------------------------------------------------------------------+
//| Timer refresh (works even during quiet ticks)                    |
//+------------------------------------------------------------------+
void OnTimer()
{
   UpdateHud();
}

//+------------------------------------------------------------------+
//| Tick refresh                                                     |
//+------------------------------------------------------------------+
int OnCalculate(const int rates_total,
                const int prev_calculated,
                const int begin,
                const double &price[])
{
   UpdateHud();
   return(rates_total);
}
//+------------------------------------------------------------------+
