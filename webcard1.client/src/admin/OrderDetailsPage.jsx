import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatPrice, waNumber } from '../api';
import { formatMoney } from '../currency';
import { Flag } from '../components/CountryPicker';
import OrderEditForm from './OrderEditForm';
import { FIELD_META } from '../fieldMeta';
import { StatusBadge, formatDate, formatDateTime, whatsAppLink } from './orderUtils';

// خانات فورم الطلب العام اللي مش موجودة بخانات التصاميم
const EXTRA_LABELS = { OwnerNames: 'أسماء أصحاب المناسبة' };

// ===== الدعوة الجاهزة: رفع zip للطلب، استبداله أي وقت، أو حذفه (الرابط بيضل نفسه) =====
function CustomInvitationBox({ o, onChange }) {
    const [file, setFile] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [inputKey, setInputKey] = useState(0);

    async function upload() {
        if (!file) return;
        setBusy(true); setError('');
        try {
            onChange(await api.admin.uploadCustom(o.orderId, file));
            setFile(null);
            setInputKey((k) => k + 1);
        } catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    async function remove() {
        if (!window.confirm('حذف الدعوة الجاهزة؟ الرابط بيرجع يعرض التصميم العادي.')) return;
        setBusy(true); setError('');
        try { onChange(await api.admin.deleteCustom(o.orderId)); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    return (
        <section className="box">
            <h3>📦 الدعوة الجاهزة</h3>
            {o.orderHasCustom ? (
                <p className="custom-state has">
                    ✓ مرفوعة{o.orderCustomUploadedAt ? ` · ${formatDateTime(o.orderCustomUploadedAt)}` : ''}
                    {' · '}
                    <a href={`/api/admin/orders/${o.orderId}/preview`} target="_blank" rel="noopener noreferrer">👁️ معاينة</a>
                </p>
            ) : (
                <p className="custom-state hint">لسا ما رفعت. ارفع zip فيه index.html بأوله (نفس طريقة ملفات التصاميم).</p>
            )}
            <div className="custom-up">
                <input key={inputKey} type="file" accept=".zip" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                <button type="button" className="btn-outline" disabled={!file || busy} onClick={upload}>
                    {busy ? 'جاري الرفع…' : o.orderHasCustom ? '🔄 استبدال' : '⬆️ رفع'}
                </button>
                {o.orderHasCustom && (
                    <button type="button" className="btn-danger" disabled={busy} onClick={remove}>حذف</button>
                )}
            </div>
            <p className="hint">الرابط <span dir="ltr">/i/{o.orderSlug}</span> بيضل نفسه، وتأكيد الحضور والتهاني بيضلّوا شغّالين.</p>
            {error && <p className="form-error">{error}</p>}
        </section>
    );
}

export default function OrderDetailsPage() {
    const { id } = useParams();
    const [o, setO] = useState(null);
    const [status, setStatus] = useState('loading');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [rejectOpen, setRejectOpen] = useState(false);
    const [note, setNote] = useState('');
    const [editing, setEditing] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteCode, setDeleteCode] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        api.admin.order(id)
            .then((d) => { setO(d); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, [id]);

    async function approve() {
        if (!window.confirm(`تأكيد الدفع وتفعيل دعوة ${o.orderCustomerName}؟`)) return;
        setBusy(true); setError('');
        try { setO(await api.admin.approve(o.orderId)); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    async function suspend() {
        if (!window.confirm(`إيقاف دعوة ${o.orderCustomerName}؟\n\nالرابط بيوقف عند الضيوف، والبيانات بتضل محفوظة وبتقدر ترجع تفعّلها.`)) return;
        setBusy(true); setError('');
        try { setO(await api.admin.suspend(o.orderId)); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    async function resume() {
        setBusy(true); setError('');
        try { setO(await api.admin.resume(o.orderId)); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    async function removeOrder() {
        setBusy(true); setError('');
        try {
            await api.admin.deleteOrder(o.orderId, deleteCode.trim());
            navigate('/admin', { replace: true });
        } catch (e) {
            setError(e.message);
            setBusy(false);
        }
    }

    async function reject() {
        setBusy(true); setError('');
        try { setO(await api.admin.reject(o.orderId, note)); setRejectOpen(false); setNote(''); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
    }

    if (status === 'loading') return <p className="empty">جاري التحميل…</p>;
    if (status === 'error' || !o) return <p className="empty">الطلب مش موجود. <Link to="/admin">رجوع</Link></p>;

    const canDecide = o.orderStatus === 'PaymentSubmitted' || o.orderStatus === 'PendingPayment';
    const origin = window.location.origin;
    const isTransfer = o.orderPaymentMethod === 'Transfer';
    const isJod = o.orderCurrencyCode === 'JOD';
    const amount = formatMoney(o.orderAmountInCurrency, { currencySymbolAr: o.orderCurrencySymbol });

    return (
        <div className="od">
            <Link to="/admin" className="back">→ كل الطلبات</Link>

            <div className="od-head">
                <div>
                    <h1 className="admin-title">{o.orderCustomerName}</h1>
                    <p className="muted" dir="ltr" style={{ textAlign: 'right' }}>{o.orderNumber}</p>
                </div>
                <div className="od-head-side">
                    <StatusBadge status={o.orderStatus} />
                    <b className="od-price">{amount}</b>
                    {!isJod && <small className="muted">≈ {formatPrice(o.orderTotalPrice)}</small>}
                </div>
            </div>

            {error && <p className="form-error">{error}</p>}

            {/* ===== تعديل البيانات ===== */}
            {editing ? (
                <OrderEditForm
                    order={o}
                    onCancel={() => setEditing(false)}
                    onSaved={(updated) => { setO(updated); setEditing(false); }}
                />
            ) : (
                <div className="od-edit-bar">
                    <button type="button" className="btn-outline" onClick={() => setEditing(true)}>✏️ تعديل البيانات</button>
                    {o.orderUpdatedAt && <small className="hint">آخر تعديل: {formatDateTime(o.orderUpdatedAt)}</small>}
                </div>
            )}

            {/* ===== ملاحظات الزبون (من فورم الطلب) ===== */}
            {o.orderCustomerNotes && (
                <section className="box">
                    <h3>📝 ملاحظات الزبون</h3>
                    <p className="cust-notes">{o.orderCustomerNotes}</p>
                </section>
            )}

            <CustomInvitationBox o={o} onChange={setO} />

            {/* ===== الإجراءات ===== */}
            {canDecide && (
                <section className="box od-actions">
                    <button className="btn-approve" type="button" disabled={busy} onClick={approve}>✅ تأكيد الدفع وتفعيل الدعوة</button>
                    <button className="btn-reject" type="button" disabled={busy} onClick={() => setRejectOpen(!rejectOpen)}>❌ رفض</button>
                    {rejectOpen && (
                        <div className="reject-box">
                            <textarea rows={2} maxLength={300} placeholder="سبب الرفض (بيظهر للزبون)، مثلاً: التحويل ما وصل لحد هلأ"
                                value={note} onChange={(e) => setNote(e.target.value)} />
                            <button className="btn-reject" type="button" disabled={busy} onClick={reject}>تأكيد الرفض</button>
                        </div>
                    )}
                </section>
            )}

            {o.orderStatus === 'Active' && (
                <section className="box od-actions">
                    <a className="btn-wa" href={whatsAppLink(o)} target="_blank" rel="noopener noreferrer">💬 إرسال الرابط للزبون على واتساب</a>
                    <a className="btn-outline" href={`${origin}/i/${o.orderSlug}`} target="_blank" rel="noopener noreferrer">افتح الدعوة</a>
                    {o.orderActivatedAt && <small className="hint">تفعّلت {formatDateTime(o.orderActivatedAt)}</small>}
                    <button className="btn-outline" type="button" disabled={busy} onClick={suspend}>⏸️ إيقاف الدعوة</button>
                </section>
            )}

            {o.orderStatus === 'Suspended' && (
                <section className="box od-actions">
                    <div className="alert">⏸️ الدعوة موقوفة: الرابط مش شغال عند الضيوف، وكل البيانات محفوظة.</div>
                    <button className="btn-approve" type="button" disabled={busy} onClick={resume}>▶️ إعادة تفعيل الدعوة</button>
                </section>
            )}

            {o.orderStatus === 'Rejected' && o.orderAdminNote && (
                <div className="alert">سبب الرفض: {o.orderAdminNote}</div>
            )}

            <div className="od-grid">
                {/* ===== الوصل ===== */}
                <section className="box">
                    <h3>{isTransfer ? 'إيصال الحوالة' : 'وصل الدفع'}</h3>
                    {o.orderHasProof ? (
                        <a href={`/api/admin/orders/${o.orderId}/proof`} target="_blank" rel="noopener noreferrer">
                            <img className="proof-img" src={`/api/admin/orders/${o.orderId}/proof`} alt="وصل الدفع" />
                        </a>
                    ) : <p className="hint">{o.orderStatus === 'PaymentSubmitted' ? 'طلب من الفورم: تأكد من إشعار البنك' : 'الزبون لسا ما رفع وصل'}</p>}
                    {o.orderPaymentSubmittedAt && <small className="hint">انرفع {formatDateTime(o.orderPaymentSubmittedAt)}</small>}

                    <dl className="kv od-pay">
                        <dt>طريقة الدفع</dt>
                        <dd>{isTransfer ? <span className="method-tag">🌍 حوالة مالية</span> : 'CliQ'}</dd>
                        <dt>الدولة</dt>
                        <dd className="od-country"><Flag code={o.orderCountryCode} size={18} /> {o.orderCountryNameAr || o.orderCountryCode}</dd>
                        <dt>المبلغ</dt><dd><b>{amount}</b></dd>
                        {!isJod && (<>
                            <dt>بالدينار</dt><dd>{formatPrice(o.orderTotalPrice)}</dd>
                            <dt>سعر الصرف</dt><dd dir="ltr">1 JOD = {Number(o.orderRateUsed)} {o.orderCurrencyCode}</dd>
                        </>)}
                        {o.orderTransferSenderName && (<><dt>اسم المرسل</dt><dd>{o.orderTransferSenderName}</dd></>)}
                        {o.orderTransferMtcn && (<>
                            <dt>رقم الحوالة MTCN</dt>
                            <dd dir="ltr">
                                <b>{o.orderTransferMtcn}</b>{' '}
                                <button type="button" className="link" onClick={() => navigator.clipboard?.writeText(o.orderTransferMtcn)}>نسخ</button>
                            </dd>
                        </>)}
                    </dl>
                </section>

                {/* ===== الزبون ===== */}
                <section className="box">
                    <h3>الزبون</h3>
                    <dl className="kv">
                        <dt>الاسم</dt><dd>{o.orderCustomerName}</dd>
                        <dt>الواتساب</dt>
                        <dd dir="ltr"><a href={`https://wa.me/${waNumber(o.orderCustomerPhone)}`} target="_blank" rel="noopener noreferrer">{o.orderCustomerPhone}</a></dd>
                        {o.orderCustomerEmail && (<><dt>الإيميل</dt><dd dir="ltr">{o.orderCustomerEmail}</dd></>)}
                        <dt>انعمل الطلب</dt><dd>{formatDateTime(o.orderCreatedAt)}</dd>
                    </dl>

                    <h3 style={{ marginTop: 20 }}>الدعوة</h3>
                    <dl className="kv">
                        <dt>التصميم</dt><dd>{o.orderTemplateName}</dd>
                        <dt>الرابط</dt><dd dir="ltr">/i/{o.orderSlug}</dd>
                        <dt>التاريخ</dt><dd>{formatDate(o.orderEventDate)}</dd>
                        {o.orderPackageName && (<><dt>الباقة</dt><dd>⭐ {o.orderPackageName}</dd></>)}
                        <dt>الميزات</dt><dd>{o.orderFeatureNames.length ? o.orderFeatureNames.join('، ') : 'الأساسي بس'}</dd>
                        {o.orderRsvpWhatsApp && (<><dt>واتساب الحضور</dt><dd dir="ltr">{o.orderRsvpWhatsApp}</dd></>)}
                    </dl>
                    <a className="btn-outline" href={`/api/admin/orders/${o.orderId}/preview`} target="_blank" rel="noopener noreferrer">👁️ معاينة الدعوة</a>
                </section>
            </div>

            {/* ===== البيانات ===== */}
            <section className="box">
                <h3>بيانات الدعوة</h3>
                <dl className="kv">
                    {Object.entries(o.orderValues).map(([k, v]) => (
                        <div className="kv-row" key={k}>
                            <dt>{FIELD_META[k]?.label ?? EXTRA_LABELS[k] ?? k}</dt>
                            <dd style={{ whiteSpace: 'pre-line' }}>{v}</dd>
                        </div>
                    ))}
                </dl>
            </section>
            {/* ===== حذف نهائي ===== */}
            <section className="box od-danger">
                {!deleteOpen ? (
                    <button type="button" className="link-btn danger" onClick={() => { setDeleteOpen(true); setDeleteCode(''); }}>
                        🗑️ حذف الطلب نهائياً
                    </button>
                ) : (
                    <>
                        <h3>حذف الطلب نهائياً</h3>
                        <p className="hint">
                            بينحذف الطلب مع تأكيدات الحضور والتهاني والصور والإيصال، وما بيرجع.
                            للتأكيد اكتب رقم الطلب: <b dir="ltr">{o.orderNumber}</b>
                        </p>
                        <input dir="ltr" value={deleteCode} placeholder={o.orderNumber}
                            onChange={(e) => setDeleteCode(e.target.value)} />
                        <div className="od-danger-btns">
                            <button type="button" className="btn-outline" disabled={busy} onClick={() => setDeleteOpen(false)}>إلغاء</button>
                            <button type="button" className="btn-danger" disabled={busy || deleteCode.trim().toUpperCase() !== o.orderNumber.toUpperCase()}
                                onClick={removeOrder}>
                                {busy ? 'جاري الحذف…' : 'احذف نهائياً'}
                            </button>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}