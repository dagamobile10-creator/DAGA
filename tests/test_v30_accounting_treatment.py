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

    def test_legacy_unposted_daily_rows_keep_one_time_migration_compatibility(self):
        source = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("existingEntry&&existingEntry[2]?.moneyPosted!==true?num(existingEntry[1])+delta:delta", source)
        self.assertIn("entry[2].moneyPosted!==true", source)


if __name__ == "__main__":
    unittest.main()
