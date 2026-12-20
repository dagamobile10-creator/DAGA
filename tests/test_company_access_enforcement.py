from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class CompanyAccessEnforcementTests(unittest.TestCase):
    def test_company_login_requires_active_store_subscription(self):
        source = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        login = source[source.index("async function companyLoginStart"):source.index("export async function sendCompanySetupCodeForStore")]
        self.assertIn("s.owner_list_removed_at IS NULL", login)
        self.assertIn("m.account_id=? AND m.status='active'", login)
        self.assertIn("m.status='active'", login)
        self.assertIn("a.status='approved'", login)

    def test_every_authenticated_company_request_rechecks_access(self):
        source = (ROOT / "owner-auth.js").read_text(encoding="utf-8")
        auth = source[source.index("export async function authenticatedAccount"):source.index("export async function authenticatedOwner")]
        self.assertIn("if(row.role===\"store_owner\")", auth)
        self.assertIn("if(row.role===\"manager\"||row.role===\"employee\")", auth)
        self.assertIn("s.owner_list_removed_at IS NULL", auth)
        self.assertIn("e.status='active'", auth)

    def test_cancel_subscription_revokes_owner_and_all_members(self):
        source = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        block = source[source.index("const storeCancelMatch="):source.index("const storeArchiveMatch=")]
        self.assertIn("UPDATE daga_entitlements SET status='revoked'", block)
        self.assertIn("UPDATE daga_auth_sessions SET revoked_at=?", block)
        self.assertIn("SELECT account_id FROM daga_store_memberships", block)
        self.assertIn("UPDATE daga_accounts SET status='suspended'", block)
        self.assertIn("UPDATE daga_store_memberships SET status='suspended'", block)
        self.assertIn("DELETE FROM daga_account_credentials", block)
        self.assertIn("owner_list_removed_at=?", block)

    def test_shop_login_and_me_require_active_subscription(self):
        source = (ROOT / "shop-auth.js").read_text(encoding="utf-8")
        login = source[source.index("async function login"):source.index("async function recoveryStart")]
        me = source[source.index("async function me"):source.index("async function logout")]
        self.assertIn("a.status='approved'", login)
        self.assertIn("s.status='approved'", login)
        self.assertIn("s.owner_list_removed_at IS NULL", login)
        self.assertIn("if(!entitlement&&!account.programOwnerPreview&&account.role!==\"store_owner\")", me)
        self.assertIn("e.service='store' AND e.status='active'", me)
        self.assertIn("s.owner_list_removed_at IS NULL", login)
        self.assertIn("e.service='store' AND e.status='active'", me)
        self.assertIn("owner_list_removed_at IS NULL", me)

    def test_legacy_account_linked_entitlements_are_resolved_to_company(self):
        owner_auth = (ROOT / "owner-auth.js").read_text(encoding="utf-8")
        shop_auth = (ROOT / "shop-auth.js").read_text(encoding="utf-8")
        company_portal = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        self.assertIn("(e.store_id=s.id OR (e.store_id IS NULL AND e.account_id=s.owner_account_id))", owner_auth)
        self.assertIn("(e.store_id=? OR (e.store_id IS NULL AND e.account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?)))", shop_auth)
        self.assertIn("e.store_id IS NULL AND e.account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?)", shop_auth)
        self.assertIn("e.store_id IS NULL AND e.account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?)", company_portal)

    def test_owner_company_list_and_count_exclude_inactive_stores(self):
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        listing = admin[admin.index('if(path==="/owner/admin/stores"'):admin.index("const storeCancelMatch=")]
        overview = admin[admin.index('if (path === "/owner/admin/overview"'):admin.index('if (path === "/owner/admin/knowledge"')]
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("s.onboarding_status='approved'", listing)
        self.assertIn("store_subscription_active", listing)
        self.assertIn("s.owner_list_removed_at IS NULL", listing)
        self.assertIn("active_store_entitlement.status='active'", listing)
        self.assertIn("e.service='store' AND e.status='active'", overview)
        self.assertIn("الشركات المسموح لها بالدخول", owner)
        self.assertIn("activeCompanyCount", owner)


if __name__ == "__main__":
    unittest.main()
