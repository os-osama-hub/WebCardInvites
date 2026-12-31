import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, formatPrice } from '../api';
import { copyText } from '../copyText';
import InvitationFields, { checkFields, toBody } from './InvitationFields';
import { StatusBadge, formatDateTime, whatsAppLink } from './orderUtils';
import { Button } from '../components/ui/button';
import { Eye, Pause, Pencil, Play, RefreshCw, Trash2, Upload } from 'lucide-react';
import { WhatsAppIcon } from '../components/ui/brand-icons';

function CopyRow({ label, url }) {
    const [done, setDone] = useState(false);
    return (
        <div className="inv-link">
            <span className="inv-link-label">{label}</span>
            <a href={url} target="_blank" rel="noopener noreferrer" dir="ltr">{url.replace(/^https?:\/\//, '')}</a>
            <Button type="button" variant="outline" size="xs" onClick={() => copyText(url).then((ok) => {
                if (!ok) return;
                setDone(true);
                setTimeout(() => setDone(false), 1500);
            })}>
                {done ? '✓' : 'نسخ'}
            </Button>
        </div>
    );
}

const fromDto = (d) => ({
    templateId: String(d.invitationTemplateId),
    customerName: d.invitationCustomerName,
    customerPhone: d.invitationCustomerPhone,
    slug: d.invitationSlug,
    eventDate: d.invitationEventDate.slice(0, 10),
    rsvp: d.invitationRsvp,
    wishes: d.invitationWishes,
});

export default function InvitationDetailsPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [inv, setInv] = useState(null);
    const [status, setStatus] = useState('loading');
    const [editing, setEditing] = useState(false);
    const [v, setV] = useState(null);
    const [zip, setZip] = useState(null);
    const [zipKey, setZipKey] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleteCode, setDeleteCode] = useState('');

    useEffect(() => {
        api.admin.invitation(id)
            .then((d) => { setInv(d); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, [id]);

    async function run(fn) {
        setBusy(true); setError('');
        try { setInv(await fn()); return true; }
        catch (e) { setError(e.message); return false; }
        finally { setBusy(false); }
    }

    async function saveEdit() {
        const msg = checkFields(v);
        if (msg) { setError(msg); return; }
        if (await run(() => api.admin.updateInvitation(inv.invitationId, toBody(v)))) setEditing(false);
    }

    async function replaceFile() {
        if (!zip) return;
        if (await run(() => api.admin.replaceInvitationFile(inv.invitationId, zip))) {
            setZip(null);
            setZipKey((k) => k + 1);
        }
    }

    async function suspend() {
        if (!window.confirm('إيقاف الدعوة؟ الرابط بيوقف عند الضيوف، والبيانات بتضل.')) return;
        run(() => api.admin.suspendInvitation(inv.invitationId));
    }

    async function remove() {
        setBusy(true); setError('');
        try {
            await api.admin.deleteInvitation(inv.invitationId, deleteCode.trim());
            navigate('/admin', { replace: true });
        } catch (e) {
            setError(e.message);
            setBusy(false);
        }
    }

    if (status === 'loading') return <p className="empty">جاري التحميل…</p>;
    if (status === 'error' || !inv) return <p className="empty">الدعوة مش موجودة. <Link to="/admin">رجوع</Link></p>;

    const origin = window.location.origin;
    const active = inv.invitationStatus === 'Active';
    const hasExtras = inv.invitationRsvp || inv.invitationWishes;

    return (
        <div className="od">
            <Link to="/admin" className="back">→ كل الدعوات</Link>

            <div className="od-head">
                <div>
                    <h1 className="admin-title">{inv.invitationCustomerName}</h1>
                    <p className="muted" dir="ltr" style={{ textAlign: 'right' }}>{inv.invitationOrderNumber}</p>
                </div>
                <div className="od-head-side">
                    <StatusBadge status={inv.invitationStatus} />
                    <b className="od-price">{formatPrice(inv.invitationTotalPrice)}</b>
                </div>
            </div>

            {error && <p className="form-error">{error}</p>}

            {/* ===== الروابط ===== */}
            <section className="box">
                <h3>🔗 الروابط</h3>
                <CopyRow label="الدعوة" url={`${origin}/i/${inv.invitationSlug}`} />
                {hasExtras && <CopyRow label="صفحة الزبون" url={`${origin}/order/${inv.invitationManageToken}`} />}
                {hasExtras && (
                    <p className="hint">
                        صفحة الزبون فيها {[inv.invitationRsvp && 'قائمة الحضور', inv.invitationWishes && 'التهاني'].filter(Boolean).join(' و')}
                        {' '}({inv.invitationRsvpCount.toLocaleString('ar-JO-u-nu-latn')} تأكيد · {inv.invitationWishesCount.toLocaleString('ar-JO-u-nu-latn')} تهنئة)
                    </p>
                )}
                <div className="od-actions inv-actions">
                    <Button asChild variant="whatsapp"><a href={whatsAppLink(inv)} target="_blank" rel="noopener noreferrer"><WhatsAppIcon aria-hidden="true" /> ابعت الروابط للزبون على واتساب</a></Button>
                    <Button asChild variant="outline"><a href={`/api/admin/invitations/${inv.invitationId}/preview`} target="_blank" rel="noopener noreferrer"><Eye aria-hidden="true" /> معاينة</a></Button>
                </div>
            </section>

            {/* ===== الملف ===== */}
            <section className="box">
                <h3>📦 ملف الدعوة</h3>
                {inv.invitationHasFile ? (
                    <p className="custom-state has">✓ مرفوع{inv.invitationFileUploadedAt ? ` · ${formatDateTime(inv.invitationFileUploadedAt)}` : ''}</p>
                ) : (
                    <p className="custom-state hint">ما في ملف جاهز (دعوة قديمة من المحرر). ارفع ملف إذا بدك تبدّلها.</p>
                )}
                <div className="custom-up">
                    <input key={zipKey} type="file" accept=".zip" onChange={(e) => setZip(e.target.files?.[0] ?? null)} />
                    <Button type="button" variant="outline" disabled={!zip || busy} onClick={replaceFile}>
                        {busy && zip ? 'جاري الرفع…' : inv.invitationHasFile ? <><RefreshCw aria-hidden="true" /> استبدال</> : <><Upload aria-hidden="true" /> رفع</>}
                    </Button>
                </div>
                <p className="hint">الرابط بيضل نفسه، والحضور والتهاني ما بينمسحوا.</p>
            </section>

            {/* ===== البيانات ===== */}
            <section className="box">
                <h3>📝 البيانات</h3>
                {editing ? (
                    <>
                        <InvitationFields value={v} onChange={setV} originalSlug={inv.invitationSlug} />
                        <div className="cm-btns inv-edit-btns">
                            <Button type="button" variant="outline" disabled={busy} onClick={() => { setEditing(false); setError(''); }}>إلغاء</Button>
                            <Button type="button" variant="success" disabled={busy} onClick={saveEdit}>{busy ? 'جاري الحفظ…' : 'احفظ'}</Button>
                        </div>
                    </>
                ) : (
                    <>
                        <dl className="kv">
                            <dt>الواتساب</dt><dd dir="ltr">{inv.invitationCustomerPhone}</dd>
                            <dt>التصميم</dt><dd>{inv.invitationTemplateName}</dd>
                            <dt>التاريخ</dt><dd dir="ltr" style={{ textAlign: 'right' }}>{inv.invitationEventDate.slice(0, 10)}</dd>
                            <dt>الإضافات</dt>
                            <dd>{[inv.invitationRsvp && 'تأكيد الحضور', inv.invitationWishes && 'التهاني'].filter(Boolean).join('، ') || 'بدون'}</dd>
                        </dl>
                        <Button type="button" variant="outline" onClick={() => { setV(fromDto(inv)); setEditing(true); }}><Pencil aria-hidden="true" /> تعديل</Button>
                    </>
                )}
            </section>

            {/* ===== الحالة ===== */}
            <section className="box od-actions">
                {active ? (
                    <Button variant="outline" type="button" disabled={busy} onClick={suspend}><Pause aria-hidden="true" /> إيقاف الدعوة</Button>
                ) : (
                    <Button variant="success" type="button" disabled={busy} onClick={() => run(() => api.admin.activateInvitation(inv.invitationId))}>
                        <Play aria-hidden="true" /> تشغيل الدعوة
                    </Button>
                )}
                {inv.invitationActivatedAt && <small className="hint">اشتغلت {formatDateTime(inv.invitationActivatedAt)}</small>}
            </section>

            {/* ===== حذف نهائي ===== */}
            <section className="box od-danger">
                {!deleteOpen ? (
                    <Button type="button" className="text-[#b3412b]" variant="link" onClick={() => { setDeleteOpen(true); setDeleteCode(''); }}>
                        <Trash2 aria-hidden="true" /> حذف الدعوة نهائياً
                    </Button>
                ) : (
                    <>
                        <h3>حذف الدعوة نهائياً</h3>
                        <p className="hint">
                            بتنحذف الدعوة مع تأكيدات الحضور والتهاني والملف، وما بترجع.
                            للتأكيد اكتب الرقم: <b dir="ltr">{inv.invitationOrderNumber}</b>
                        </p>
                        <input dir="ltr" value={deleteCode} placeholder={inv.invitationOrderNumber} onChange={(e) => setDeleteCode(e.target.value)} />
                        <div className="od-danger-btns">
                            <Button type="button" variant="outline" disabled={busy} onClick={() => setDeleteOpen(false)}>إلغاء</Button>
                            <Button type="button" variant="danger" disabled={busy || deleteCode.trim().toUpperCase() !== inv.invitationOrderNumber.toUpperCase()} onClick={remove}>
                                {busy ? 'جاري الحذف…' : 'احذف نهائياً'}
                            </Button>
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}
