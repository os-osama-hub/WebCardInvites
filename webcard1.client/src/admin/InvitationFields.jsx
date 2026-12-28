import { useEffect, useState } from 'react';
import { api, formatPrice } from '../api';

// خانات الدعوة (مشتركة بين "دعوة جديدة" و"تعديل")
// value: { templateId, customerName, customerPhone, slug, eventDate, rsvp, wishes }
export default function InvitationFields({ value, onChange, originalSlug }) {
    const [templates, setTemplates] = useState([]);
    const [prices, setPrices] = useState({});
    const [slugMsg, setSlugMsg] = useState('');
    const set = (k) => (e) => onChange({ ...value, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

    useEffect(() => {
        api.admin.templates().then(setTemplates).catch(() => { });
        api.pricing()
            .then((p) => setPrices(Object.fromEntries(p.pricingFeatures.map((f) => [f.featureKey, f.featurePrice]))))
            .catch(() => { });
    }, []);

    // فحص الرابط (مأخوذ؟)
    useEffect(() => {
        const slug = value.slug.trim().toLowerCase();
        if (!slug || slug === originalSlug) { setSlugMsg(''); return; }
        const t = setTimeout(() => {
            api.slugAvailable(slug)
                .then((r) => setSlugMsg(r.slugAvailable ? 'ok' : r.slugReason))
                .catch(() => setSlugMsg(''));
        }, 400);
        return () => clearTimeout(t);
    }, [value.slug, originalSlug]);

    const tpl = templates.find((t) => String(t.templateId) === String(value.templateId));
    const total = (tpl?.templateBasePrice ?? 0)
        + (value.rsvp ? prices.rsvp ?? 0 : 0)
        + (value.wishes ? prices.wishes ?? 0 : 0);

    return (
        <>
            <div className="fields">
                <label className="fld">
                    <span className="fld-label">اسم الزبون <i className="req">*</i></span>
                    <input value={value.customerName} onChange={set('customerName')} maxLength={100} />
                </label>
                <label className="fld">
                    <span className="fld-label">رقم الواتساب <i className="req">*</i></span>
                    <input type="tel" dir="ltr" value={value.customerPhone} onChange={set('customerPhone')} maxLength={20} placeholder="07XXXXXXXX" />
                </label>
                <label className="fld">
                    <span className="fld-label">التصميم (للسعر) <i className="req">*</i></span>
                    <select value={value.templateId} onChange={set('templateId')}>
                        <option value="">— اختار —</option>
                        {templates.map((t) => (
                            <option key={t.templateId} value={t.templateId}>
                                {t.templateName} ({formatPrice(t.templateBasePrice)})
                            </option>
                        ))}
                    </select>
                </label>
                <label className="fld">
                    <span className="fld-label">تاريخ المناسبة <i className="req">*</i></span>
                    <input type="date" value={value.eventDate} onChange={set('eventDate')} />
                </label>
                <label className="fld wide">
                    <span className="fld-label">رابط الدعوة <i className="req">*</i></span>
                    <div className="slug" dir="ltr">
                        <span>{window.location.host}/i/</span>
                        <input value={value.slug} onChange={set('slug')} maxLength={60} placeholder="ahmad-sara" />
                    </div>
                    {slugMsg === 'ok' && <small className="slug-msg ok">✓ متاح</small>}
                    {slugMsg === 'taken' && <small className="slug-msg taken">مأخوذ، اختار غيره</small>}
                    {slugMsg === 'invalid' && <small className="slug-msg invalid">حروف إنجليزية صغيرة وأرقام وشرطة (-) بس</small>}
                </label>
            </div>

            <label className="opt">
                <input type="checkbox" checked={value.rsvp} onChange={set('rsvp')} />
                <span>تأكيد الحضور</span>
                <b>+{formatPrice(prices.rsvp ?? 0)}</b>
            </label>
            <label className="opt">
                <input type="checkbox" checked={value.wishes} onChange={set('wishes')} />
                <span>التهاني</span>
                <b>+{formatPrice(prices.wishes ?? 0)}</b>
            </label>
            <p className="inv-total">المجموع: <b>{formatPrice(total)}</b></p>
        </>
    );
}

// من الخانات لجسم الطلب
export function toBody(v) {
    return {
        invitationTemplateId: Number(v.templateId) || 0,
        invitationCustomerName: v.customerName.trim(),
        invitationCustomerPhone: v.customerPhone.trim(),
        invitationSlug: v.slug.trim().toLowerCase(),
        invitationEventDate: v.eventDate,
        invitationRsvp: v.rsvp,
        invitationWishes: v.wishes,
    };
}

export function checkFields(v) {
    if (!v.customerName.trim()) return 'اكتب اسم الزبون.';
    if (v.customerPhone.replace(/\D/g, '').length < 9) return 'اكتب رقم واتساب صحيح.';
    if (!v.templateId) return 'اختار التصميم.';
    if (!v.eventDate) return 'اختار تاريخ المناسبة.';
    if (!/^[a-z0-9-]{3,60}$/.test(v.slug.trim().toLowerCase())) return 'الرابط لازم يكون حروف إنجليزية صغيرة وأرقام وشرطة (-) بس.';
    return '';
}
