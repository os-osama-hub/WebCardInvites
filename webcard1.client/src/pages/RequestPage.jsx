import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useCurrency } from '../currency';
import { useSiteSettings } from '../useSiteSettings';
import { BRAND } from '../brand';
import { copyText } from '../copyText';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { FIELD_GROUPS, FIELD_META, SYSTEM_FIELDS, VERSES } from '../fieldMeta';

// فورم الطلب العام: مش ظاهر بالمنيو ولا بالكتالوج، بتبعت رابطه للزبون بعد ما تحكي معه
// /request أو /request?design=4 (التصميم بيكون مختار)

const ADD_ONS = ['rsvp', 'wishes'];

// الفورم مقسوم لخطوات قصيرة
const STEPS = ['التصميم ومعلوماتك', 'تفاصيل المناسبة', 'الإضافات والملاحظات', 'الدفع'];

const EMPTY = {
    customerName: '',
    customerPhone: '',
    eventDate: '',
    notes: '',
    website: '', // فخ للبوتات
};

// خانات مطلوبة (إذا موجودة بالتصميم)، زي المحرر القديم
const REQUIRED = ['EventType', 'GroomName', 'BrideName', 'GradName', 'HallName', 'TimeFrom'];

// الخانات القصيرة بتنعرض جنب بعض (زي المحرر القديم)
const HALF_FIELDS = new Set([
    'GroomName', 'BrideName', 'GroomFamily', 'BrideFamily', 'GroomParent', 'BrideParent',
    'TimeFrom', 'TimeTo', 'GatherTime', 'GatherPlace', 'ZaffaTime', 'ZaffaPlace',
    'GradName', 'GradFamily', 'GradMajor', 'GradUniversity',
    'Journey1Year', 'Journey1Title', 'Journey2Year', 'Journey2Title', 'Journey3Year', 'Journey3Title',
    'Journey4Year', 'Journey4Title', 'Journey5Year', 'Journey5Title',
    'Program1Time', 'Program1Title', 'Program2Time', 'Program2Title', 'Program3Time', 'Program3Title',
    'Program4Time', 'Program4Title', 'Program5Time', 'Program5Title',
]);

const arDigits = (n) => String(n).replace(/\d/g, (x) => '٠١٢٣٤٥٦٧٨٩'[x]);

function useNoIndex(title) {
    useEffect(() => {
        const prevTitle = document.title;
        document.title = title;
        const meta = document.createElement('meta');
        meta.name = 'robots';
        meta.content = 'noindex, nofollow';
        document.head.appendChild(meta);
        return () => {
            document.title = prevTitle;
            meta.remove();
        };
    }, [title]);
}

function CopyBtn({ text }) {
    const [done, setDone] = useState(false);
    return (
        <Button
            type="button"
            variant="outline" size="xs"
            onClick={(e) => {
                e.stopPropagation();
                copyText(text).then((ok) => {
                    if (!ok) return;
                    setDone(true);
                    setTimeout(() => setDone(false), 1500);
                });
            }}
        >
            {done ? '✓ تم النسخ' : 'نسخ'}
        </Button>
    );
}

