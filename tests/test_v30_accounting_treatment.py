from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class V30AccountingTreatmentTests(unittest.TestCase):
    def test_explicit_asset_treatment_overrides_daily_column_direction(self):
        source = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        impact_start = source.index("function moneyImpactForManualEdit")
        impact_end = source.index("\nfunction saveEntry", impact_start)
        impact = source[impact_start:impact_end]
        asset_rule = "if(role==='cards'&&(existingEntry?.[2]?.treatment==='asset'||entryRole(cols[ci],existingEntry)==='asset'))return {delta:-delta"
        self.assertIn(asset_rule, impact)
        self.assertLess(impact.index(asset_rule), impact.index("if(role==='cash'||role==='accessory')"))

    def test_new_cash_and_accessory_entries_are_marked_posted_before_preview(self):
        source = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        start = source.index("function prepareNewEntry")
        end = source.index("\nfunction confirmCreateEntry", start)
        prepare = source[start:end]
        self.assertIn("if(isDailyMoneyColumn(i))entryMeta.moneyPosted=true;", prepare)
        self.assertLess(
            prepare.index("if(isDailyMoneyColumn(i))entryMeta.moneyPosted=true;"),
            prepare.index("let impact=moneyImpactForManualEdit")
        )

    def test_other_company_card_entry_asks_for_company_name_not_representative(self):
        source = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        start = source.index("function chooseCardEntryTreatment")
        end = source.index("\nfunction chooseCardServiceAgent", start)
        flow = source[start:end]
        self.assertIn("<h2>اسم الشركه</h2>", flow)
        self.assertIn('<label>اسم الشركه</label>', flow)
        self.assertIn('placeholder="اسم الشركه"', flow)
        self.assertIn("function confirmOtherCompanyName()", flow)
        self.assertIn("اكتب اسم الشركه", flow)
        self.assertNotIn("اسم المندوب", flow)

    def test_other_company_review_labels_the_linked_balance_as_company(self):
        source = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("'شركه أخرى — رصيد الشركه '+agent", source)
        self.assertIn("treatment==='other_company'?'الشركه':'المندوب'", source)

    def test_logout_waits_for_latest_company_dashboard_snapshot_and_retries_failed_save(self):
        source = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("async function flushServerDashboardSave()", source)
        flush_start = source.index("async function flushServerDashboardSave()")
        flush_end = source.index("\nasync function loadServerDashboardData", flush_start)
        flush = source[flush_start:flush_end]
        self.assertIn("await serverDashboardSaveChain", flush)
        self.assertIn("if(!serverDashboardReady)return false;", flush)
        self.assertIn("body:JSON.stringify({storeId,snapshot:expected})", flush)
        self.assertIn("remote=await readServerDashboardSnapshot(storeId,token)", flush)
        self.assertIn("if(!dashboardSnapshotMatches(expected,remote.snapshot))", flush)
        self.assertIn("if(!saved)", source)
        self.assertIn("const saved=await flushServerDashboardSave()", source)
        self.assertLess(
            source.index("const saved=await flushServerDashboardSave()"),
            source.index("api/shop/auth/logout")
        )

    def test_legacy_unposted_daily_rows_keep_one_time_migration_compatibility(self):
        source = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("existingEntry&&existingEntry[2]?.moneyPosted!==true?num(existingEntry[1])+delta:delta", source)
        self.assertIn("e[2].moneyPosted!==true", source)


if __name__ == "__main__":
    unittest.main()
