import { waNumber } from '../api';

export const STATUS = {
    PaymentSubmitted: { label: 'بانتظار التأكيد', cls: 'st-wait' },
    PendingPayment: { label: 'بانتظار الدفع', cls: 'st-pending' },
    Active: { label: 'مفعّلة', cls: 'st-active' },
    Rejected: { label: 'مرفوضة', cls: 'st-rejected' },
    Expired: { label: 'منتهية', cls: 'st-expired' },
    Suspended: { label: 'موقوفة', cls: 'st-expired' },
};

export const TABS = [
    { key: 'PaymentSubmitted', label: 'بانتظار التأكيد' },
    { key: 'PendingPayment', label: 'بانتظار الدفع' },
    { key: 'Active', label: 'مفعّلة' },
    { key: 'Rejected', label: 'مرفوضة' },
    { key: 'Suspended', label: 'موقوفة' },
    { key: '', label: 'الكل' },
];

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

// رسالة الواتساب الجاهزة للزبون بعد التأكيد
export function whatsAppLink(o) {
    const origin = window.location.origin;
    const text = [
        `مرحبا ${o.orderCustomerName} 🤍`,
        '',
        'دعوتك جاهزة 🎉',
        `رابط الدعوة: ${origin}/i/${o.orderSlug}`,
        '',
        `صفحة طلبك${pageExtras(o.orderFeatureKeys)}: ${origin}/order/${o.orderManageToken}`,
        '',
        'ألف مبروك، وشكراً لاختياركم WebCard Invites ✨',
    ].join('\n');
    return `https://wa.me/${waNumber(o.orderCustomerPhone)}?text=${encodeURIComponent(text)}`;
}

// شو في بصفحة طلب الزبون (للرسالة)
function pageExtras(keys) {
    const parts = [];
    if (keys.includes('rsvp')) parts.push('قائمة الحضور');
    if (keys.includes('wishes')) parts.push('التهاني');
    return parts.length ? ` (فيها ${parts.join(' و')})` : '';
}
