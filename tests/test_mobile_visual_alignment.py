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
        self.assertIn('id="daga-company-portal-one-frame-phone-fit"', portal)
        self.assertIn("html{zoom:1!important}", portal)
        self.assertIn('id="daga-company-portal-viewport-final"', portal)
        self.assertIn("width:100vw!important", portal)
        self.assertIn("body.daga-auth-screen.daga-auth-company:after{content:none!important", portal)
        self.assertIn("body.daga-auth-screen.daga-auth-company main", portal)
        self.assertIn("width:calc(100vw - 20px)", portal)
        self.assertIn("transform:none!important", portal)
        self.assertIn("border:0!important", portal)
        self.assertIn("body.daga-auth-company #dashboard>.card", portal)
        self.assertNotIn("transform:translateX(-24px)", portal)
        self.assertIn("#dashboard .card{max-width:100%", portal)
        self.assertIn("#identity,body.daga-auth-company #companyInfo{overflow-wrap:anywhere", portal)
        self.assertIn('id="daga-company-portal-centered-frames-final"', portal)
        self.assertIn("width:min(92vw,620px)!important", portal)
        self.assertIn("margin:16px auto 28px!important", portal)
        self.assertIn("body.daga-auth-screen.daga-auth-company #dashboard>.card", portal)
        self.assertIn("margin:10px auto!important", portal)


if __name__ == "__main__":
    unittest.main()
