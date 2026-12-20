from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class OwnerArchiveAndCompanyReRegistrationTests(unittest.TestCase):
    def test_admin_audit_log_records_can_be_archived_without_deletion(self):
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        migration = (ROOT / "migrations" / "0023_owner_archive_audit_log.sql").read_text(encoding="utf-8")
        self.assertIn("auditArchiveMatch", admin)
        self.assertIn("UPDATE daga_audit_log SET owner_archived_at=?", admin)
        self.assertIn("WHERE owner_archived_at IS NULL ORDER BY created_at DESC", admin)
        self.assertIn("data-audit-archive", owner)
        self.assertIn("daga_audit_log ADD COLUMN owner_archived_at", migration)

    def test_company_access_removal_revokes_sessions_and_old_password(self):
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        archive = admin[admin.index('const storeArchiveMatch='):admin.index('const storeContactMatch=')]
        self.assertIn("UPDATE daga_auth_sessions SET revoked_at=?", archive)
        self.assertIn("DELETE FROM daga_account_credentials", archive)
        self.assertIn("SET status='suspended'", archive)
        self.assertIn("owner_list_removed_at=NULL", (ROOT / "shop-auth.js").read_text(encoding="utf-8"))
        self.assertIn("إزالة الوصول وإعادة التسجيل", owner)

    def test_same_email_can_re_register_after_cancelled_or_archived_store(self):
        auth = (ROOT / "shop-auth.js").read_text(encoding="utf-8")
        self.assertIn("existing.has_active_subscription", auth)
        self.assertIn("existing.account_status", auth)
        self.assertIn("has_active_subscription", auth)
        self.assertIn("Number(existing.has_active_subscription||0)===1", auth)
        self.assertIn("UPDATE daga_accounts SET display_name=?,status='pending'", auth)
        self.assertIn("UPDATE daga_stores SET display_name=?,contact_phone=?,status='pending',onboarding_status='pending'", auth)
        self.assertIn("DELETE FROM daga_account_credentials", (ROOT / "owner-admin.js").read_text(encoding="utf-8"))

    def test_owner_console_audit_and_registration_lists_have_removal_actions(self):
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("إزالة السجل", owner)
        self.assertIn("data-store-archive", owner)
        self.assertIn("data-audit-archive", owner)
        self.assertIn("إلغاء كلمة المرور القديمة", owner)

    def test_large_owner_console_sections_are_collapsed_by_default(self):
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("function compactOwnerSections(root=document.getElementById('dashboard'))", owner)
        self.assertIn("details.className='owner-collapsible'", owner)
        self.assertIn("details.append(summary,body)", owner)
        self.assertIn(".owner-collapsible>summary::after", owner)


if __name__ == "__main__":
    unittest.main()