export default function RequestPage() {
    useNoIndex(`طلب دعوة | ${BRAND.name}`);
    const [params] = useSearchParams();
    const { money } = useCurrency();
    const s = useSiteSettings();

    const [templates, setTemplates] = useState(null);
    const [templateId, setTemplateId] = useState(params.get('design') || '');
    const [details, setDetails] = useState(null);
    const [features, setFeatures] = useState([]);
    const [pricing, setPricing] = useState([]);
    const [f, setF] = useState(EMPTY);
    const [values, setValues] = useState({}); // خانات التصميم
    const [step, setStep] = useState(0);
    const setValue = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));
    const [method, setMethod] = useState('Cliq');
    const [error, setError] = useState('');
    const [confirming, setConfirming] = useState(false);
    const [sending, setSending] = useState(false);
    const [done, setDone] = useState(null);

    const set = (key) => (e) => setF((x) => ({ ...x, [key]: e.target.value }));

    // أسعار الإضافات
    useEffect(() => {
        api.pricing()
            .then((p) => setPricing(p.pricingFeatures))
            .catch(() => setPricing([]));
    }, []);

    // التصاميم للقائمة
    useEffect(() => {
        api.templates()
            .then(setTemplates)
            .catch(() => setTemplates([]));
    }, []);

    // تفاصيل التصميم المختار (السعر والإضافات)
    useEffect(() => {
        setDetails(null);
        if (!templateId) return;
        let alive = true;
        api.template(templateId)
            .then((d) => {
                if (!alive) return;
                setDetails(d);
                // قيم جاهزة كمثال (محطات التخرّج، برنامج الليلة، الآية)، والزبون بيعدّلها
                const year = new Date().getFullYear();
                const defaults = { Verse: VERSES[0] };
                for (const key of d.templateFields) {
                    const m = FIELD_META[key];
                    if (m?.default) defaults[key] = m.default;
                    else if (m?.defaultYear !== undefined) defaults[key] = arDigits(year + m.defaultYear);
                }
                setValues((v) => ({ ...defaults, ...v }));
            })
            .catch(() => alive && setDetails(null));
        return () => {
            alive = false;
        };
    }, [templateId]);

    // الإضافتين بس: تأكيد الحضور والتهاني
    const addOns = useMemo(() => ADD_ONS.map((key) => pricing.find((f) => f.featureKey === key)).filter(Boolean), [pricing]);

    function toggleFeature(feat) {
        setFeatures((cur) => (cur.includes(feat.featureKey)
            ? cur.filter((k) => k !== feat.featureKey)
            : [...cur, feat.featureKey]));
    }

    const total = useMemo(() => {
        if (!details) return 0;
        return (
            details.templateBasePrice +
            addOns.filter((a) => features.includes(a.featureKey)).reduce((sum, a) => sum + a.featurePrice, 0)
        );
    }, [details, addOns, features]);

    const today = new Date().toISOString().slice(0, 10);

    // مجموعات الخانات (بس الموجودة بالتصميم)، بنفس ترتيب المحرر القديم
    const groups = useMemo(() => {
        if (!details) return [];
        const inTemplate = new Set(details.templateFields.filter((k) => !SYSTEM_FIELDS.has(k)));
        const used = new Set();
        const result = [];
        for (const g of FIELD_GROUPS) {
            const fields = g.fields.filter((k) => inTemplate.has(k));
            fields.forEach((k) => used.add(k));
            if (!fields.length) continue;
            const title = g.title === 'العرسان' && !fields.includes('GroomName') ? 'العروس' : g.title;
            result.push({ ...g, title, fields });
        }
        const rest = [...inTemplate].filter((k) => !used.has(k));
        if (rest.length) result.push({ title: 'تفاصيل أخرى', fields: rest });
        return result;
    }, [details]);
    const fieldKeys = groups.flatMap((g) => g.fields);

    // فحص كل خطوة لحالها
    function checkStep(i) {
        if (i === 0) {
            if (!templateId) return 'اختار التصميم.';
            if (f.customerName.trim().length < 2) return 'اكتب اسمك.';
            if (f.customerPhone.replace(/\D/g, '').length < 9) return 'اكتب رقم واتساب صحيح.';
        }
        if (i === 1) return checkDetails();
        return '';
    }

    function checkDetails() {
        if (!details) return 'استنّى لحد ما تنزل خانات التصميم.';
        if (!f.eventDate) return 'اختار تاريخ المناسبة.';
        if (f.eventDate < today) return 'تاريخ المناسبة لازم يكون بالمستقبل.';
        const missing = fieldKeys.find((k) => REQUIRED.includes(k) && !(values[k] ?? '').trim());
        if (missing) return `عبّي خانة "${FIELD_META[missing]?.label ?? missing}".`;
        const badUrl = fieldKeys.find((k) => FIELD_META[k]?.type === 'url' && (values[k] ?? '').trim() && !/^https:\/\//i.test(values[k].trim()));
        if (badUrl) return `"${FIELD_META[badUrl].label}" لازم يبدأ بـ https://`;
        return '';
    }

    const check = () => [0, 1, 2, 3].map(checkStep).find(Boolean) || '';

    function goTo(i) {
        setStep(i);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // "التالي" بيفحص الخطوة الحالية، وبآخر خطوة بيفتح نافذة التأكيد
    function next(e) {
        e.preventDefault();
        const msg = step < STEPS.length - 1 ? checkStep(step) : check();
        setError(msg);
        if (msg) return;
        if (step < STEPS.length - 1) goTo(step + 1);
        else setConfirming(true);
    }

    async function send() {
        setSending(true);
        setError('');
        try {
            await api.createFormRequest({
                formRequestTemplateId: Number(templateId),
                formRequestCustomerName: f.customerName.trim(),
                formRequestCustomerPhone: f.customerPhone.trim(),
                formRequestEventDate: f.eventDate,
                formRequestValues: Object.fromEntries(
                    fieldKeys.map((k) => [k, (values[k] ?? '').trim()]).filter(([, v]) => v),
                ),
                formRequestRsvp: features.includes('rsvp'),
                formRequestWishes: features.includes('wishes'),
                formRequestNotes: f.notes.trim() || null,
                formRequestPaymentMethod: method,
                website: f.website,
            });
            setDone(true);
            window.scrollTo({ top: 0 });
        } catch (err) {
            setError(err.message);
        } finally {
            setSending(false);
            setConfirming(false);
        }
    }

    // ===== خانة وحدة (زي المحرر القديم) =====
    function renderField(key) {
        const meta = FIELD_META[key] ?? { label: key };
        const v = values[key] ?? '';
        const half = HALF_FIELDS.has(key);
        const required = REQUIRED.includes(key);
        const label = (
            <span className="fld-label">
                {meta.label}
                {required && <i className="req"> *</i>}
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
            case 'image':
            case 'audio':
                // الصور والمقاطع الصوتية بتنبعت على إنستغرام
                return (
                    <div className="fld wide" key={key}>
                        {meta.type === 'image' && label}
                        <p className="hint">
                            {meta.type === 'image' ? 'ابعتي الصورة' : 'إذا بدك مقطع صوتي، ابعتيه'} إلنا على إنستغرام{' '}
                            <span dir="ltr">{BRAND.instagramHandle}</span> بعد ما تبعتي الفورم.
                        </p>
                    </div>
                );
            case 'verse': {
                const custom = !VERSES.includes(v);
                return (
                    <div className="fld wide" key={key}>
                        {label}
                        <select value={custom ? '__custom' : v}
                            onChange={(e) => setValue(key, e.target.value === '__custom' ? '' : e.target.value)}>
                            {VERSES.map((x) => <option key={x} value={x}>{x}</option>)}
                            <option value="__custom">بدي أكتب بنفسي</option>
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

    const dateField = (
        <label className="fld wide date-fld">
            <span className="fld-label">تاريخ المناسبة <i className="req">*</i></span>
            <input type="date" min={today} value={f.eventDate} onChange={set('eventDate')} />
        </label>
    );

    // ملخص للتأكيد: الخانات المعبّاية (بدون الطويلة)
    const summary = fieldKeys
        .filter((k) => (values[k] ?? '').trim() && !['textarea', 'verse', 'image', 'audio'].includes(FIELD_META[k]?.type))
        .slice(0, 8);

    if (done) {
        return (
            <div className="request-page order-done">
                <div className="okc">✓</div>
                <h1>وصلتنا معلوماتك 🤍</h1>
                <p className="hint">رح نجهّز دعوتك ونتواصل معك على الواتساب أو إنستغرام بأقرب وقت.</p>
                <Button asChild variant="outline"><a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
                    {BRAND.instagramHandle}
                </a></Button>
            </div>
        );
    }

    const designName = templates?.find((t) => String(t.templateId) === String(templateId))?.templateName;
    const chosenNames = addOns.filter((a) => features.includes(a.featureKey)).map((a) => a.featureNameAr);

    return (
        <div className="request-page">
            <header className="request-head">
                <h1>طلب دعوة</h1>
                <p className="hint">عبّوا معلوماتكم، وإحنا بنجهّز الدعوة وبنبعتلكم الرابط.</p>
            </header>

            {/* شريط الخطوات */}
            <div className="rq-steps" aria-label={`الخطوة ${step + 1} من ${STEPS.length}`}>
                <div className="rq-bars">
                    {STEPS.map((s, i) => <span key={s} className={i <= step ? 'on' : ''} />)}
                </div>
                <p><b>الخطوة {step + 1} من {STEPS.length}</b> · {STEPS[step]}</p>
            </div>

            <form onSubmit={next} noValidate>
                {/* فخ للبوتات: مخفي عن الناس */}
                <input
                    type="text"
                    name="website"
                    value={f.website}
                    onChange={set('website')}
                    tabIndex={-1}
                    autoComplete="off"
                    className="hp-field"
                    aria-hidden="true"
                />

{step === 0 && (
<>
                <section className="box">
                    <h3>التصميم</h3>
                    <label className="fld">
                        <span className="fld-label">
                            اختار التصميم <i className="req">*</i>
                        </span>
                        <select value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                            <option value="">{templates ? '— اختار —' : 'جاري التحميل…'}</option>
                            {(templates ?? []).map((t) => (
                                <option key={t.templateId} value={t.templateId}>
                                    {t.templateName} ({t.templateCategory})
                                </option>
                            ))}
                        </select>
                    </label>
                    {templateId && (
                        <p className="hint">
                            <a href={`/preview/${templateId}`} target="_blank" rel="noopener noreferrer">
                                👁️ معاينة التصميم
                            </a>
                        </p>
                    )}
                </section>

                <section className="box">
                    <h3>معلوماتك</h3>
                    <div className="fields">
                        <label className="fld">
                            <span className="fld-label">
                                الاسم <i className="req">*</i>
                            </span>
                            <input value={f.customerName} onChange={set('customerName')} maxLength={100} />
                        </label>
                        <label className="fld">
                            <span className="fld-label">
                                رقم الواتساب <i className="req">*</i>
                            </span>
                            <input
                                type="tel"
                                dir="ltr"
                                value={f.customerPhone}
                                onChange={set('customerPhone')}
                                maxLength={20}
                                placeholder="07XXXXXXXX"
                            />
                        </label>
                    </div>
                </section>

</>
)}

{step === 1 && (
<>
                {/* ===== خانات التصميم (نفس المحرر القديم) ===== */}
                {details ? (
                    <>
                        {!groups.some((g) => g.id === 'when') && (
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
                                <div className={g.layout === 'time-place' ? 'fields tp' : g.layout === 'journey' ? 'fields jr' : 'fields'}>
                                    {g.fields.map(renderField)}
                                </div>
                            </section>
                        ))}
                    </>
                ) : templateId ? (
                    <p className="empty">جاري تحميل خانات التصميم…</p>
                ) : (
                    <p className="hint">اختار التصميم وبتطلعلك خاناته.</p>
                )}

</>
)}

{step === 2 && (
<>
                {addOns.length > 0 && (
                    <section className="box">
                        <h3>الإضافات</h3>
                        {addOns.map((a) => (
                            <label key={a.featureKey} className="opt">
                                <input
                                    type="checkbox"
                                    checked={features.includes(a.featureKey)}
                                    onChange={() => toggleFeature(a)}
                                />
                                <span>{a.featureNameAr}</span>
                                <b>+{money(a.featurePrice)}</b>
                            </label>
                        ))}
                    </section>
                )}

                <section className="box">
                    <h3>ملاحظات</h3>
                    <textarea
                        rows={4}
                        value={f.notes}
                        onChange={set('notes')}
                        maxLength={2000}
                        placeholder="اكتبوا ملاحظاتكم الخاصة"
                    />
                    <p className="hint">اكتبوا ملاحظاتكم الخاصة: آية، جملة معيّنة، ألوان، أي تفصيلة بدكم ياها.</p>
                </section>

</>
)}

{step === 3 && (
<>
                <section className="box">
                    <h3>الدفع</h3>
                    <p className="hint">اختاروا الطريقة المناسبة إلكم، وحوّلوا المبلغ على هالمعلومات.</p>
                    <div className="pay-split">
                        {/* يمين: الدولي */}
                        <div
                            role="button"
                            tabIndex={0}
                            className={`pay-card${method === 'Transfer' ? ' on' : ''}`}
                            onClick={() => setMethod('Transfer')}
                            onKeyDown={(e) => e.key === 'Enter' && setMethod('Transfer')}
                        >
                            <h4>🌍 من برّا الأردن (حوالة)</h4>
                            {s.TransferReceiverName ? (
                                <div className="pay-rows">
                                    <div className="pay-row">
                                        <span>اسم المستلم</span>
                                        <b dir="ltr">{s.TransferReceiverName}</b>
                                        <CopyBtn text={s.TransferReceiverName} />
                                    </div>
                                    <div className="pay-row">
                                        <span>الدولة</span>
                                        <b>الأردن (Jordan)</b>
                                    </div>
                                    {s.TransferReceiverCity && (
                                        <div className="pay-row">
                                            <span>المدينة</span>
                                            <b dir="ltr">{s.TransferReceiverCity}</b>
                                        </div>
                                    )}
                                    {s.TransferReceiverPhone && (
                                        <div className="pay-row">
                                            <span>رقم المستلم</span>
                                            <b dir="ltr">{s.TransferReceiverPhone}</b>
                                            <CopyBtn text={s.TransferReceiverPhone} />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="hint">تواصلوا معنا على إنستغرام لمعلومات الحوالة.</p>
                            )}
                            <p className="pay-note">ويسترن يونيون أو أي شركة تحويل.</p>
                        </div>

                        {/* يسار: CliQ بالأردن */}
                        <div
                            role="button"
                            tabIndex={0}
                            className={`pay-card${method === 'Cliq' ? ' on' : ''}`}
                            onClick={() => setMethod('Cliq')}
                            onKeyDown={(e) => e.key === 'Enter' && setMethod('Cliq')}
                        >
                            <h4>🇯🇴 من الأردن (CliQ)</h4>
                            {s.CliqAlias ? (
                                <div className="pay-rows">
                                    <div className="pay-row">
                                        <span>اسم CliQ</span>
                                        <b dir="ltr">{s.CliqAlias}</b>
                                        <CopyBtn text={s.CliqAlias} />
                                    </div>
                                    {s.CliqReceiverName && (
                                        <div className="pay-row">
                                            <span>اسم المستلم</span>
                                            <b>{s.CliqReceiverName}</b>
                                        </div>
                                    )}
                                    <div className="pay-row">
                                        <span>البنك</span>
                                        <b>بنك الاتحاد</b>
                                    </div>
                                </div>
                            ) : (
                                <p className="hint">تواصلوا معنا على إنستغرام لمعلومات الدفع.</p>
                            )}
                        </div>
                    </div>
                </section>

</>
)}

                {/* أزرار الخطوات + المجموع (والخطأ فوقهم عشان يبيّن دايماً) */}
                <div className="rq-nav">
                    {error && !confirming && <p className="form-error rq-error" role="alert">{error}</p>}
                    <div className="total">
                        <small>المجموع</small>
                        <b>{details ? money(total) : '—'}</b>
                    </div>
                    <div className="rq-nav-btns">
                        {step > 0 && (
                            <Button variant="outline" onClick={() => { setError(''); goTo(step - 1); }}>
                                <ArrowRight aria-hidden="true" /> رجوع
                            </Button>
                        )}
                        <Button type="submit">
                            {step < STEPS.length - 1 ? <>التالي <ArrowLeft aria-hidden="true" /></> : 'إرسال الطلب'}
                        </Button>
                    </div>
                </div>
            </form>

            {confirming && (
                <div className="cm-backdrop" onClick={() => !sending && setConfirming(false)}>
                    <div className="cm-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                        <h3>متأكد من معلوماتك؟</h3>
                        <dl className="cm-sum">
                            <div>
                                <dt>التصميم</dt>
                                <dd>{designName}</dd>
                            </div>
                            <div>
                                <dt>الاسم</dt>
                                <dd>{f.customerName}</dd>
                            </div>
                            <div>
                                <dt>الواتساب</dt>
                                <dd dir="ltr">{f.customerPhone}</dd>
                            </div>
                            <div>
                                <dt>التاريخ</dt>
                                <dd dir="ltr">{f.eventDate}</dd>
                            </div>
                            {summary.map((k) => (
                                <div key={k}>
                                    <dt>{FIELD_META[k]?.label ?? k}</dt>
                                    <dd>{values[k]}</dd>
                                </div>
                            ))}
                            {chosenNames.length > 0 && (
                                <div>
                                    <dt>الإضافات</dt>
                                    <dd>{chosenNames.join('، ')}</dd>
                                </div>
                            )}
                            <div>
                                <dt>الدفع</dt>
                                <dd>{method === 'Cliq' ? 'CliQ' : 'حوالة'}</dd>
                            </div>
                            <div className="cm-total">
                                <dt>المجموع</dt>
                                <dd>{money(total)}</dd>
                            </div>
                        </dl>
                        {error && <p className="form-error">{error}</p>}
                        <div className="cm-btns">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={sending}
                                onClick={() => setConfirming(false)}
                            >
                                رجوع للتعديل
                            </Button>
                            <Button type="button" variant="default" disabled={sending} onClick={send}>
                                {sending ? 'جاري الإرسال…' : 'تأكيد وإرسال'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
