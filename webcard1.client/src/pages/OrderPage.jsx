import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, toArabicNumber, waNumber } from '../api';
import { formatMoney } from '../currency';
import { Flag } from '../components/CountryPicker';
import GuestsPanel from './GuestsPanel';

function CopyButton({ text }) {
    const [done, setDone] = useState(false);

    function copy() {
        navigator.clipboard?.writeText(text).then(() => {
            setDone(true);
            setTimeout(() => setDone(false), 1500);
        });
    }

    return (
        <button type="button" className="copy-btn" onClick={copy}>
            {done ? '✓ تم النسخ' : 'نسخ'}
        </button>
    );
}

export default function OrderPage() {
    const { token } = useParams();
    const [order, setOrder] = useState(null);
    const [status, setStatus] = useState('loading');
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState('');
    const [sending, setSending] = useState(false);
    const [senderName, setSenderName] = useState('');
    const [mtcn, setMtcn] = useState('');
    const [error, setError] = useState('');

    const load = useCallback(
        () => api.order(token)
            .then((d) => { setOrder(d); setStatus('ok'); })
            .catch(() => setStatus('error')),
        [token]
    );

    useEffect(() => { load(); }, [load]);

    // بانتظار تأكيدك ← منفحص كل دقيقة، فلما تفعّلها بتظهر للزبون لحالها
    useEffect(() => {
        if (order?.orderStatus !== 'PaymentSubmitted') return;
        const timer = setInterval(load, 60000);
        return () => clearInterval(timer);
    }, [order?.orderStatus, load]);

    // معاينة صورة الوصل قبل الإرسال
    useEffect(() => {
        if (!file) { setPreview(''); return; }
        const url = URL.createObjectURL(file);
        setPreview(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    async function sendProof() {
        const isTransfer = order?.orderPaymentMethod === 'Transfer';
        if (isTransfer && senderName.trim().length < 3) { setError('اكتب اسم المرسل زي ما هو على الحوالة'); return; }
        if (isTransfer && mtcn.replace(/[^0-9a-zA-Z]/g, '').length < 6) { setError('اكتب رقم الحوالة (MTCN)'); return; }
        if (!file) { setError(isTransfer ? 'اختار صورة إيصال الحوالة' : 'اختار صورة الوصل'); return; }
        setError('');
        setSending(true);
        try {
            await api.uploadProof(token, file, isTransfer ? { senderName: senderName.trim(), mtcn: mtcn.trim() } : null);
            setFile(null);
            await load();
        } catch (e) {
            setError(e.message);
        } finally {
            setSending(false);
        }
    }

    if (status === 'loading') return <p className="empty">جاري التحميل…</p>;
    if (status === 'error' || !order) {
        return <p className="empty">الطلب مش موجود. تأكد من الرابط. <Link to="/">الرئيسية</Link></p>;
    }

    const o = order;
    const wa = waNumber(o.paymentBusinessWhatsApp);
    const waHelp = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(`مرحبا، بخصوص طلبي رقم ${o.orderNumber}`)}` : '';
    const pageUrl = window.location.href;
    const needsPayment = o.orderStatus === 'PendingPayment' || o.orderStatus === 'Rejected';
    const isTransfer = o.orderPaymentMethod === 'Transfer';
    const amount = formatMoney(o.orderAmountInCurrency, { currencySymbolAr: o.orderCurrencySymbol });

    return (
        <div className="order">
            <div className="order-head">
                {o.orderCoverUrl && <img src={o.orderCoverUrl} alt="" />}
                <div>
                    <span className="tag">طلب رقم <b dir="ltr">{o.orderNumber}</b></span>
                    <h1>{o.orderTemplateName}</h1>
                    <p className="muted">{o.orderCustomerName} · {amount}</p>
                </div>
            </div>

            {needsPayment && (
                <>
                    {o.orderStatus === 'Rejected' && (
                        <div className="alert">
                            ما قدرنا نتأكد من الدفع{o.orderAdminNote ? `: ${o.orderAdminNote}` : ''}.
                            ارفع الوصل مرة ثانية أو تواصل معنا.
                        </div>
                    )}

                    {isTransfer ? (
                        <section className="box">
                            <h3>1. ابعت حوالة مالية</h3>
                            <p className="hint">
                                <Flag code={o.orderCountryCode} size={18} /> من {o.orderCountryNameAr || 'بلدك'}، عن طريق
                                ويسترن يونيون (Western Union) أو أي شركة تحويل، على هالبيانات:
                            </p>
                            {o.paymentTransferReceiverName ? (
                                <div className="pay-rows">
                                    <div className="pay-row">
                                        <span>المبلغ</span>
                                        <b>{amount}</b>
                                    </div>
                                    <div className="pay-row">
                                        <span>اسم المستلم</span>
                                        <b dir="ltr">{o.paymentTransferReceiverName}</b>
                                        <CopyButton text={o.paymentTransferReceiverName} />
                                    </div>
                                    <div className="pay-row">
                                        <span>الدولة</span>
                                        <b>الأردن (Jordan)</b>
                                    </div>
                                    {o.paymentTransferReceiverCity && (
                                        <div className="pay-row">
                                            <span>المدينة</span>
                                            <b dir="ltr">{o.paymentTransferReceiverCity}</b>
                                        </div>
                                    )}
                                    {o.paymentTransferReceiverPhone && (
                                        <div className="pay-row">
                                            <span>رقم المستلم</span>
                                            <b dir="ltr">{o.paymentTransferReceiverPhone}</b>
                                            <CopyButton text={o.paymentTransferReceiverPhone} />
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="hint">تواصل معنا على الواتساب لمعلومات الحوالة.</p>
                            )}
                            <p className="pay-note">💡 اكتب اسم المستلم بالزبط زي ما هو مكتوب هون، وحوّل المبلغ المكتوب.</p>
                        </section>
                    ) : (
                    <section className="box">
                        <h3>1. حوّل المبلغ على CliQ</h3>
                        {o.paymentCliqAlias ? (
                            <div className="pay-rows">
                                <div className="pay-row">
                                    <span>المبلغ</span>
                                    <b>{amount}</b>
                                </div>
                                <div className="pay-row">
                                    <span>اسم CliQ</span>
                                    <b dir="ltr">{o.paymentCliqAlias}</b>
                                    <CopyButton text={o.paymentCliqAlias} />
                                </div>
                                {o.paymentCliqReceiverName && (
                                    <div className="pay-row">
                                        <span>اسم المستلم</span>
                                        <b>{o.paymentCliqReceiverName}</b>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="hint">تواصل معنا على الواتساب لمعلومات الدفع.</p>
                        )}
                    </section>
                    )}

                    <section className="box">
                        <h3>{isTransfer ? '2. ابعتلنا بيانات الحوالة' : '2. ارفع صورة الوصل'}</h3>
                        {isTransfer && (
                            <div className="fields transfer-fields">
                                <label className="fld">
                                    <span className="fld-label">اسم المرسل (زي ما هو على الحوالة) <em className="req">*</em></span>
                                    <input maxLength={100} value={senderName} onChange={(e) => setSenderName(e.target.value)} />
                                </label>
                                <label className="fld">
                                    <span className="fld-label">رقم الحوالة (MTCN) <em className="req">*</em></span>
                                    <input dir="ltr" inputMode="numeric" maxLength={20} placeholder="1234567890"
                                        value={mtcn} onChange={(e) => setMtcn(e.target.value)} />
                                </label>
                            </div>
                        )}
                        <label className="proof-drop">
                            <input type="file" accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                            {preview
                                ? <img src={preview} alt="الوصل" />
                                : isTransfer
                                    ? <span>📎 اضغط واختار صورة إيصال الحوالة<small>صورة واضحة للإيصال اللي أخذته من شركة التحويل</small></span>
                                    : <span>📎 اضغط واختار صورة الوصل<small>سكرين شوت من تطبيق البنك</small></span>}
                        </label>
                        <button className="btn-primary" type="button" disabled={sending || !file} onClick={sendProof}>
                            {sending ? 'جاري الرفع…' : isTransfer ? 'إرسال بيانات الحوالة' : 'إرسال الوصل'}
                        </button>
                        {error && <p className="form-error">{error}</p>}
                    </section>
                </>
            )}

            {o.orderStatus === 'PaymentSubmitted' && (
                <section className="box status-card">
                    <div className="okc">✓</div>
                    <h2>تم استلام طلبك</h2>
                    <p>
                        رح نتأكد من الدفع، وبيوصلك رابط دعوتك على الواتساب خلال
                        <b> {toArabicNumber(o.paymentDeliveryHours)} ساعة </b>
                        كحد أقصى.
                    </p>
                    <p className="hint">وكمان رح يظهر الرابط هون بهالصفحة أول ما يجهز.</p>
                </section>
            )}

            {o.orderStatus === 'Active' && (
                <section className="box status-card">
                    <div className="okc">🎉</div>
                    <h2>دعوتك جاهزة!</h2>
                    <div className="copy-row" dir="ltr">
                        <span>{o.orderInvitationUrl}</span>
                        <CopyButton text={o.orderInvitationUrl} />
                    </div>
                    <a className="btn-primary" href={o.orderInvitationUrl} target="_blank" rel="noopener noreferrer">
                        افتح الدعوة
                    </a>
                    <a className="btn-outline" target="_blank" rel="noopener noreferrer"
                        href={`https://wa.me/?text=${encodeURIComponent(o.orderInvitationUrl)}`}>
                        شاركها على الواتساب
                    </a>
                </section>
            )}
            {o.orderStatus === 'Active' && <GuestsPanel token={token} />}

            {o.orderStatus === 'Suspended' && (
                <section className="box status-card">
                    <h2>دعوتك موقوفة حالياً</h2>
                    <p>إذا عندك أي سؤال، تواصل معنا على الواتساب.</p>
                </section>
            )}

            {o.orderStatus === 'Expired' && (
                <section className="box status-card">
                    <h2>هالطلب منتهي</h2>
                </section>
            )}

            <section className="box save-link">
                <p>📌 احفظ رابط هالصفحة عشان ترجع تتابع طلبك</p>
                <div className="copy-row" dir="ltr">
                    <span>{pageUrl}</span>
                    <CopyButton text={pageUrl} />
                </div>
                {waHelp && (
                    <a className="wa-help" href={waHelp} target="_blank" rel="noopener noreferrer">
                        💬 عندك سؤال؟ تواصل معنا على الواتساب
                    </a>
                )}
            </section>
        </div>
    );
}