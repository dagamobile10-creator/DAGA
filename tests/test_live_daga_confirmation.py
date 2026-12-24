#!/usr/bin/env python3
"""Regression checks for LIVE DAGA's conversational order confirmation path."""
from pathlib import Path

dashboard = (Path(__file__).resolve().parents[1] / "shop-dashboard-v30.html").read_text(encoding="utf-8")
start = dashboard.index("function liveOrderConfirmation(text){")
end = dashboard.index("function describeLiveOrder(p){", start)
confirmation = dashboard[start:end]

checks = {
    "confirmation matcher uses a real whitespace regex": r"replace(/\s+/g" in confirmation and r"(\\s+" not in confirmation,
    "Arabic tashkeel and tatweel are removed before intent matching": r"replace(/[\u064B-\u065F\u0670\u0640]/g,'')" in dashboard,
    "affirmative intent supports natural Egyptian confirmation phrases": "const affirmative=new Set(['ايوه','اه','ايوة','ايوا'" in confirmation and "const action=new Set(['نفذ','نفذها','اعمل','اعملها','سجل','سجلها'" in confirmation,
    "pending order object is authoritative even if the flag drifted": "function hasPendingLiveOrder()" in dashboard and "hasPendingLiveOrder()&&liveOrderConfirmation(text)" in dashboard,
    "confirmation is scoped to a pending LIVE order, not a new order": "if(!dagaLivePendingClarification&&hasPendingLiveOrder()&&liveOrderConfirmation(text))" in dashboard,
    "pending order fallback uses the pending order object": "if(hasPendingLiveOrder()){\n  dagaLiveOrderPending=true;" in dashboard,
}
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
failed = [name for name, passed in checks.items() if not passed]
if failed:
    raise SystemExit(f"{len(failed)} LIVE DAGA confirmation check(s) failed")
print(f"All {len(checks)} LIVE DAGA confirmation checks passed.")
