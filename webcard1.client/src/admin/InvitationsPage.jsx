import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatPrice } from '../api';
import { StatusBadge, formatDate } from './orderUtils';
import { Button } from '../components/ui/button';
import { Plus } from 'lucide-react';

// دعوات الزباين: كل دعوة إلها ملف جاهز ورابط على الموقع
export default function InvitationsPage() {
    const [list, setList] = useState([]);
    const [status, setStatus] = useState('loading');
    const [q, setQ] = useState('');

    useEffect(() => {
        api.admin.invitations()
            .then((d) => { setList(d); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, []);

    const shown = useMemo(() => {
        const s = q.trim().toLowerCase();
        if (!s) return list;
        return list.filter((i) =>
            [i.invitationCustomerName, i.invitationSlug, i.invitationOrderNumber, i.invitationCustomerPhone]
                .some((x) => (x ?? '').toLowerCase().includes(s)));
    }, [list, q]);

    return (
        <div>
            <div className="inv-top">
                <h1 className="admin-title">دعوات الزباين</h1>
                <Button asChild variant="success"><Link to="/admin/invitations/new"><Plus aria-hidden="true" /> دعوة جديدة</Link></Button>
            </div>

            <input className="inv-search" placeholder="🔍 دوّر بالاسم أو الرابط أو الرقم" value={q} onChange={(e) => setQ(e.target.value)} />

            {status === 'loading' && <p className="empty">جاري التحميل…</p>}
            {status === 'error' && <p className="empty">صار خطأ بالتحميل</p>}
            {status === 'ok' && shown.length === 0 && <p className="empty">ما في دعوات لهلأ</p>}

            <div className="order-list">
                {shown.map((i) => (
                    <Link key={i.invitationId} to={`/admin/invitations/${i.invitationId}`} className="order-row">
                        <div className="or-main">
                            <b>{i.invitationCustomerName}</b>
                            <small dir="ltr">/i/{i.invitationSlug}</small>
                            <small>{i.invitationTemplateName} · {formatDate(i.invitationEventDate)}</small>
                        </div>
                        <div className="or-side">
                            <StatusBadge status={i.invitationStatus} />
                            <b>{formatPrice(i.invitationTotalPrice)}</b>
                            <small>
                                {i.invitationRsvp ? '✓ حضور ' : ''}
                                {i.invitationWishes ? '✓ تهاني' : ''}
                            </small>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}
