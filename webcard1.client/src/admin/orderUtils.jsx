import { waNumber } from '../api';

export const STATUS = {
    PaymentSubmitted: { label: 'بانتظار التأكيد', cls: 'st-wait' },
    PendingPayment: { label: 'بانتظار الدفع', cls: 'st-pending' },
    Active: { label: 'شغّالة', cls: 'st-active' },
    Rejected: { label: 'مرفوضة', cls: 'st-rejected' },
    Expired: { label: 'منتهية', cls: 'st-expired' },
    Suspended: { label: 'موقوفة', cls: 'st-expired' },
};

export function StatusBadge({ status }) {
    const s = STATUS[status] ?? { label: status, cls: '' };
    return <span className={`badge-st ${s.cls}`}>{s.label}</span>;
}

// "قبل 3 ساعات"
export function timeAgo(iso) {
    if (!iso) return '';
    const min = Math.max(0, (Date.now() - new Date(iso).getTime()) / 60000);
    const n = (x) => Math.floor(x).toLocaleString('ar-JO-u-nu-latn');
    if (min < 1) return 'الآن';
    if (min < 60) return `قبل ${n(min)} دقيقة`;
    if (min < 60 * 24) return `قبل ${n(min / 60)} ساعة`;
    return `قبل ${n(min / 1440)} يوم`;
}

export const formatDate = (iso) =>
    new Date(iso).toLocaleDateString('ar-JO-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatDateTime = (iso) =>
    new Date(iso).toLocaleString('ar-JO-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });

// رسالة الواتساب الجاهزة للزبون: رابط الدعوة + صفحته (الحضور والتهاني)
export function whatsAppLink(inv) {
    const origin = window.location.origin;
    const parts = [];
    if (inv.invitationRsvp) parts.push('قائمة الحضور');
    if (inv.invitationWishes) parts.push('التهاني');
    const lines = [
        `مرحبا ${inv.invitationCustomerName} 🤍`,
        '',
        'دعوتك جاهزة 🎉',
        `رابط الدعوة: ${origin}/i/${inv.invitationSlug}`,
    ];
    if (parts.length) lines.push('', `صفحتك (فيها ${parts.join(' و')}): ${origin}/order/${inv.invitationManageToken}`);
    lines.push('', 'ألف مبروك، وشكراً لاختياركم WebCard Invites ✨');
    return `https://wa.me/${waNumber(inv.invitationCustomerPhone)}?text=${encodeURIComponent(lines.join('\n'))}`;
}
