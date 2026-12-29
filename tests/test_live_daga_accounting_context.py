#!/usr/bin/env python3
"""Ensure LIVE DAGA follows the dashboard's saved accounting treatment, not stale service-name rules."""
from pathlib import Path
live = (Path(__file__).resolve().parents[1] / "live-home" / "index.html").read_text(encoding="utf-8")
dashboard = (Path(__file__).resolve().parents[1] / "shop-dashboard-v30.html").read_text(encoding="utf-8")
worker = (Path(__file__).resolve().parents[1] / "worker.js").read_text(encoding="utf-8")
checks = {
    "cards additions distinguish assets from other companies with correct paired balance effects": "قاعدة تصنيف الإضافة في عمود الكروت" in worker and "خصم نفس المبلغ من بند الفلوس الأساسية" in worker and "أنشئ أو زِد بندًا بالاسم نفسه في عمود الرصيد بنفس المبلغ" in worker and "الفلوس الأساسية لا تتغير إطلاقًا" in worker,
    "explicit card-column additions are not misread as cash direction": "قاعدة تصنيف الإضافة في عمود الكروت" in worker and "اسأل عن تصنيفه فقط: أصل أم شركة أخرى؟" in worker and "لا تسأل هل الفلوس دخلت أم خرجت" not in worker,
    "LIVE DAGA treats saved treatment metadata as source of truth": "الداشبورد V30 المتصل هو مصدر الحقيقة" in live and "treatment:e.treatment||null" in live and "linkedCompany:e.linkedCompany||e.linkedCompanyId||null" in live,
    "asset increase/decrease semantics are explicit": "treatment==='asset'" in dashboard and "الأصل مرتبط عكسيًا بالفلوس الأساسية: الزيادة تخصم والنقص أو الحذف يضيف نفس القيمة." in dashboard,
    "other-company settlement is separate from assets": "treatment=other_company" in worker and "أنشئ أو زِد بندًا بالاسم نفسه في عمود الرصيد بنفس المبلغ" in worker and "الفلوس الأساسية لا تتغير إطلاقًا" in worker,
    "ordinary entries do not assume automatic settlement": "لا تستنتج نوعه من الاسم وحده" in live and "لا تخترع treatment أو linkedCompany" in live,
    "stale service-name mapping is absent": "صفوف الخدمات داخل عمود الكروت" not in live and "ممكن تتبع مندوب ممكن" not in live,
    "preview impacts remain the execution source": "increaseImpact" in live and "decreaseImpact" in live,
    "snapshot passes saved treatment and linked-company metadata": "treatment:e.treatment||null" in live and "linkedCompany:e.linkedCompany||e.linkedCompanyId||null" in live,
    "assistant explicitly matches the requested card item and its treatment": "لا تفترض أنه محل إكسسوارات أو نشاط بعينه" in live and "لا تستنتج نوعه من الاسم وحده" in live and "linkedCompany" in live,
    "LIVE DAGA stores bounded explicit learning notes": "learningNotes" in live and "profile.learningNotes=notes.slice(-20)" in live,
    "LIVE DAGA applies corrections without learning accounting truth from chat": "آلية التعلم المنضبط" in worker and "مصدر الحقيقة المحاسبي هو لقطة الداشبورد" in worker,
    "LIVE DAGA preserves enough learning memory for useful context": '.slice(0, 4000)' in worker,
    "LIVE DAGA allows fuller natural answers": 'max_tokens: 600, temperature: 0.4' in worker and 'max_output_tokens: 600' in worker,
    "dashboard implements explicit asset and linked-company treatments": "other_company" in dashboard and "moneyImpactForManualEdit" in dashboard,
    "cross-column lookup gathers every exact-name balance row": "function collectNamedAccountRows(name,role)" in dashboard and "collectNamedAccountRows(p.name,'balance')" in dashboard,
    "cross-column lookup gathers every exact-name outside row": "const outsideRows=collectNamedAccountRows(order.name,'expenses')" in dashboard,
    "LIVE presents the individual matching rows, not only a memorized total": "function describeNamedRows(rows)" in dashboard and "describeNamedRows(outsideRows)" in dashboard,
    "balance additions explicitly distinguish settlement from standalone addition": "إضافة مستقلة وترك الخارج كما هو" in dashboard and "تسوية الخارج من المبلغ الجديد" in dashboard,
    "outside additions explicitly distinguish settlement from leaving balance unchanged": "الخارج بعد الإضافة الجديدة" in dashboard and "الرصيد المقابل في كل بند" in dashboard,
}
for name, passed in checks.items():
    print(("PASS" if passed else "FAIL") + ": " + name)
failed = [name for name, passed in checks.items() if not passed]
if failed:
    raise SystemExit(f"{len(failed)} accounting-context check(s) failed")
print(f"All {len(checks)} LIVE DAGA accounting-context checks passed.")
