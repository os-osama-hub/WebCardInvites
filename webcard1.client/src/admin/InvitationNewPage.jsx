import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import InvitationFields, { checkFields, toBody } from './InvitationFields';
import { Check } from 'lucide-react';
import { Button } from '../components/ui/button';

// دعوة جديدة: البيانات + ملف الدعوة الجاهز (zip)
// ممكن تيجي معبّاية من "طلبات الفورم" (location.state)
export default function InvitationNewPage() {
    const { state } = useLocation();
    const navigate = useNavigate();
    const [v, setV] = useState({
        templateId: state?.templateId ?? '',
        customerName: state?.customerName ?? '',
        customerPhone: state?.customerPhone ?? '',
        slug: '',
        eventDate: state?.eventDate ?? '',
        rsvp: state?.rsvp ?? false,
        wishes: state?.wishes ?? false,
    });
    const [zip, setZip] = useState(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function save(e) {
        e.preventDefault();
        const msg = checkFields(v) || (!zip ? 'اختار ملف الدعوة (zip).' : '');
        setError(msg);
        if (msg) return;

        setBusy(true);
        try {
            const b = toBody(v);
            const created = await api.admin.createInvitation({
                InvitationTemplateId: b.invitationTemplateId,
                InvitationCustomerName: b.invitationCustomerName,
                InvitationCustomerPhone: b.invitationCustomerPhone,
                InvitationSlug: b.invitationSlug,
                InvitationEventDate: b.invitationEventDate,
                InvitationRsvp: b.invitationRsvp,
                InvitationWishes: b.invitationWishes,
                InvitationZip: zip,
            });
            navigate(`/admin/invitations/${created.invitationId}`, { replace: true });
        } catch (err) {
            setError(err.message);
            setBusy(false);
        }
    }

    return (
        <form className="od" onSubmit={save} noValidate>
            <Link to="/admin" className="back">→ كل الدعوات</Link>
            <h1 className="admin-title">دعوة جديدة</h1>

            <section className="box">
                <h3>البيانات</h3>
                <InvitationFields value={v} onChange={setV} />
            </section>

            <section className="box">
                <h3>📦 ملف الدعوة</h3>
                <input type="file" accept=".zip" onChange={(e) => setZip(e.target.files?.[0] ?? null)} />
                <p className="hint">zip فيه index.html بأوله (حدد الملفات نفسها وسوّيلهم zip، مش المجلد).</p>
            </section>

            {error && <p className="form-error">{error}</p>}
            <Button type="submit" variant="success" size="lg" block loading={busy}>
                {busy ? 'جاري الرفع…' : <><Check aria-hidden="true" /> احفظ وشغّل الدعوة</>}
            </Button>
        </form>
    );
}
