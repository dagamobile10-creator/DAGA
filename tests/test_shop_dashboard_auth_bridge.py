from pathlib import Path
import re
import unittest


ROOT = Path(__file__).resolve().parents[1]


class ShopDashboardAuthBridgeTests(unittest.TestCase):
    def test_original_v30_dashboard_is_served_on_shop_route(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        self.assertIn('import shopDashboardHtml from "./shop-dashboard-v30.html";', worker)
        self.assertIn('url.pathname === "/shop"', worker)

    def test_dashboard_requires_authenticated_shop_session(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("DAGA_SHOP_READY", dashboard)
        self.assertIn("bootAuthenticatedDashboard(event.data.token,event.data.companyId,event.data.ownerPreview===true", dashboard)
        self.assertIn("sessionStorage.getItem('DAGA_SHOP_AUTH_BRIDGE')", dashboard)
        self.assertIn("sessionStorage.removeItem('DAGA_SHOP_AUTH_BRIDGE')", dashboard)
        self.assertIn("https://daga-voice.dagamobile10.workers.dev/api/shop/auth/me", dashboard)
        self.assertIn("if(window.opener)", dashboard)
        self.assertIn("loadStoreData(company.id)", dashboard)
        self.assertIn("loadCompanyDashboardLayout(company.id,window.DAGA_SESSION_TOKEN,ownerPreview)", dashboard)
        self.assertIn("daga_dashboard_v30_store_", dashboard)

    def test_portal_passes_session_and_selected_company(self):
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        self.assertIn("DAGA_SHOP_AUTH_BRIDGE", portal)
        self.assertIn("sessionStorage.setItem", portal)
        self.assertIn("companyId:activeCompany.id", portal)
        self.assertIn('window.location.replace("/DAGA/shop-dashboard-v30.html?ui=toolbar1218")', portal)

    def test_role_is_normalized_and_not_used_as_security_boundary(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("if(role==='owner')role='store_owner';", dashboard)
        self.assertIn("Authorization:'Bearer '+token", dashboard)
        self.assertIn("/api/shop/auth/logout", dashboard)

    def test_manager_and_employee_inherit_company_subscription_and_store_context(self):
        owner_auth = (ROOT / "owner-auth.js").read_text(encoding="utf-8")
        company_auth = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        shop_auth = (ROOT / "shop-auth.js").read_text(encoding="utf-8")
        self.assertIn("row.store_id=allowed.store_id;", owner_auth)
        self.assertIn("if(row.role===\"manager\"||row.role===\"employee\")", owner_auth)
        self.assertIn("WHERE (e.store_id=? OR (e.store_id IS NULL AND e.account_id=(SELECT owner_account_id FROM daga_stores WHERE id=?))) AND e.service='store'", shop_auth)
        self.assertIn("bind(store.id,store.id,now,now)", shop_auth)
        self.assertIn("role:account.role", shop_auth)
        self.assertIn("m.account_id=? AND m.status='active'", shop_auth)

    def test_store_plan_is_single_tier_with_full_company_features(self):
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        console = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("normalizeStoreFeatures({})", admin)
        self.assertIn("features_json=?,is_active=?", admin)
        self.assertIn("features={tier:'single',smartAssistantEnabled:true,historyEnabled:true}", console)
        self.assertNotIn("مستوى اشتراك الشركه:", console)


    def test_team_invites_use_email_only_and_real_invitation_api(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        invitations = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        self.assertIn('id="teamEmail" type="email"', dashboard)
        self.assertNotIn("teamCountryCode", dashboard)
        self.assertNotIn("teamPhone", dashboard)
        self.assertIn("api/company/invitations'", dashboard)
        self.assertIn("window.DAGA_SESSION_TOKEN=token", dashboard)
        self.assertIn('path === "/api/company/invitations" && request.method === "POST"', invitations)

    def test_company_plan_and_live_character_quota_are_distinct_gates(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        self.assertIn("store_or_live_subscription_required", worker)
        self.assertNotIn("store_subscription_required", worker)
        tts = worker[worker.index('if (url.pathname !== "/tts"'):]
        self.assertIn("live_daga_quota_insufficient", tts)
        self.assertIn("live_daga_quota_insufficient", tts)
        self.assertIn('resolveCompanyVoiceContext(env, account, request.headers.get("X-DAGA-Company-ID") || "")', tts)
        self.assertIn("live_daga_quota_insufficient", worker)

    def test_company_plan_is_single_tier_with_assistant_and_history(self):
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        self.assertIn('return JSON.stringify({ tier: "single", smartAssistantEnabled: true, historyEnabled: true })', admin)

    def test_company_subscription_includes_smart_assistant_history_and_live_is_addon(self):
        auth = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("smartAssistantEnabled: storeEnabled", auth)
        self.assertIn("historyEnabled: storeEnabled", auth)
        self.assertIn("liveDagaEnabled: remainingWords > 0", auth)
        self.assertIn("b.hidden=!smartAllowed;b.disabled=!smartAllowed", dashboard)
        self.assertIn("b.hidden=!liveAllowed;b.disabled=!liveAllowed", dashboard)
        self.assertIn("const liveAllowed=window.DAGA_AUTH_USER.liveDagaEnabled===true&&(role==='store_owner'||company.permissions?.useLiveDaga===true)", dashboard)
        self.assertIn("liveDagaEnabled:company.liveDagaEnabled===true&&(role==='store_owner'||company.permissions?.useLiveDaga===true)", dashboard)


    
    def test_company_dashboard_is_locked_until_owner_confirms_payment(self):
        auth = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn('const accountPaths = ["/api/company/auth/me", "/api/company/auth/logout", "/api/company/layout-labels"]', auth)
        self.assertIn('return json(env, { ok: true, account:', auth)
        self.assertIn('ledgerEnabled: storeEnabled', auth)
        self.assertIn('activeCompany.ledgerEnabled===true', portal)
        self.assertIn("الاشتراك غير نشط أو في انتظار التأكيد", portal)
        self.assertIn('window.DAGA_AUTH_USER.ledgerEnabled!==true', dashboard)

    def test_live_daga_requires_smart_plan_and_positive_word_balance(self):
        auth = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        live = (ROOT / "live-voice.html").read_text(encoding="utf-8")
        self.assertIn('liveDagaEnabled: remainingWords > 0', auth)
        self.assertIn('liveWordsRemaining: remainingWords', auth)
        self.assertIn("mode:'live_daga'", live)
        self.assertIn('if (liveMode) {', worker)
        self.assertIn("live_daga_quota_insufficient", worker)
        self.assertIn("LIVE DAGA generated text characters", worker)
        self.assertIn('const voiceIdentityRequired = true;', worker)
        self.assertIn("liveDagaEligible=company.smartAssistantEnabled===true&&Number(company.liveWordsRemaining||0)>0&&company.liveDagaEnabled===true", live)
    def test_company_subscription_enables_kallim_daga(self):
        auth = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn('smartAssistantEnabled: storeEnabled', auth)
        self.assertIn('b.hidden=!smartAllowed;b.disabled=!smartAllowed', dashboard)
        self.assertIn('زر كلم ضجة متاح بعد تفعيل اشتراك DAGA للشركة.', dashboard)
        
    def test_company_owner_can_list_members_and_update_individual_permissions(self):
        invitations = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn('path === "/api/company/members"', invitations)
        self.assertIn('request.method === "PATCH"', invitations)
        self.assertIn("company_owner_required", invitations)
        self.assertIn("company_member_permissions_updated", invitations)
        self.assertIn("manageUsers", invitations)
        self.assertIn("useSmartAssistant", invitations)
        self.assertIn("useLiveDaga", invitations)
        self.assertIn("api/company/members?storeId=", dashboard)
        self.assertIn("saveTeamMemberPermissions", dashboard)
        self.assertIn("data-team-permission", dashboard)

    def test_company_visible_labels_are_updated_without_changing_storage_identifiers(self):
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        self.assertIn("تسجيل شركة جديدة", portal)
        self.assertIn("اسم صاحب الشركة", portal)
        self.assertIn("اسم الشركة", portal)
        self.assertIn("daga_stores", (ROOT / "company-invitations.js").read_text(encoding="utf-8"))

    def test_preliminary_store_approval_cannot_activate_before_payment_confirmation(self):
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        self.assertIn('final_payment_confirmation_required', admin)
        self.assertIn('paymentManuallyConfirmed:true', admin)
        self.assertIn('paymentConfirmed!==true', admin)

    def test_live_daga_chat_requires_smart_plan_and_positive_words(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        live = (ROOT / "live-voice.html").read_text(encoding="utf-8")
        chat = worker[worker.index('if (url.pathname === "/chat"'):worker.index('if (url.pathname !== "/tts"')]
        self.assertIn("body?.mode === \"live_daga\"", chat)
        self.assertIn('permission = liveMode ? "useLiveDaga" : "useSmartAssistant"', chat)
        self.assertIn("live_daga_quota_insufficient", chat)
        self.assertIn("store_or_live_subscription_required", chat)
        self.assertIn("mode:'live_daga'", live)
        self.assertIn("liveDagaEligible", live)
    def test_voice_routes_enforce_member_permissions_independently(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        self.assertIn('const permission = liveMode ? "useLiveDaga" : "useSmartAssistant"', worker)
        self.assertIn('company.permissions.useLiveDaga !== true', worker)
        self.assertIn('context.permissions[permissionKey] !== true', worker)
        self.assertIn('company_voice_permission_denied', worker)

    def test_shop_registration_uses_email_only_and_company_contact_is_optional(self):
        auth = (ROOT / "shop-auth.js").read_text(encoding="utf-8")
        self.assertIn("valid_shop_owner_name_and_email_required", auth)
        self.assertIn("if(contactPhone&&contactPhone.replace", auth)
        self.assertIn("valid_optional_company_contact_phone_required", auth)
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        self.assertIn("رقم واتساب الشركة للتواصل والدعم (اختياري)", portal)
        self.assertNotIn('id="onboardingContactPhone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" required', portal)

    def test_company_support_whatsapp_uses_owner_configured_support_contact(self):
        profile = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        self.assertIn("s.contact_phone", profile)
        self.assertIn("contactPhone: row.contact_phone || \"\"", profile)
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("contactPhone:company.contactPhone||''", dashboard)
        self.assertIn('https://daga-voice.dagamobile10.workers.dev/api/support/contact', dashboard)
        self.assertIn("const rows=contacts.map(c=>", dashboard)
        self.assertNotIn('const phone="201020124846"', dashboard)
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("/owner/admin/support-contact", owner)

    def test_dashboard_live_iframe_route_exists_on_github_pages(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        live_route = ROOT / "live" / "index.html"
        self.assertTrue(live_route.is_file(), "GitHub Pages /live/ route must exist")
        self.assertIn('https://dagamobile10-creator.github.io/DAGA/live/?api=staging', dashboard)
        self.assertEqual(live_route.read_text(encoding="utf-8"), (ROOT / "live-voice.html").read_text(encoding="utf-8"))

    def test_live_hero_embeds_verified_mh_portrait_and_full_daga_lockup(self):
        live = (ROOT / "live" / "index.html").read_text(encoding="utf-8")
        hero = live.index('src="data:image/webp;base64,UklGRsYXAABXRUJQVlA4ILoXAADwkACdASrwAFMBPulqrVEpJa4uprFskdAdCUWwCxDcFTanrqPbmr8j')
        logo = live.index('src="data:image/webp;base64,UklGRhIIAABXRUJQVlA4IAYIAACwJwCdASpkAIgAPulmqk6pJaOmLDVcGSAdCWoAyBht1WSs7n3xY21j')
        self.assertLess(hero, logo)
        self.assertIn('class="live-hero-lockup"', live)
        self.assertIn('class="live-hero-character"', live)
        self.assertIn('class="live-hero-logo"', live)
        self.assertNotIn('raw.githubusercontent.com', live)
        self.assertNotIn('owner-login-hero-reference.webp', live)
        self.assertNotIn('class="avatar"', live)
        self.assertIn('id="mic"', live)
        self.assertIn('id="start"', live)
        self.assertIn("function toggleLive()", live)

    def test_standalone_live_route_returns_to_original_entry_not_duplicate_company_login(self):
        live = (ROOT / "live" / "index.html").read_text(encoding="utf-8")
        self.assertIn("if(window.top===window&&!window.opener)", live)
        self.assertIn("window.location.replace('/DAGA/entry/')", live)
        self.assertNotIn("window.location.replace('/DAGA/company/portal.html')", live)

    def test_live_page_uses_approved_mh_hero_and_logo_and_preserves_live_controls(self):
        live = (ROOT / "live" / "index.html").read_text(encoding="utf-8")
        self.assertIn('src="data:image/webp;base64,UklGRsYXAABXRUJQVlA4ILoXAADwkACdASrwAFMBPulqrVEpJa4uprFskdAdCUWwCxDcFTanrqPbmr8j', live)
        self.assertIn('src="data:image/webp;base64,UklGRhIIAABXRUJQVlA4IAYIAACwJwCdASpkAIgAPulmqk6pJaOmLDVcGSAdCWoAyBht1WSs7n3xY21j', live)
        self.assertNotIn('raw.githubusercontent.com', live)
        self.assertNotIn('owner-login-hero-reference.webp', live)
        self.assertIn('class="live-hero-lockup"', live)
        self.assertNotIn('class="live-original-hero"', live)
        self.assertNotIn('class="avatar"', live)
        self.assertIn('id="mic"', live)
        self.assertIn('id="start"', live)
        self.assertIn("function toggleLive()", live)

    def test_live_page_uses_authenticated_company_session_and_selected_store(self):
        live = (ROOT / "live-voice.html").read_text(encoding="utf-8")
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        self.assertIn("DAGA_API_BASE+'/chat'", live)
        self.assertIn("sessionStorage.getItem(DAGA_SESSION_KEY)", live)
        self.assertIn("sessionStorage.getItem('daga_company_id_v1')", live)
        self.assertIn("DAGA_SHOP_AUTH_BRIDGE", portal)
        self.assertIn("companyId:activeCompany.id", portal)


    def test_company_subscription_includes_smart_assistant_and_history(self):
        auth = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        self.assertIn("smartAssistantEnabled: storeEnabled", auth)
        self.assertIn("historyEnabled: storeEnabled", auth)
        self.assertIn('store_or_live_subscription_required', worker)

    def test_live_order_balance_commands_are_not_misclassified_as_balance_questions(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("const columnQuestion=/(كام|مجموع|اجمالي|إجمالي|قد ايه|قد إيه|حساب|الموجود|عليه كام|رصيده كام)/u", dashboard)
        self.assertIn("!/(اكتب|تكتب|عايزك|سجل|ضيف|اضيف|زود|ارفع|حط|نفذ|نفّذ)/u.test(text)", dashboard)
        self.assertIn("balanceWrite", dashboard)
        self.assertIn("|عمود|العمود|الخارج|خارج|جنيه|جنيهات)", dashboard)

    def test_owner_can_revoke_manager_or_employee_access_and_sessions(self):
        invitations = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("isMemberRemovalPath", invitations)
        self.assertIn('request.method === "DELETE"', invitations)
        self.assertIn("removeCompanyMember(request, env, db, account", invitations)
        self.assertIn("SET status='removed'", invitations)
        self.assertIn("UPDATE daga_auth_sessions SET revoked_at=?", invitations)
        self.assertIn("data-remove-team-member", dashboard)
        self.assertIn("حذف العضو وإلغاء الوصول", dashboard)

    def test_company_subscription_is_single_tier_and_live_daga_is_character_addon(self):
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn('option value="store">اشتراك الشركة — النظام الكامل', portal)
        self.assertIn('option value="live_daga">إضافة LIVE ضجّة — رصيد حروف', portal)
        self.assertIn("features={tier:'single',smartAssistantEnabled:true,historyEnabled:true}", owner)
        self.assertNotIn("مستوى اشتراك الشركه:", owner)

    def test_support_whatsapp_uses_owner_configured_contact_not_company_number(self):
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn('url.pathname === "/api/support/contact"', worker)
        self.assertIn('/owner/admin/support-contact', admin)
        self.assertIn('https://daga-voice.dagamobile10.workers.dev/api/support/contact', dashboard)
        self.assertNotIn('const phone="201020124846"', dashboard)

    def test_company_password_recovery_uses_email_otp_and_new_password_only(self):
        invitations = (ROOT / "company-invitations.js").read_text(encoding="utf-8")
        owner_auth = (ROOT / "owner-auth.js").read_text(encoding="utf-8")
        portal = (ROOT / "company" / "portal.html").read_text(encoding="utf-8")
        owner_console = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn('emailCode=String(body.emailCode||"").trim(),newPassword=String(body.newPassword||"")', invitations)
        self.assertNotIn("recoveryCode.length", invitations)
        self.assertNotIn("oldRecovery", owner_auth)
        self.assertNotIn("newRecovery", owner_auth)
        self.assertNotIn('id="recoveryOldCode"', portal)
        self.assertNotIn('id="recoveryNewCode"', portal)
        self.assertNotIn('id="recoveryOldCode"', owner_console)
        self.assertNotIn('id="recoveryNewCode"', owner_console)

if __name__ == "__main__":
    unittest.main()
