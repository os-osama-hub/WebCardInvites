import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useCurrency } from '../currency';
import { useSiteSettings } from '../useSiteSettings';
import { BRAND } from '../brand';
import { copyText } from '../copyText';
import { Button } from '../components/ui/button';

// فورم الطلب العام: مش ظاهر بالمنيو ولا بالكتالوج، بتبعت رابطه للزبون بعد ما تحكي معه
// /request أو /request?design=4 (التصميم بيكون مختار)

const ADD_ONS = ['rsvp', 'wishes'];
const EVENT_TYPES = ['حفل زفاف', 'خطوبة', 'حنّة', 'تخرّج', 'عقد قران', 'عيد ميلاد'];

const EMPTY = {
    customerName: '',
    customerPhone: '',
    eventType: '',
    ownerNames: '',
    eventDate: '',
    timeFrom: '',
    hallName: '',
    mapUrl: '',
    notes: '',
    website: '', // فخ للبوتات
};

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
            .then((d) => alive && setDetails(d))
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

    function check() {
        if (!templateId) return 'اختار التصميم.';
        if (f.customerName.trim().length < 2) return 'اكتب اسمك.';
        if (f.customerPhone.replace(/\D/g, '').length < 9) return 'اكتب رقم واتساب صحيح.';
        if (!f.eventType.trim()) return 'اختار نوع المناسبة.';
        if (!f.ownerNames.trim()) return 'اكتب أسماء أصحاب المناسبة.';
        if (!f.eventDate) return 'اختار تاريخ المناسبة.';
        if (f.eventDate < today) return 'تاريخ المناسبة لازم يكون بالمستقبل.';
        if (f.mapUrl.trim() && !/^https:\/\//i.test(f.mapUrl.trim())) return 'رابط الموقع لازم يبدأ بـ https://';
        return '';
    }

    function openConfirm(e) {
        e.preventDefault();
        const msg = check();
        setError(msg);
        if (!msg) setConfirming(true);
    }

    async function send() {
        setSending(true);
        setError('');
        try {
            await api.createFormRequest({
                formRequestTemplateId: Number(templateId),
                formRequestCustomerName: f.customerName.trim(),
                formRequestCustomerPhone: f.customerPhone.trim(),
                formRequestEventType: f.eventType.trim(),
                formRequestOwnerNames: f.ownerNames.trim(),
                formRequestEventDate: f.eventDate,
                formRequestTimeFrom: f.timeFrom || null,
                formRequestHallName: f.hallName.trim() || null,
                formRequestMapUrl: f.mapUrl.trim() || null,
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

            <form onSubmit={openConfirm} noValidate>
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

                <section className="box">
                    <h3>المناسبة</h3>
                    <div className="fields">
                        <label className="fld">
                            <span className="fld-label">
                                نوع المناسبة <i className="req">*</i>
                            </span>
                            <input list="event-types" value={f.eventType} onChange={set('eventType')} maxLength={60} />
                            <datalist id="event-types">
                                {EVENT_TYPES.map((x) => (
                                    <option key={x} value={x} />
                                ))}
                            </datalist>
                        </label>
                        <label className="fld">
                            <span className="fld-label">
                                أسماء أصحاب المناسبة <i className="req">*</i>
                            </span>
                            <input
                                value={f.ownerNames}
                                onChange={set('ownerNames')}
                                maxLength={150}
                                placeholder="مثلاً: أحمد و سارة"
                            />
                        </label>
                        <label className="fld">
                            <span className="fld-label">
                                التاريخ <i className="req">*</i>
                            </span>
                            <input type="date" min={today} value={f.eventDate} onChange={set('eventDate')} />
                        </label>
                        <label className="fld">
                            <span className="fld-label">الساعة</span>
                            <input type="time" value={f.timeFrom} onChange={set('timeFrom')} />
                        </label>
                        <label className="fld">
                            <span className="fld-label">اسم القاعة / المكان</span>
                            <input value={f.hallName} onChange={set('hallName')} maxLength={150} />
                        </label>
                        <label className="fld">
                            <span className="fld-label">رابط الموقع على الخريطة</span>
                            <input
                                type="url"
                                dir="ltr"
                                value={f.mapUrl}
                                onChange={set('mapUrl')}
                                maxLength={500}
                                placeholder="https://maps.app.goo.gl/..."
                            />
                        </label>
                    </div>
                </section>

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

                <div className="checkout">
                    <div className="total">
                        <small>المجموع</small>
                        <b>{details ? money(total) : '—'}</b>
                    </div>
                    <Button type="submit" variant="default">
                        إرسال الطلب
                    </Button>
                    {error && !confirming && <p className="form-error">{error}</p>}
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
                                <dt>المناسبة</dt>
                                <dd>{f.eventType}</dd>
                            </div>
                            <div>
                                <dt>الأسماء</dt>
                                <dd>{f.ownerNames}</dd>
                            </div>
                            <div>
                                <dt>التاريخ</dt>
                                <dd dir="ltr">
                                    {f.eventDate}
                                    {f.timeFrom ? ` · ${f.timeFrom}` : ''}
                                </dd>
                            </div>
                            {f.hallName && (
                                <div>
                                    <dt>المكان</dt>
                                    <dd>{f.hallName}</dd>
                                </div>
                            )}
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
