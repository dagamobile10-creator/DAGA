from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]


class MobileVisualAlignmentTests(unittest.TestCase):
    def test_entry_hitboxes_share_the_exact_poster_vertical_alignment(self):
        entry = (ROOT / "entry" / "index.html").read_text(encoding="utf-8")
        self.assertIn("layer.style.transform='translate(-50%,0px)'", entry)
        self.assertNotIn("layer.style.transform='translate(-50%,-18px)'", entry)
        for selector in (".owner{top:", ".app-team{top:", ".company-owner{top:", ".company-team{top:", ".qr-entry{top:"):
            with self.subTest(selector=selector):
                self.assertIn(selector, entry)

    def test_company_portal_mobile_layout_stays_inside_phone_and_wraps_long_ids(self):
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        self.assertIn('id="daga-company-portal-phone-alignment-fix"', portal)
        self.assertIn("body.daga-auth-company main{transform:translateX(-14px)", portal)
        self.assertIn("max-width:calc(100vw - 24px)", portal)
        self.assertIn("#dashboard .card{max-width:100%", portal)
        self.assertIn("#identity,body.daga-auth-company #companyInfo{overflow-wrap:anywhere", portal)


if __name__ == "__main__":
    unittest.main()
