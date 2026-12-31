import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, formatPrice, waNumber } from '../api';
import { formatDate, timeAgo } from './orderUtils';
import { FIELD_GROUPS, FIELD_META } from '../fieldMeta';

// ترتيب الخانات زي الفورم
const ORDER = FIELD_GROUPS.flatMap((g) => g.fields);

function readValues(r) {
    try {
        const v = JSON.parse(r.formRequestValuesJson || '{}');
        return Object.entries(v).sort(([a], [b]) => {
            const ia = ORDER.indexOf(a), ib = ORDER.indexOf(b);
            return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
        });
    } catch {
        return [];
    }
}
import { Button } from '../components/ui/button';
import { Check, Plus, Undo2 } from 'lucide-react';

function FieldRow({ label, value }) {
    const isUrl = /^https:\/\//i.test(value);
    return (
        <>
            <dt>{label}</dt>
            <dd className="fr-val">{isUrl ? <a href={value} target="_blank" rel="noopener noreferrer">افتح الرابط</a> : value}</dd>
        </>
    );
}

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
                        <dt>التاريخ</dt><dd>{formatDate(r.formRequestEventDate)}</dd>
                        {readValues(r).map(([k, v]) => (
                            <FieldRow key={k} label={FIELD_META[k]?.label ?? k} value={v} />
                        ))}
                        <dt>الإضافات</dt>
                        <dd>{[r.formRequestRsvp && 'تأكيد الحضور', r.formRequestWishes && 'التهاني'].filter(Boolean).join('، ') || 'بدون'}</dd>
                        <dt>الدفع</dt><dd>{r.formRequestPaymentMethod === 'Transfer' ? '🌍 حوالة' : 'CliQ'}</dd>
                    </dl>
                    {r.formRequestNotes && <p className="cust-notes">{r.formRequestNotes}</p>}
                    <div className="fr-btns">
                        <Button type="button" variant="success" onClick={() => makeInvitation(r)}><Plus aria-hidden="true" /> اعمل دعوة</Button>
                        <Button type="button" variant="outline" onClick={() => toggle(r)}>
                            {r.formRequestIsHandled ? <><Undo2 aria-hidden="true" /> رجّعه</> : <><Check aria-hidden="true" /> خلصته</>}
                        </Button>
                        <Button type="button" className="text-[#b3412b]" variant="link" onClick={() => remove(r)}>حذف</Button>
                    </div>
                </section>
            ))}
        </div>
    );
}
