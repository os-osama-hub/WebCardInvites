import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useCurrency } from '../currency';
import { Flag } from '../components/CountryPicker';
import AudioPicker from '../components/AudioPicker';
import { makeOgImage } from '../ogImage';
import { FIELD_GROUPS, FIELD_META, SYSTEM_FIELDS, VERSES } from '../fieldMeta';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SLUG_MESSAGES = {
    idle: '',
    checking: 'جاري الفحص…',
    ok: '✓ متاح',
    taken: '✗ مأخوذ، جرّب غيره',
    invalid: 'حروف إنجليزية صغيرة وأرقام و (-) بس، 3 حروف على الأقل',
};

// شرح صغير تحت الإضافات
const ADDON_NOTES = {
    rsvp: 'الأسماء والعدد الكلي بيوصلوك على صفحة طلبك',
    wishes: 'التهاني بتوصلك على صفحة طلبك',
};

// الخانات اللي بتتعبى قصيرة وبتنعرض جنب بعض
const HALF_FIELDS = new Set([
    'GroomName', 'BrideName', 'GroomFamily', 'BrideFamily', 'GroomParent', 'BrideParent',
    'TimeFrom', 'TimeTo', 'GatherTime', 'GatherPlace', 'ZaffaTime', 'ZaffaPlace',
    'GradName', 'GradFamily', 'GradMajor', 'GradUniversity',
    'Journey1Year', 'Journey1Title', 'Journey2Year', 'Journey2Title', 'Journey3Year', 'Journey3Title',
    'Journey4Year', 'Journey4Title', 'Journey5Year', 'Journey5Title',
    'Program1Time', 'Program1Title', 'Program2Time', 'Program2Title', 'Program3Time', 'Program3Title',
    'Program4Time', 'Program4Title', 'Program5Time', 'Program5Title',
]);

