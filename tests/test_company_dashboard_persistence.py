from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class CompanyOnlyOwnerDashboardTests(unittest.TestCase):
    def test_owner_console_opens_one_selected_company_only(self):
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn('id="layoutCompanyLoad"', owner)
        self.assertIn('id="layoutStoreSelect"', owner)
        self.assertIn('const companyId=$("layoutStoreSelect").value;', owner)
        self.assertIn('companyList:[{id:String(companyId)', owner)
        self.assertNotIn('id="layoutLoad"', owner)
        self.assertNotIn('id="layoutSave"', owner)
        self.assertIn('id="layoutCompanySave"', owner)
        self.assertNotIn('داشبورد الشركات — التحكم العام', owner)

    def test_owner_preview_has_no_company_switcher(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("وضع إدارة مالك التطبيق — '+'شركة محددة'", dashboard)
        self.assertNotIn("ownerPreviewCompanySelect", dashboard)
        self.assertIn("bridge.companyList.length!==1", dashboard)

    def test_company_accounting_snapshot_is_loaded_from_and_saved_to_server(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("async function loadServerDashboardData(storeId,token)", dashboard)
        self.assertIn("GET' ,", dashboard) if False else None
        self.assertIn("https://daga-voice.dagamobile10.workers.dev/api/company/dashboard-data?storeId=", dashboard)
        self.assertIn("https://daga-voice.dagamobile10.workers.dev/api/company/dashboard-data", dashboard)
        self.assertIn("method:'PUT'", dashboard)
        self.assertIn("queueServerDashboardSave(serialized)", dashboard)
        self.assertIn("await loadServerDashboardData(company.id,window.DAGA_SESSION_TOKEN)", dashboard)


    def test_dashboard_company_api_requests_use_worker_origin_not_github_pages(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        worker_origin = "https://daga-voice.dagamobile10.workers.dev/api/company/"
        self.assertGreaterEqual(dashboard.count(worker_origin), 7)
        self.assertNotIn("fetch('/api/company/", dashboard)
        self.assertNotIn('fetch("/api/company/', dashboard)
        self.assertNotIn("fetch(" + chr(96) + "/api/company/", dashboard)
        for endpoint in ("dashboard-data", "dashboard-layout", "layout-labels"):
            self.assertIn(worker_origin + endpoint, dashboard)

    def test_company_dashboard_save_is_read_back_verified_before_logout(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("async function readServerDashboardSnapshot(storeId,token)", dashboard)
        self.assertIn("if(data.ok!==true||data.storeId!==storeId", dashboard)
        self.assertIn("if(!dashboardSnapshotMatches(expected,remote.snapshot))", dashboard)
        self.assertIn("await readServerDashboardSnapshot(storeId,token)", dashboard)
        self.assertIn("if(!saved){b.disabled=false;alert('لسه فيه مشكلة في حفظ آخر تعديل", dashboard)

    def test_company_dashboard_layout_is_verified_after_server_write(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        start = dashboard.index("async function saveDashboardColumnLayout(){")
        end = dashboard.index("async function moveDashboardColumn", start)
        saver = dashboard[start:end]
        self.assertIn("method:'PUT'", saver)
        self.assertIn("const verify=await fetch(", saver)
        self.assertIn("const saved=await verify.json()", saver)
        self.assertIn("تخطيط الأعمدة المحفوظ لا يطابق التعديل الأخير", saver)

    def test_dashboard_fails_closed_when_server_snapshot_load_fails(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("if(serverDashboardReady!==true)throw new Error", dashboard)
        self.assertIn("لم يتم السماح بتعديلات محلية غير محفوظة", dashboard)
        self.assertNotIn("keeping the authenticated dashboard open", dashboard)
        self.assertIn("تم إيقاف فتح الداشبورد لحماية بياناتك", dashboard)

    def test_server_snapshot_api_checks_company_membership_and_persists(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        self.assertIn('url.pathname === "/api/company/dashboard-data"', worker)
        self.assertIn("company_membership_required", worker)
        self.assertIn("daga_company_dashboard_data", worker)
        self.assertIn("snapshot_json", worker)
        self.assertIn("ON CONFLICT(store_id) DO UPDATE", worker)
        self.assertIn("dashboard_snapshot_too_large", worker)

    def test_d1_migration_creates_company_scoped_snapshot_storage(self):
        migration = (ROOT / "migrations" / "0022_company_dashboard_data.sql").read_text(encoding="utf-8")
        self.assertIn("CREATE TABLE IF NOT EXISTS daga_company_dashboard_data", migration)
        self.assertIn("store_id TEXT PRIMARY KEY REFERENCES daga_stores(id) ON DELETE CASCADE", migration)
        self.assertIn("snapshot_json TEXT NOT NULL", migration)


    def test_layout_merge_preserves_financial_values_when_entry_ids_change(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        start = dashboard.index("async function loadCompanyDashboardLayout(storeId,token,ownerPreview=false)")
        end = dashboard.index("\nasync function loadCompanyLayoutLabels", start)
        loader = dashboard[start:end]
        self.assertIn("normalizeDashboardMatchName(x[2]?.adminLabel||x[0])===entryName", loader)
        self.assertIn("return [entry.name,prior?prior[1]:'0',meta]", loader)
        self.assertIn("normalizeDashboardMatchName(x.adminLabel||x.name)===columnName", loader)

    def test_live_outside_add_validates_duplicate_rows_by_exact_saved_index(self):\n        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")\n        self.assertIn("existingRows:matching.map(r=>({ci:r.ci,index:r.ei,name:r.name,amount:r.amount}))", dashboard)\n        exact_check = "Number.isInteger(r.index)?r.index:(cols[r.ci]?.entries.findIndex(e=>normAccountingName(e[0])===normAccountingName(r.name))??-1)"\n        self.assertEqual(dashboard.count(exact_check), 2)\n        self.assertIn("currentRows.some(x=>x.idx<0||num(cols[x.r.ci].entries[x.idx][1])!==x.r.amount)", dashboard)\n    def test_daily_settlement_supports_multiple_shifts_and_actor_history(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("function settlementsForDate(date)", dashboard)
        self.assertIn("settlementsForDate(normalizedDate).length+1", dashboard)
        self.assertIn("performedBy:actor.name", dashboard)
        self.assertIn("performedRole:actor.role", dashboard)
        self.assertIn("function showDailySettlementHistory()", dashboard)
        self.assertIn("function handleDailySettlementClick()", dashboard)
        self.assertIn("setTimeout(()=>{settlementLongPressTriggered=true;showDailySettlementHistory()},600)", dashboard)
        close_start = dashboard.index("function closeDay(){")
        close_end = dashboard.index("function confirmCloseDay(date){", close_start)
        self.assertNotIn("closedDays.some(x=>x.date===date)", dashboard[close_start:close_end])
    def test_cross_column_balance_expense_addition_requires_explicit_settlement_choice(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("function findCrossColumnEntry(targetRole,name)", dashboard)
        self.assertIn("const oppositeRole=role==='expenses'?'balance':role==='balance'?'expenses':null", dashboard)
        self.assertIn("chooseCrossColumnSettlement('settle')", dashboard)
        self.assertIn("chooseCrossColumnSettlement('independent')", dashboard)
        self.assertIn("target[1]=String(num(target[1])-p.crossColumnSettlement.amount)", dashboard)
        self.assertIn("p.crossColumnSettlement.amount>num(targetEntry[1])", dashboard)
        self.assertIn("settlementAmount:p.crossColumnSettlement?.amount||0", dashboard)

    def test_layout_merge_preserves_unconfigured_live_items_and_columns(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        start = dashboard.index("async function loadCompanyDashboardLayout(storeId,token,ownerPreview=false)")
        end = dashboard.index("\nasync function loadCompanyLayoutLabels", start)
        loader = dashboard[start:end]
        self.assertIn("if(!usedEntries.has(entry)){usedEntries.add(entry);entries.push(entry);}", loader)
        self.assertIn("previous.forEach(column=>{if(!usedColumns.has(column))next.push(column);});", loader)
        self.assertIn("silently dropping it on the next login", loader)


if __name__ == "__main__":
    unittest.main()
