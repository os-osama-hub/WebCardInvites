import { useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { makeOgImage } from '../ogImage';
import { FIELD_GROUPS, FIELD_META, SYSTEM_FIELDS, VERSES } from '../fieldMeta';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// 2026-12-23T00:00:00Z ← 2026-12-23
const toDateInput = (d) => (d ? String(d).slice(0, 10) : '');

// تعديل بيانات الدعوة من الأدمن (السعر ما بيتغير)
export default function OrderEditForm({ order, onCancel, onSaved }) {
    const o = order;

    const [values, setValues] = useState(() => ({ ...o.orderValues }));
    const [eventDate, setEventDate] = useState(() => toDateInput(o.orderEventDate));
    const [features, setFeatures] = useState(() => new Set(o.orderFeatureKeys));
    const [slug, setSlug] = useState(o.orderSlug);
    const [customerName, setCustomerName] = useState(o.orderCustomerName);
    const [customerPhone, setCustomerPhone] = useState(o.orderCustomerPhone);
    const [uploading, setUploading] = useState({});
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewHtml, setPreviewHtml] = useState('');
    const [previewError, setPreviewError] = useState('');

    const byKey = useMemo(
        () => Object.fromEntries(o.orderAvailableFeatures.map((f) => [f.featureKey, f])),
        [o.orderAvailableFeatures]
    );
    const slugChanged = slug.trim() !== o.orderSlug;

    // نفس ترتيب المحرر، بس الخانات الموجودة بالتصميم
    const groups = useMemo(() => {
        const inTemplate = new Set(o.orderTemplateFields.filter((f) => !SYSTEM_FIELDS.has(f)));
        const used = new Set();
        const result = [];
        for (const g of FIELD_GROUPS) {
            const fields = g.fields.filter((f) => inTemplate.has(f));
            fields.forEach((f) => used.add(f));
            if (fields.length) result.push({ ...g, fields });
        }
        const rest = [...inTemplate].filter((f) => !used.has(f));
        if (rest.length) result.push({ title: 'تفاصيل أخرى', fields: rest });
        return result;
    }, [o.orderTemplateFields]);

    // Esc بيسكّر المعاينة
    useEffect(() => {
        if (!previewOpen) return;
        const onKey = (e) => { if (e.key === 'Escape') setPreviewOpen(false); };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [previewOpen]);

    const setValue = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

    function toggleFeature(key) {
        const next = new Set(features);
        if (next.has(key)) {
            next.delete(key);
            Object.values(byKey).forEach((f) => { if (f.featureRequiresKey === key) next.delete(f.featureKey); });
        } else {
            const requires = byKey[key]?.featureRequiresKey;
            if (requires && !next.has(requires)) return;
            next.add(key);
        }
        setFeatures(next);
    }

    async function handleUpload(key, kind, file) {
        if (!file) return;
        setError('');
        setUploading((u) => ({ ...u, [key]: true }));
        try {
            const r = await api.upload(file, kind);
            setValue(key, r.uploadUrl);
        } catch (e) {
            setError(e.message);
        } finally {
            setUploading((u) => ({ ...u, [key]: false }));
        }
    }

    const body = () => ({
        orderSlug: slug.trim(),
        orderCustomerName: customerName.trim(),
        orderCustomerPhone: customerPhone.trim(),
        orderEventDate: eventDate,
        orderValues: values,
        orderFeatureKeys: [...features],
        orderRsvpWhatsApp: null,
    });

    async function openPreview() {
        if (!eventDate) { setError('اختار تاريخ المناسبة'); return; }
        setError('');
        setPreviewOpen(true);
        setPreviewHtml('');
        setPreviewError('');
        try {
            setPreviewHtml(await api.admin.previewOrderEdit(o.orderId, body()));
        } catch (e) {
            setPreviewError(e.message);
        }
    }

    async function save() {
        const s = slug.trim();
        if (s.length < 3 || !SLUG_RE.test(s)) { setError('الرابط لازم يكون حروف إنجليزية صغيرة وأرقام و (-)، 3 حروف على الأقل'); return; }
        if (!eventDate) { setError('اختار تاريخ المناسبة'); return; }
        if (!customerName.trim()) { setError('اكتب اسم الزبون'); return; }

        if (slugChanged && !window.confirm(
            `⚠️ رح يتغير الرابط من /i/${o.orderSlug} إلى /i/${s}\n\n` +
            'إذا الزبون بعت الرابط القديم للضيوف، رح يوقف يشتغل. متأكد؟'
        )) return;

        setError('');
        setSaving(true);
        try {
            // صورة معاينة الواتساب من جديد (الأسماء أو التاريخ ممكن يكونوا تغيروا)
            const og = await makeOgImage(o.orderTemplateId, values, eventDate);
            const b = body();
            if (og) b.orderValues = { ...b.orderValues, OgCustomImage: og };
            onSaved(await api.admin.updateOrder(o.orderId, b));
        } catch (e) {
            setError(e.message);
        } finally {
            setSaving(false);
        }
    }

    function renderField(key) {
        const meta = FIELD_META[key] ?? { label: key };
        const v = values[key] ?? '';
        const label = (
            <span className="fld-label">
                {meta.label}
                {meta.required && <em className="req"> *</em>}
            </span>
        );

        switch (meta.type) {
            case 'textarea':
                return (
                    <label className="fld wide" key={key}>
                        {label}
                        <textarea rows={3} maxLength={200} value={v} onChange={(e) => setValue(key, e.target.value)} />
                    </label>
                );
            case 'time':
                return (
                    <label className="fld" key={key}>
                        {label}
                        <input type="time" value={v} onChange={(e) => setValue(key, e.target.value)} />
                    </label>
                );
            case 'url':
                return (
                    <label className="fld wide" key={key}>
                        {label}
                        <input type="url" dir="ltr" maxLength={300} value={v} onChange={(e) => setValue(key, e.target.value)} />
                    </label>
                );
            case 'image':
            case 'audio': {
                const isImage = meta.type === 'image';
                return (
                    <div className="fld wide" key={key}>
                        {label}
                        <input type="file"
                            accept={isImage ? 'image/jpeg,image/png,image/webp' : '.mp3,.m4a,audio/mpeg,audio/mp4'}
                            onChange={(e) => handleUpload(key, meta.type, e.target.files?.[0])} />
                        {uploading[key] && <small className="hint">جاري الرفع…</small>}
                        {v && !uploading[key] && (
                            <small className="ok">
                                ✓ في ملف مرفوع{' '}
                                <a href={v} target="_blank" rel="noopener noreferrer">فتح</a>{' · '}
                                <button type="button" className="link" onClick={() => setValue(key, '')}>إزالة</button>
                            </small>
                        )}
                        {!v && !uploading[key] && <small className="hint">فاضي: بيظهر الافتراضي من التصميم</small>}
                    </div>
                );
            }
            case 'verse': {
                const custom = !VERSES.includes(v);
                return (
                    <div className="fld wide" key={key}>
                        {label}
                        <select value={custom ? '__custom' : v}
                            onChange={(e) => setValue(key, e.target.value === '__custom' ? '' : e.target.value)}>
                            {VERSES.map((x) => <option key={x} value={x}>{x}</option>)}
                            <option value="__custom">✍️ نص خاص</option>
                        </select>
                        {custom && (
                            <textarea rows={2} maxLength={160} value={v} onChange={(e) => setValue(key, e.target.value)} />
                        )}
                    </div>
                );
            }
            default:
                return (
                    <label className="fld" key={key}>
                        {label}
                        <input type="text" maxLength={100} value={v} onChange={(e) => setValue(key, e.target.value)} />
                    </label>
                );
        }
    }

    const paid = o.orderAvailableFeatures.filter((f) => f.featureIsPaid);
    const notes = o.orderAvailableFeatures.filter((f) => !f.featureIsPaid);

    return (
        <div className="od-edit">
            <div className="od-edit-head">
                <h2>✏️ تعديل بيانات الدعوة</h2>
                <p className="hint">التعديل بيطلع للضيوف فوراً إذا الدعوة مفعّلة. السعر ما بيتغير.</p>
            </div>

            <section className="box">
                <h3>الأساسيات</h3>
                <div className="fields">
                    <label className="fld">
                        <span className="fld-label">تاريخ المناسبة <em className="req">*</em></span>
                        <input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
                    </label>
                    <label className="fld">
                        <span className="fld-label">رابط الدعوة <em className="req">*</em></span>
                        <input dir="ltr" maxLength={60} value={slug}
                            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''))} />
                        {slugChanged && <small className="warn-text">⚠️ الرابط القديم رح يوقف يشتغل</small>}
                    </label>
                    <label className="fld">
                        <span className="fld-label">اسم الزبون <em className="req">*</em></span>
                        <input maxLength={100} value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
                    </label>
                    <label className="fld">
                        <span className="fld-label">واتساب الزبون <em className="req">*</em></span>
                        <input type="tel" dir="ltr" maxLength={20} value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
                    </label>
                </div>
            </section>

            {groups.map((g) => (
                <section className="box" key={g.title}>
                    <h3>{g.title}</h3>
                    <div className="fields">{g.fields.map(renderField)}</div>
                </section>
            ))}

            {(paid.length > 0 || notes.length > 0) && (
                <section className="box">
                    <h3>الميزات <small className="hint">(السعر ما بيتغير)</small></h3>
                    {[...paid, ...notes].map((f) => {
                        const locked = f.featureRequiresKey && !features.has(f.featureRequiresKey);
                        return (
                            <label key={f.featureKey} className={['opt', f.featureRequiresKey && 'sub', locked && 'locked'].filter(Boolean).join(' ')}>
                                <input type="checkbox" disabled={locked} checked={features.has(f.featureKey)}
                                    onChange={() => toggleFeature(f.featureKey)} />
                                <span>{locked && '🔒 '}{f.featureNameAr}</span>
                                {f.featureIsPaid ? <small className="muted">مدفوعة</small> : <small className="free">مجانية</small>}
                            </label>
                        );
                    })}
                </section>
            )}

            {error && <p className="form-error">{error}</p>}

            <div className="od-edit-actions">
                <button type="button" className="btn-outline" disabled={saving} onClick={onCancel}>إلغاء</button>
                <button type="button" className="btn-preview" disabled={saving} onClick={openPreview}>👁️ معاينة</button>
                <button type="button" className="btn-primary" disabled={saving} onClick={save}>
                    {saving ? 'جاري الحفظ…' : '💾 حفظ التعديلات'}
                </button>
            </div>

            {previewOpen && (
                <div className="pv-overlay" role="dialog" aria-modal="true" aria-label="معاينة التعديلات">
                    <div className="pv-top">
                        <span>معاينة التعديلات (لسا ما انحفظت)</span>
                        <button type="button" className="pv-close" onClick={() => setPreviewOpen(false)}>✕ رجوع</button>
                    </div>
                    <div className="pv-frame">
                        {previewHtml
                            ? <iframe title="معاينة التعديلات" srcDoc={previewHtml} />
                            : <div className="pv-loading">{previewError || 'جاري التجهيز…'}</div>}
                    </div>
                </div>
            )}
        </div>
    );
}
