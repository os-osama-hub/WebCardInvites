import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, formatPrice, waNumber } from '../api';
import { formatDate, timeAgo } from './orderUtils';

// طلبات الفورم: المعلومات اللي بعتوها الزباين من /request
export default function FormRequestsPage({ onCountChange }) {
    const [list, setList] = useState([]);
    const [status, setStatus] = useState('loading');
    const [showDone, setShowDone] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        api.admin.formRequests()
            .then((d) => { setList(d); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, []);

    useEffect(() => {
        onCountChange?.(list.filter((r) => !r.formRequestIsHandled).length);
    }, [list, onCountChange]);

    async function toggle(r) {
        const updated = await api.admin.toggleFormRequest(r.formRequestId).catch(() => null);
        if (updated) setList((l) => l.map((x) => (x.formRequestId === r.formRequestId ? updated : x)));
    }

    async function remove(r) {
        if (!window.confirm(`حذف طلب ${r.formRequestCustomerName}؟`)) return;
        await api.admin.deleteFormRequest(r.formRequestId).catch(() => null);
        setList((l) => l.filter((x) => x.formRequestId !== r.formRequestId));
    }

    // "اعمل دعوة" ← صفحة دعوة جديدة معبّاية من الطلب
    function makeInvitation(r) {
        navigate('/admin/invitations/new', {
            state: {
                templateId: r.formRequestTemplateId ? String(r.formRequestTemplateId) : '',
                customerName: r.formRequestCustomerName,
                customerPhone: r.formRequestCustomerPhone,
                eventDate: r.formRequestEventDate.slice(0, 10),
                rsvp: r.formRequestRsvp,
                wishes: r.formRequestWishes,
            },
        });
    }

    const shown = list.filter((r) => showDone || !r.formRequestIsHandled);
    const doneCount = list.length - list.filter((r) => !r.formRequestIsHandled).length;
    const form = `${window.location.origin}/request`;

    return (
        <div>
            <h1 className="admin-title">طلبات الفورم</h1>
            <p className="hint">رابط الفورم اللي بتبعته للزبون: <a href={form} target="_blank" rel="noopener noreferrer" dir="ltr">{form}</a></p>

            <label className="opt fr-filter">
                <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} />
                <span>اعرض اللي خلصتهم ({doneCount.toLocaleString('ar-JO-u-nu-latn')})</span>
            </label>

            {status === 'loading' && <p className="empty">جاري التحميل…</p>}
            {status === 'error' && <p className="empty">صار خطأ بالتحميل</p>}
            {status === 'ok' && shown.length === 0 && <p className="empty">ما في طلبات جديدة 🙌</p>}

            {shown.map((r) => (
                <section key={r.formRequestId} className={`box fr-card${r.formRequestIsHandled ? ' done' : ''}`}>
                    <div className="fr-head">
                        <div>
                            <h3>{r.formRequestCustomerName}</h3>
                            <small className="hint">{timeAgo(r.formRequestCreatedAt)}</small>
                        </div>
                        <b className="od-price">{formatPrice(r.formRequestTotalPrice)}</b>
                    </div>
                    <dl className="kv">
                        <dt>الواتساب</dt>
                        <dd dir="ltr"><a href={`https://wa.me/${waNumber(r.formRequestCustomerPhone)}`} target="_blank" rel="noopener noreferrer">{r.formRequestCustomerPhone}</a></dd>
                        <dt>التصميم</dt><dd>{r.formRequestTemplateName}</dd>
                        <dt>المناسبة</dt><dd>{r.formRequestEventType}</dd>
                        <dt>الأسماء</dt><dd>{r.formRequestOwnerNames}</dd>
                        <dt>التاريخ</dt><dd>{formatDate(r.formRequestEventDate)}{r.formRequestTimeFrom ? ` · ${r.formRequestTimeFrom}` : ''}</dd>
                        {r.formRequestHallName && (<><dt>المكان</dt><dd>{r.formRequestHallName}</dd></>)}
                        {r.formRequestMapUrl && (<><dt>الخريطة</dt><dd><a href={r.formRequestMapUrl} target="_blank" rel="noopener noreferrer">افتح الموقع 📍</a></dd></>)}
                        <dt>الإضافات</dt>
                        <dd>{[r.formRequestRsvp && 'تأكيد الحضور', r.formRequestWishes && 'التهاني'].filter(Boolean).join('، ') || 'بدون'}</dd>
                        <dt>الدفع</dt><dd>{r.formRequestPaymentMethod === 'Transfer' ? '🌍 حوالة' : 'CliQ'}</dd>
                    </dl>
                    {r.formRequestNotes && <p className="cust-notes">{r.formRequestNotes}</p>}
                    <div className="fr-btns">
                        <button type="button" className="btn-approve" onClick={() => makeInvitation(r)}>➕ اعمل دعوة</button>
                        <button type="button" className="btn-outline" onClick={() => toggle(r)}>
                            {r.formRequestIsHandled ? '↩️ رجّعه' : '✓ خلصته'}
                        </button>
                        <button type="button" className="link-btn danger" onClick={() => remove(r)}>حذف</button>
                    </div>
                </section>
            ))}
        </div>
    );
}
