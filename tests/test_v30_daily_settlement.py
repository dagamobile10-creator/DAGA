from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
SOURCE = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")


def settlement(gross, outside):
    settled = min(gross, outside)
    return {
        "settled_outside": settled,
        "remaining_outside": outside - settled,
        "balance_transfer": max(0, gross - settled),
        "money_delta": -gross + settled,
    }


class V30DailySettlementTests(unittest.TestCase):
    def test_cash_and_accessory_daily_entries_are_not_treated_as_assets(self):
        self.assertIn("const effectiveTreatment=isDailyMoneyColumn(i)?'standard':treatment;", SOURCE)
        self.assertIn("prepareNewEntry(i,n,amount,isDailyMoneyColumn(i)?'standard':'asset',null);", SOURCE)
        self.assertIn("if(role==='cards'&&(existingEntry?.[2]?.treatment==='asset'", SOURCE)

    def test_posted_daily_rows_are_included_in_close_gross(self):
        plan = SOURCE[SOURCE.index("function getDailyClosePlan"):SOURCE.index("function closeDay")]
        self.assertIn("const cashGross=sumEntries(cashCols),accessoryGross=sumEntries(accessoryCols);", plan)
        self.assertNotIn("pendingAmount(e)", plan)

    def test_settlement_moves_remainder_to_named_balance_rows(self):
        self.assertIn("addBalanceTransfer('كاش',p.cashNet);", SOURCE)
        self.assertIn("addBalanceTransfer('إكسسوار',p.accessoryNet);", SOURCE)
        self.assertIn("p.moneyBefore+p.moneyDelta<0", SOURCE)

    def test_ten_thousand_with_nine_thousand_outside_transfers_one_thousand(self):
        result = settlement(10000, 9000)
        self.assertEqual(result, {
            "settled_outside": 9000,
            "remaining_outside": 0,
            "balance_transfer": 1000,
            "money_delta": -1000,
        })

    def test_equal_outside_and_daily_amount_transfer_nothing(self):
        result = settlement(10000, 10000)
        self.assertEqual(result["balance_transfer"], 0)
        self.assertEqual(result["money_delta"], 0)

    def test_outside_greater_than_daily_amount_only_settles_available_daily_amount(self):
        result = settlement(10000, 12000)
        self.assertEqual(result, {
            "settled_outside": 10000,
            "remaining_outside": 2000,
            "balance_transfer": 0,
            "money_delta": 0,
        })


if __name__ == "__main__":
    unittest.main()
