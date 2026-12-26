from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class OwnerPreviewCompanyLayoutTests(unittest.TestCase):
    def test_owner_preview_requests_selected_company_layout_with_scoped_header(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("if(ownerPreview===true)layoutHeaders['X-DAGA-Owner-Preview']=storeId", dashboard)
        self.assertIn("loadCompanyDashboardLayout(company.id,window.DAGA_SESSION_TOKEN,ownerPreview,metadata[0].status==='fulfilled'?metadata[0].value:null,true)", dashboard)

    def test_worker_allows_program_owner_only_for_explicit_selected_preview_company(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        route = worker[worker.index('url.pathname === "/api/company/dashboard-layout" && request.method === "GET"'):]
        route = route[:route.index('const shopAuthResponse')]
        self.assertIn("const owner = await authenticatedOwner(request, db)", route)
        self.assertIn("if (owner)", route)
        self.assertIn('request.headers.get("X-DAGA-Owner-Preview")', route)
        self.assertIn('previewStoreId !== selected', route)
        self.assertIn('WHERE scope=\'store\' AND store_id=?', route)
        self.assertIn('company_membership_required', route)


    def test_program_owner_can_read_selected_company_accounting_snapshot_in_read_only_preview(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        route = worker[worker.index('if (url.pathname === "/api/company/dashboard-data"'):]
        route = route[:route.index('if (url.pathname === "/api/company/dashboard-layout" && request.method === "PUT")')]
        self.assertIn("const owner = await authenticatedOwner(request, db)", route)
        self.assertIn("if (owner)", route)
        self.assertIn('request.method !== "GET" || !ownerPreviewStoreId', route)
        self.assertIn("owner_preview_read_only", route)
        self.assertIn("ownerPreview: true", route)
        self.assertIn("X-DAGA-Owner-Preview", route)

    def test_program_owner_can_read_and_update_labels_only_for_selected_preview_company(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        route = worker[worker.index('if (url.pathname === "/api/company/layout-labels"'):]
        route = route[:route.index('if (url.pathname === "/api/company/dashboard-data"')]
        self.assertIn("const owner = await authenticatedOwner(request, db)", route)
        self.assertIn("ownerPreviewStoreId !== storeId", route)
        self.assertIn("if (!owner && (account.role !== " + chr(34) + "store_owner" + chr(34), route)
        self.assertIn("actorId = owner.id", route)
        self.assertIn("company_layout_label_updated", route)
if __name__ == "__main__":
    unittest.main()