// تاريخ اليوم بتوقيت الجهاز (yyyy-mm-dd)
function todayIso() {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

// ===== الحفظ التلقائي على الجهاز (لكل تصميم لحاله) =====
const draftKey = (id) => `wc_draft_${id}`;

function loadDraft(id) {
    try {
        const raw = localStorage.getItem(draftKey(id));
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function saveDraft(id, data) {
    try { localStorage.setItem(draftKey(id), JSON.stringify(data)); } catch { /* مساحة ممتلئة أو ممنوع */ }
}

function clearDraft(id) {
    try { localStorage.removeItem(draftKey(id)); } catch { /* ignore */ }
}

// ===== تنسيق للعرض بنافذة التأكيد =====
function formatDateAr(iso) {
    if (!iso) return '';
    return new Date(`${iso}T00:00:00`).toLocaleDateString('ar-JO-u-nu-latn', {
        weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    });
}

function formatTimeAr(hhmm) {
    if (!hhmm) return '';
    const [h, m] = hhmm.split(':').map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    return d.toLocaleTimeString('ar-JO-u-nu-latn', { hour: 'numeric', minute: '2-digit' });
}

export default function EditorPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const host = window.location.host;
    const { money, country, paysByCliq } = useCurrency();

    const [t, setT] = useState(null);
    const [status, setStatus] = useState('loading');
    const [ready, setReady] = useState(false); // صار في استرجاع للمسودة؟

    const [values, setValues] = useState({ Verse: VERSES[0] });
    const [eventDate, setEventDate] = useState('');
    const [features, setFeatures] = useState(() => new Set());
    const [packageId, setPackageId] = useState(null);
    const [customer, setCustomer] = useState({ name: '', phone: '' });
    const [slug, setSlug] = useState('');
    const [slugState, setSlugState] = useState('idle');
    const [uploading, setUploading] = useState({});
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // المعاينة على كامل الشاشة
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewHtml, setPreviewHtml] = useState('');
    const [previewError, setPreviewError] = useState('');

    // نافذة التأكيد قبل الدفع
    const [confirmOpen, setConfirmOpen] = useState(false);

    // الزبون بيكتب هلأ؟ (لإخفاء شريط الدفع على الموبايل)
    const [typing, setTyping] = useState(false);
    // الكيبورد مفتوح؟ بالآيفون زر "إخفاء الكيبورد" بيسكّره والخانة بتضل محددة،
    // فمنعتمد على ارتفاع الشاشة الظاهر مش بس على التحديد
    const [keyboardOpen, setKeyboardOpen] = useState(true);

    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return; // متصفح قديم: منعتمد على التحديد بس
        let full = vv.height;
        const check = () => {
            if (vv.height > full) full = vv.height;
            setKeyboardOpen(vv.height < full * 0.8);
        };
        const onRotate = () => { full = vv.height; check(); };
        check();
        vv.addEventListener('resize', check);
        window.addEventListener('orientationchange', onRotate);
        return () => {
            vv.removeEventListener('resize', check);
            window.removeEventListener('orientationchange', onRotate);
        };
    }, []);

    // ===== تحميل التصميم + استرجاع المسودة =====
    useEffect(() => {
        setReady(false);
        api.template(id)
            .then((data) => {
                setT(data);

                const d = loadDraft(id);

                // قيم مكتوبة مسبقاً كمثال (محطات رحلة التخرّج مثلاً)، إذا ما في مسودة فيها قيمة
                const defaults = {};
                const year = Number((d?.eventDate || todayIso()).slice(0, 4));
                const ar = (n) => String(n).replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[x]);
                for (const f of data.templateFields) {
                    const m = FIELD_META[f];
                    if (m?.default) defaults[f] = m.default;
                    else if (m?.defaultYear !== undefined) defaults[f] = ar(year + m.defaultYear);
                }
                if (!d && Object.keys(defaults).length) setValues((v) => ({ ...defaults, ...v }));

                if (d) {
                    const featureKeys = new Set(data.features.map((f) => f.featureKey));
                    setValues({ Verse: VERSES[0], ...defaults, ...(d.values ?? {}) });
                    setEventDate(d.eventDate ?? '');
                    setFeatures(new Set((d.features ?? []).filter((k) => featureKeys.has(k))));
                    setPackageId(data.packages.some((p) => p.packageId === d.packageId) ? d.packageId : null);
                    setCustomer({ name: d.customer?.name ?? '', phone: d.customer?.phone ?? '' });
                    setSlug(d.slug ?? '');
                }

                setStatus('ok');
                setReady(true);
            })
            .catch(() => setStatus('error'));
    }, [id]);

    // ===== حفظ تلقائي بعد كل تغيير =====
    useEffect(() => {
        if (!ready) return;
        const timer = setTimeout(() => {
            saveDraft(id, {
                values,
                eventDate,
                features: [...features],
                packageId,
                customer,
                slug,
                savedAt: Date.now(),
            });
        }, 400);
        return () => clearTimeout(timer);
    }, [ready, id, values, eventDate, features, packageId, customer, slug]);

    const byKey = useMemo(
        () => Object.fromEntries((t?.features ?? []).map((f) => [f.featureKey, f])),
        [t]
    );
    const pkg = t?.packages.find((p) => p.packageId === packageId) ?? null;
    const bestPkg = t?.packages[0] ?? null;

    // ===== مجموعات الفورم (بس الخانات الموجودة بالقالب) =====
    const groups = useMemo(() => {
        if (!t) return [];
        const inTemplate = new Set(t.templateFields.filter((f) => !SYSTEM_FIELDS.has(f)));
        const used = new Set();
        const result = [];
        for (const g of FIELD_GROUPS) {
            const fields = g.fields.filter((f) => inTemplate.has(f));
            fields.forEach((f) => used.add(f));
            if (!fields.length) continue;
            // تصميم للعروس لحالها (زي الحنّة) ← "العروس" بدل "العرسان"
            const title = g.title === 'العرسان' && !fields.includes('GroomName') ? 'العروس' : g.title;
            result.push({ ...g, title, fields });
        }
        const rest = [...inTemplate].filter((f) => !used.has(f));
        if (rest.length) result.push({ title: 'تفاصيل أخرى', fields: rest });
        return result;
    }, [t]);

    // ===== السعر (بالدينار، وبينعرض بعملة الزبون) =====
    const total = useMemo(() => {
        if (!t) return 0;
        const paid = [...features].filter((k) => byKey[k]?.featureIsPaid);
        if (pkg) {
            return pkg.packagePrice + paid
                .filter((k) => !pkg.packageFeatureKeys.includes(k))
                .reduce((sum, k) => sum + byKey[k].featurePrice, 0);
        }
        return t.templateBasePrice + paid.reduce((sum, k) => sum + byKey[k].featurePrice, 0);
    }, [t, features, pkg, byKey]);

    const showPkgHint = !pkg && bestPkg && total >= bestPkg.packagePrice;

    // ===== فحص الرابط =====
    useEffect(() => {
        const s = slug.trim();
        if (!s) { setSlugState('idle'); return; }
        if (s.length < 3 || !SLUG_RE.test(s)) { setSlugState('invalid'); return; }
        setSlugState('checking');
        const timer = setTimeout(() => {
            api.slugAvailable(s)
                .then((r) => setSlugState(r.slugAvailable ? 'ok' : 'taken'))
                .catch(() => setSlugState('idle'));
        }, 500);
        return () => clearTimeout(timer);
    }, [slug]);

    // ===== قفل سكرول الصفحة + Esc وقت النوافذ =====
    useEffect(() => {
        if (!previewOpen && !confirmOpen) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            setPreviewOpen(false);
            if (!submitting) setConfirmOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener('keydown', onKey);
        };
    }, [previewOpen, confirmOpen, submitting]);

    // ===== أدوات =====
    const setValue = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

    function toggleFeature(key) {
        const next = new Set(features);
        if (next.has(key)) {
            next.delete(key);
            // شيل اللي بيعتمد عليها
            Object.values(byKey).forEach((f) => { if (f.featureRequiresKey === key) next.delete(f.featureKey); });
            if (pkg && pkg.packageFeatureKeys.includes(key)) setPackageId(null);
        } else {
            const requires = byKey[key]?.featureRequiresKey;
            if (requires && !next.has(requires)) return; // مقفولة لحد ما تتفعّل الأساسية
            next.add(key);
        }
        setFeatures(next);
    }

    function togglePackage(p) {
        if (packageId === p.packageId) {
            setPackageId(null);
            const next = new Set(features);
            p.packageFeatureKeys.forEach((k) => next.delete(k));
            setFeatures(next);
        } else {
            setPackageId(p.packageId);
            setFeatures(new Set([...features, ...p.packageFeatureKeys]));
        }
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

    // ===== المعاينة =====
    async function openPreview() {
        setPreviewOpen(true);
        setPreviewHtml('');
        setPreviewError('');
        try {
            const html = await api.livePreview(t.templateId, {
                previewValues: values,
                previewEventDate: eventDate || null,
                previewFeatureKeys: [...features],
            });
            setPreviewHtml(html);
        } catch (e) {
            setPreviewError(e.message);
        }
    }

    // ===== الإرسال =====
    function validate() {
        for (const g of groups) {
            for (const k of g.fields) {
                if (FIELD_META[k]?.required && !String(values[k] ?? '').trim()) {
                    return `عبّي خانة "${FIELD_META[k].label}"`;
                }
            }
        }
        if (!eventDate) return 'اختار تاريخ المناسبة';
        if (eventDate < todayIso()) return 'تاريخ المناسبة لازم يكون بالمستقبل';
        if (slugState !== 'ok') return 'اختار رابط للدعوة متاح';
        if (!customer.name.trim()) return 'اكتب اسمك';
        if (!customer.phone.trim()) return 'اكتب رقم الواتساب تبعك';
        return '';
    }

    // الخطوة 1: فحص، وبعدين نافذة التأكيد
    function requestSubmit() {
        const msg = validate();
        if (msg) { setError(msg); return; }
        setError('');
        setConfirmOpen(true);
    }

    // الخطوة 2: بعد ما يأكد
    async function doSubmit() {
        setError('');
        setSubmitting(true);
        try {
            // صورة معاينة الواتساب بالأسماء والتاريخ (إذا التصميم بيدعمها)
            const og = await makeOgImage(t.templateId, values, eventDate);
            const r = await api.createOrder({
                orderTemplateId: t.templateId,
                orderSlug: slug.trim(),
                orderCustomerName: customer.name.trim(),
                orderCustomerPhone: customer.phone.trim(),
                orderCustomerEmail: null,
                orderEventDate: eventDate,
                orderValues: og ? { ...values, OgCustomImage: og } : values,
                orderFeatureKeys: [...features],
                orderPackageId: packageId,
                orderRsvpWhatsApp: null,
                orderCountryCode: country?.countryCode ?? 'JO',
            });
            setReady(false); // ما نرجع نحفظ بعد المسح
            clearDraft(id);
            navigate(`/order/${r.orderManageToken}`, { state: r });
        } catch (e) {
            setError(e.message);
            setSubmitting(false);
        }
    }

    // ===== الخانات =====
    function renderField(key) {
        const meta = FIELD_META[key] ?? { label: key };
        const v = values[key] ?? '';
        const half = HALF_FIELDS.has(key);
        const label = (
            <span className="fld-label">
                {meta.label}
                {meta.required && <em className="req"> *</em>}
            </span>
        );

        switch (meta.type) {
            case 'textarea':
                return (
                    <label className={half ? 'fld' : 'fld wide'} key={key}>
                        {label}
                        <textarea rows={3} maxLength={200} value={v} placeholder={meta.placeholder}
                            onChange={(e) => setValue(key, e.target.value)} />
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
                        <input type="url" dir="ltr" maxLength={300} value={v} placeholder={meta.placeholder}
                            onChange={(e) => setValue(key, e.target.value)} />
                    </label>
                );

            case 'audio':
                // فيديو أو صوت ← دقيقة ونص من البداية اللي بيختارها الزبون
                return (
                    <div className="fld wide" key={key}>
                        {label}
                        <AudioPicker value={v} onChange={(url) => setValue(key, url)} />
                    </div>
                );

            case 'image': {
                const pickImage = (
                    <input type="file" className="vh-input" accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => { handleUpload(key, 'image', e.target.files?.[0]); e.target.value = ''; }} />
                );
                return (
                    <div className="fld wide" key={key}>
                        {label}
                        {uploading[key] ? (
                            <div className="up-card"><span className="up-ico">⏳</span><span>جاري رفع الصورة…</span></div>
                        ) : v ? (
                            <div className="up-card">
                                <img className="up-thumb" src={v} alt="" />
                                <span className="up-text">✓ الصورة جاهزة</span>
                                <div className="up-actions">
                                    <label className="up-btn">🔄 تغيير{pickImage}</label>
                                    <button type="button" className="up-btn danger" onClick={() => setValue(key, '')}>إزالة</button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <label className="pick-btn">📷 اختار صورة{pickImage}</label>
                                <small className="hint">{meta.hint ?? 'إذا ما رفعت صورة بتظهر صورة افتراضية من التصميم'}</small>
                            </>
                        )}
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
                            <option value="__custom">✍️ بدي أكتب بنفسي</option>
                        </select>
                        {custom && (
                            <textarea rows={2} maxLength={160} value={v} placeholder="اكتب الآية أو الدعاء"
                                onChange={(e) => setValue(key, e.target.value)} />
                        )}
                    </div>
                );
            }

            default:
                return (
                    <label className={half ? 'fld' : 'fld wide'} key={key}>
                        {label}
                        <input type="text" maxLength={100} value={v} placeholder={meta.placeholder}
                            onChange={(e) => setValue(key, e.target.value)} />
                    </label>
                );
        }
    }

    // ===== الإضافات (الفرعية تحت الأساسية) =====
    function renderAddon(f, isChild = false) {
        const locked = isChild && !features.has(f.featureRequiresKey);
        const cls = ['opt', isChild && 'sub', locked && 'locked'].filter(Boolean).join(' ');
        return (
            <label className={cls} key={f.featureKey}>
                <input type="checkbox" disabled={locked}
                    checked={features.has(f.featureKey)} onChange={() => toggleFeature(f.featureKey)} />
                <span>
                    {locked && '🔒 '}
                    {f.featureNameAr}
                    {isChild && locked && <small> (فعّل الإضافة الأساسية أول)</small>}
                    {!isChild && ADDON_NOTES[f.featureKey] && <small className="opt-note">{ADDON_NOTES[f.featureKey]}</small>}
                </span>
                <b>+{money(f.featurePrice)}</b>
            </label>
        );
    }

    // ===== الصفحة =====
    if (status === 'loading') return <p className="empty">جاري التحميل…</p>;
    if (status === 'error' || !t) {
        return <p className="empty">التصميم مش موجود. <Link to="/designs">ارجع للتصاميم</Link></p>;
    }

    const addons = t.features.filter((f) => f.featureIsPaid);
    const notes = t.features.filter((f) => !f.featureIsPaid);
    const topAddons = addons.filter((f) => !f.featureRequiresKey || !byKey[f.featureRequiresKey]);
    const childrenOf = (key) => addons.filter((f) => f.featureRequiresKey === key);

    // التاريخ بيندمج بكرت "موعد الحفلة" مع الوقت
    const hasWhenGroup = groups.some((g) => g.id === 'when');
    const dateField = (
        <label className="fld wide date-fld">
            <span className="fld-label">تاريخ المناسبة <em className="req">*</em></span>
            <input type="date" min={todayIso()} value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
        </label>
    );

    // وقت الكتابة على الموبايل: الشريط اللي تحت بيختفي عشان ما يغطي الخانة
    const isTypingTarget = (el) =>
        el && (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' ||
            (el.tagName === 'INPUT' && !['checkbox', 'radio', 'file', 'button', 'submit'].includes(el.type)));

    return (
        <div className={typing && keyboardOpen ? 'editor solo typing' : 'editor solo'}>
            <div className="editor-form"
                onFocus={(e) => { if (isTypingTarget(e.target)) setTyping(true); }}
                onBlur={(e) => { if (!isTypingTarget(e.relatedTarget)) setTyping(false); }}>
                <Link to="/designs" className="back">→ رجوع للتصاميم</Link>
                <h1>صمّم دعوتك</h1>
                <p className="muted">{t.templateName} · كل إشي بتكتبه بينحفظ على جهازك تلقائياً</p>

                {!hasWhenGroup && (
                    <section className="box">
                        <h3>موعد الحفلة</h3>
                        {dateField}
                    </section>
                )}

                {groups.map((g) => (
                    <section className="box" key={g.title}>
                        <h3>{g.title}</h3>
                        {g.hint && <p className="hint">{g.hint}</p>}
                        {g.id === 'when' && dateField}
                        <div className={g.layout === 'time-place' ? 'fields tp' : g.layout === 'journey' ? 'fields jr' : 'fields'}>{g.fields.map(renderField)}</div>
                    </section>
                ))}

                {(addons.length > 0 || bestPkg) && (
                    <section className="box">
                        <h3>الإضافات</h3>

                        {bestPkg && (
                            <button type="button" className={pkg ? 'pkg-toggle on' : 'pkg-toggle'} onClick={() => togglePackage(bestPkg)}>
                                <span className="pkg-text">
                                    <b>{pkg ? '✓ ' : ''}⭐ {bestPkg.packageNameAr}</b>
                                    <small>{bestPkg.packageDescription}</small>
                                </span>
                                <span className="pkg-price">
                                    {bestPkg.packageOldPrice && <s>{money(bestPkg.packageOldPrice)}</s>}
                                    <b>{money(bestPkg.packagePrice)}</b>
                                </span>
                            </button>
                        )}

                        {topAddons.map((f) => (
                            <div className="opt-group" key={f.featureKey}>
                                {renderAddon(f)}
                                {childrenOf(f.featureKey).map((c) => renderAddon(c, true))}

                            </div>
                        ))}
                    </section>
                )}

                {notes.length > 0 && (
                    <section className="box">
                        <h3>ملاحظات للضيوف <small className="free">مجاناً</small></h3>
                        {notes.map((f) => (
                            <label className="opt" key={f.featureKey}>
                                <input type="checkbox" checked={features.has(f.featureKey)} onChange={() => toggleFeature(f.featureKey)} />
                                <span>{f.featureNameAr}</span>
                            </label>
                        ))}
                    </section>
                )}

                <section className="box">
                    <h3>رابط الدعوة <em className="req">*</em></h3>
                    <div className="slug" dir="ltr">
                        <span>{host}/i/</span>
                        <input value={slug} placeholder="ahmad-sara" maxLength={60}
                            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''))} />
                    </div>
                    {SLUG_MESSAGES[slugState] && <small className={`slug-msg ${slugState}`}>{SLUG_MESSAGES[slugState]}</small>}
                </section>

                <section className="box">
                    <h3>معلوماتك</h3>
                    <div className="fields">
                        <label className="fld">
                            <span className="fld-label">اسمك <em className="req">*</em></span>
                            <input maxLength={100} value={customer.name}
                                onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
                        </label>
                        <label className="fld">
                            <span className="fld-label">رقم الواتساب <em className="req">*</em></span>
                            <input type="tel" dir="ltr" placeholder="07XXXXXXXX" maxLength={20} value={customer.phone}
                                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
                        </label>
                    </div>
                    <p className="hint">على هالرقم بيوصلك رابط دعوتك على الواتساب</p>
                </section>

                {showPkgHint && (
                    <p className="pkg-hint">💡 الباقة المميزة فيها كل الإضافات بـ {money(bestPkg.packagePrice)} بس</p>
                )}

                <div className="checkout">
                    <div className="total">
                        <small>المجموع</small>
                        <b>{money(total)}</b>
                    </div>
                    <div className="checkout-btns">
                        <button className="btn-preview" type="button" onClick={openPreview}>👁️ معاينة</button>
                        <button className="btn-primary" type="button" disabled={submitting} onClick={requestSubmit}>
                            متابعة للدفع
                        </button>
                    </div>
                    {error && !confirmOpen && <p className="form-error">{error}</p>}
                </div>
            </div>

            {/* ===== المعاينة على كامل الشاشة ===== */}
            {previewOpen && (
                <div className="pv-overlay" role="dialog" aria-modal="true" aria-label="معاينة دعوتك">
                    <div className="pv-top">
                        <span>معاينة دعوتك</span>
                        <button type="button" className="pv-close" onClick={() => setPreviewOpen(false)}>✕ رجوع للتعديل</button>
                    </div>
                    <div className="pv-frame">
                        {previewHtml
                            ? <iframe title="معاينة دعوتك" srcDoc={previewHtml} />
                            : <div className="pv-loading">{previewError || 'جاري تجهيز دعوتك…'}</div>}
                    </div>
                </div>
            )}

            {/* ===== التأكيد قبل الدفع ===== */}
            {confirmOpen && (
                <div className="cm-backdrop" onClick={() => !submitting && setConfirmOpen(false)}>
                    <div className="cm-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                        <h3>تأكد من بياناتك قبل الطلب</h3>
                        <p className="cm-warn">
                            ⚠️ تأكد إنه الأسماء والتاريخ والقاعة صحيحة، لأنه بعد الطلب ما بتقدر تعدّل.
                            إذا لقيت غلط بعدين، تواصل معنا على الواتساب وبنعدّله إلك.
                        </p>

                        <dl className="cm-sum">
                            {(values.GroomName || values.BrideName) && (
                                values.GroomName && values.BrideName
                                    ? <div><dt>العرسان</dt><dd>{values.GroomName} و{values.BrideName}</dd></div>
                                    : <div><dt>{values.GroomName ? 'العريس' : 'العروس'}</dt><dd>{values.GroomName || values.BrideName}</dd></div>
                            )}
                            {values.GradName && (
                                <div><dt>الخرّيجة</dt><dd>{values.GradName} {values.GradFamily ?? ''}</dd></div>
                            )}
                            <div><dt>التاريخ</dt><dd>{formatDateAr(eventDate)}</dd></div>
                            {values.TimeFrom && (
                                <div>
                                    <dt>الوقت</dt>
                                    <dd>{formatTimeAr(values.TimeFrom)}{values.TimeTo ? ` – ${formatTimeAr(values.TimeTo)}` : ''}</dd>
                                </div>
                            )}
                            {values.HallName && <div><dt>القاعة</dt><dd>{values.HallName}</dd></div>}
                            <div><dt>الرابط</dt><dd dir="ltr">{host}/i/{slug}</dd></div>
                            <div>
                                <dt>الدفع</dt>
                                <dd className="cm-pay">
                                    <Flag code={country?.countryCode} size={18} />
                                    {paysByCliq ? 'CliQ' : 'حوالة مالية'}
                                </dd>
                            </div>
                            <div className="cm-total"><dt>المجموع</dt><dd>{money(total)}</dd></div>
                        </dl>

                        <button type="button" className="link cm-preview"
                            onClick={() => { setConfirmOpen(false); openPreview(); }}>
                            👁️ شوف الدعوة مرة أخيرة
                        </button>

                        {error && <p className="form-error">{error}</p>}

                        <div className="cm-btns">
                            <button type="button" className="btn-outline" disabled={submitting} onClick={() => setConfirmOpen(false)}>
                                خليني أراجع
                            </button>
                            <button type="button" className="btn-primary" disabled={submitting} onClick={doSubmit}>
                                {submitting ? 'جاري الإرسال…' : 'تمام، كمّل'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}