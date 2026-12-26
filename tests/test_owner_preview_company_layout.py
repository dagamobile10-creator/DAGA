from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class OwnerPreviewCompanyLayoutTests(unittest.TestCase):
    def test_owner_preview_requests_selected_company_layout_with_scoped_header(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("if(ownerPreview===true)layoutHeaders['X-DAGA-Owner-Preview']=storeId", dashboard)
        self.assertIn("async function loadCompanyDashboardLayout(storeId,token,ownerPreview=false,", dashboard)
        self.assertIn("loadCompanyDashboardLayout(company.id,window.DAGA_SESSION_TOKEN,ownerPreview,metadata[0].status==='fulfilled'?metadata[0].value:null,true)", dashboard)
        self.assertIn("if(ownerPreview)layoutHeaders['X-DAGA-Owner-Preview']=String(company.id)", dashboard)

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


if __name__ == "__main__":
    unittest.main()
