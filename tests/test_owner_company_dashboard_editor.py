from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class OwnerCompanyDashboardEditorTests(unittest.TestCase):
    def test_owner_console_has_full_company_scoped_editor_and_save_action(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        for marker in (
            'id="layoutStoreSelect"',
            'id="layoutEditorLoad"',
            'id="companyLayoutEditor"',
            'id="layoutCompanySave"',
            "async function openLayout()",
            "async function saveLayout()",
            'api("/owner/admin/dashboard-layout"',
            "storeId,layout,changeNote",
        ):
            self.assertIn(marker, source)
        self.assertIn("اختار شركه واحدة، وعدّل أعمدتها وبنودها بالكامل", source)

    def test_editor_supports_column_and_entry_add_delete_rename_and_visibility(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        for marker in (
            "data-layout-column-name",
            "data-layout-delete-column",
            "data-layout-add-column",
            "data-layout-entry-name",
            "data-layout-delete-entry",
            "data-layout-add-entry",
            "data-layout-column-enabled",
            "data-layout-entry-enabled",
            "updateCompanyLayout",
        ):
            self.assertIn(marker, source)
        self.assertIn("companyLayout.columns.splice(i,1)", source)
        self.assertIn("companyLayout.columns[i].entries.splice(j,1)", source)

    def test_company_layout_is_saved_as_store_override_and_loaded_by_company_dashboard(self):
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn('body:JSON.stringify({storeId,layout,changeNote:', owner)
        self.assertIn('path==="/owner/admin/dashboard-layout"&&request.method==="PUT"', (ROOT / "owner-admin.js").read_text(encoding="utf-8"))
        self.assertIn('url.pathname === "/api/company/dashboard-layout" && request.method === "GET"', worker)
        self.assertIn("WHERE scope='store' AND store_id=?", worker)
        self.assertIn("effectiveScope = \"global\"", worker)
        self.assertIn("async function loadCompanyDashboardLayout(storeId,token,ownerPreview=false,", dashboard)
        self.assertIn("await loadCompanyDashboardLayout(company.id,window.DAGA_SESSION_TOKEN,ownerPreview,metadata[0].status==='fulfilled'?metadata[0].value:null,true)", dashboard)
        self.assertNotIn("  await loadCompanyDashboardLayout(company.id,window.DAGA_SESSION_TOKEN,ownerPreview);\n  await loadCompanyLayoutLabels(company.id,window.DAGA_SESSION_TOKEN);", dashboard)
        self.assertIn("filter:none", dashboard)
        self.assertIn("top:calc(env(safe-area-inset-top,0px) + 64px)", dashboard)

    def test_admin_layout_names_override_legacy_fixed_label_records(self):
        dashboard = (ROOT / "shop-dashboard-v30.html").read_text(encoding="utf-8")
        self.assertIn("adminLabel:entry.name", dashboard)
        self.assertIn("if(!col.adminLabel&&labels[ck])", dashboard)
        self.assertIn("if(!entry[2].adminLabel&&label)", dashboard)

    def test_company_editor_does_not_use_global_editor_or_legacy_fixed_label_form(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertNotIn('id="layoutLoad"', source)
        self.assertNotIn('id="layoutSave"', source)
        self.assertNotIn('id="labelStoreSelect"', source)
        self.assertNotIn('id="storeLabelEditor"', source)
        self.assertEqual(source.count("allOwnerCompanies=[];"), 1)


    def test_staff_company_editor_includes_preliminary_approved_companies_and_query_routes(self):
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        self.assertIn("allOwnerCompanies=Array.isArray(st.stores)?st.stores.filter(p=>p&&p.id):[];", owner)
        self.assertIn("صلاحية إدارة الشركات غير مفعّلة لحسابك", owner)
        self.assertIn("String(path||'').split('?')[0]", owner)
        self.assertIn("route==='/owner/admin/dashboard-layout/history'&&m==='GET'", owner)
        self.assertIn('path === "/owner/admin/dashboard-layout/history" && m === "GET"', admin)
        self.assertIn('if (path === "/owner/admin/dashboard-layout/history" && m === "GET") return "manage_companies";', admin)


    def test_all_remaining_owner_functions_share_foldable_card_grid(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        start = source.index('<div class="grid" id="ownerAdditionalFunctionCards">')
        end = source.index('</div>\n</section>\n</main>', start)
        block = source[start:end]
        for heading in ("إضافة رصيد حروف LIVE DAGA", "معرفة ضجّه", "سجل العمليات الإدارية", "إدارة داشبورد الشركه"):
            self.assertIn(heading, block)
        self.assertIn("const cards=[...root.querySelectorAll('.card')].reverse()", source)
        self.assertIn("details.open=false", source)
        self.assertIn("watchOwnerDashboardCards();", source)

    def test_dashboard_preserves_original_card_to_open_function_interaction(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("function compactOwnerSections(root=", source)
        self.assertIn("const cards=[...root.querySelectorAll('.card')].reverse()", source)
        self.assertNotIn("if(card.closest('details.owner-collapsible'))return", source)
        self.assertIn("new MutationObserver(records=>", source)
        self.assertIn("details.open=false", source)
        self.assertIn("watchOwnerDashboardCards();", source)
        self.assertIn("child.tagName==='H2'", source)
        self.assertIn("details.className='owner-collapsible'", source)
        self.assertIn("details.append(summary,body)", source)
        self.assertIn(".owner-collapsible>summary::after{content:\"＋\";", source)
        self.assertNotIn("details.replaceWith(section)", source)

    def test_pending_companies_are_selectable_for_authorized_preview_and_layout_editing(self):
        owner_admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        worker = (ROOT / "worker.js").read_text(encoding="utf-8")
        shop_auth = (ROOT / "shop-auth.js").read_text(encoding="utf-8")
        self.assertIn('SELECT id,display_name FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL', owner_admin)
        self.assertIn('SELECT id FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL', owner_admin)
        self.assertIn('WHERE id=? AND owner_list_removed_at IS NULL', worker)
        self.assertIn('SELECT id FROM daga_stores WHERE id=? AND owner_list_removed_at IS NULL', shop_auth)

    def test_owner_dashboard_uses_original_collapsible_cards_and_staff_permissions_match_actions(self):
        owner = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        self.assertIn("const cards=[...root.querySelectorAll('.card')].reverse()", owner)
        self.assertIn("new MutationObserver(records=>", owner)
        self.assertIn("watchOwnerDashboardCards();", owner)
        self.assertIn("details.open=false", owner)
        self.assertIn("details.className='owner-collapsible'", owner)
        self.assertIn("['رقم الدعم الخاص بي على واتساب','manage_support']", owner)
        self.assertIn('path === "/owner/admin/words/adjust" && m === "POST"', admin)
        self.assertIn('(decision|finalize|archive|cancel-subscription)', admin)
        self.assertIn('path === "/owner/admin/store-labels" && m === "GET"', admin)

    def test_staff_company_selector_refreshes_server_permissions_before_loading_and_reports_empty_list(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        load_start = source.index("async function load(){")
        load_end = source.index("const [ov,pl,pm,of,pay,st,ac,audit,rate,supportContact,knowledge,team]", load_start)
        preflight = source[load_start:load_end]
        self.assertIn("API+'/team/auth/me'", preflight)
        self.assertIn("cache:'no-store'", preflight)
        self.assertIn("sessionStorage.setItem('dagaProgramTeamMember'", preflight)
        self.assertIn("renderDagaIdentity('staff',staffMember)", preflight)
        self.assertIn("layoutStore.disabled=allOwnerCompanies.length===0", source)
        self.assertIn("لا توجد شركات متاحة لهذا الحساب", source)

    def test_staff_company_selector_includes_all_non_removed_companies_regardless_of_onboarding_state(self):
        admin = (ROOT / "owner-admin.js").read_text(encoding="utf-8")
        self.assertIn("AND (?=1 OR ((s.status='pending'", admin)
        self.assertIn(".bind(now,now,now,now,now,now,now,now,owner.isProgramStaff?1:0).all();", admin)
        self.assertIn("s.owner_list_removed_at IS NULL", admin)

    def test_staff_cross_origin_fetches_do_not_trigger_cache_control_preflight(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("fetch(API+'/team/api/companies',{headers:{Authorization:'Bearer '+sessionToken},cache:'no-store'})", source)
        self.assertIn("fetch(API+'/team/auth/me',{headers:{Authorization:'Bearer '+sessionToken},cache:'no-store'})", source)
        self.assertNotIn("'Cache-Control':'no-cache'", source)

    def test_staff_company_selector_uses_team_company_feed_with_explicit_response_mapping(self):
        source = (ROOT / "owner-console.html").read_text(encoding="utf-8")
        self.assertIn("async function loadStaffCompanyList()", source)
        self.assertIn("fetch(API+'/team/api/companies'", source)
        self.assertIn("Authorization:'Bearer '+sessionToken", source)
        self.assertIn("cache:'no-store'", source)
        self.assertIn("Array.isArray(data.items)?data.items:[]", source)
        self.assertIn("display_name:x.display_name||'شركه بدون اسم'", source)
        self.assertIn("(isProgramStaffPortal?loadStaffCompanyList():api('/owner/admin/stores'))", source)
        self.assertIn("allOwnerCompanies=Array.isArray(st.stores)?st.stores.filter(p=>p&&p.id):[];", source)
        team = (ROOT / "program-team.js").read_text(encoding="utf-8")
        self.assertIn('if(key==="companies")', team)
        self.assertIn("items:r.results||[]", team)
        self.assertRegex(team, r'companies\s*:\s*"manage_companies"')

if __name__ == "__main__":
    unittest.main()
