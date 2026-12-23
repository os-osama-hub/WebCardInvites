import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { formatMoney } from '../currency';
import { StatusBadge, TABS, timeAgo } from './orderUtils';

export default function OrdersPage() {
    const [tab, setTab] = useState('PaymentSubmitted');
    const [orders, setOrders] = useState([]);
    const [counts, setCounts] = useState({});
    const [status, setStatus] = useState('loading');

    const load = useCallback(() => {
        Promise.all([api.admin.orders(tab), api.admin.orderCounts()])
            .then(([list, c]) => { setOrders(list); setCounts(c); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, [tab]);

    useEffect(() => {
        setStatus('loading');
        load();
        const timer = setInterval(load, 60000); // تحديث كل دقيقة
        return () => clearInterval(timer);
    }, [load]);

    const total = Object.values(counts).reduce((a, b) => a + b, 0);

    return (
        <div>
            <h1 className="admin-title">الطلبات</h1>

            <div className="chips admin-tabs">
                {TABS.map((t) => (
                    <button key={t.key} type="button" className={tab === t.key ? 'chip active' : 'chip'} onClick={() => setTab(t.key)}>
                        {t.label}
                        <span className="count">{(t.key ? counts[t.key] ?? 0 : total).toLocaleString('ar-JO-u-nu-latn')}</span>
                    </button>
                ))}
            </div>

            {status === 'loading' && <p className="empty">جاري التحميل…</p>}
            {status === 'error' && <p className="empty">صار خطأ بالتحميل</p>}
            {status === 'ok' && orders.length === 0 && <p className="empty">ما في طلبات هون 🙌</p>}

            <div className="order-list">
                {orders.map((o) => (
                    <Link key={o.orderId} to={`/admin/orders/${o.orderId}`} className="order-row">
                        <div className="or-main">
                            <b>{o.orderCustomerName}</b>
                            <small dir="ltr">{o.orderNumber} · /i/{o.orderSlug}</small>
                            <small>{o.orderTemplateName}</small>
                        </div>
                        <div className="or-side">
                            <StatusBadge status={o.orderStatus} />
                            <b>{formatMoney(o.orderAmountInCurrency, { currencySymbolAr: o.orderCurrencySymbol })}</b>
                            {o.orderPaymentMethod === 'Transfer' && <small className="method-tag">🌍 حوالة</small>}
                            <small>{timeAgo(o.orderPaymentSubmittedAt ?? o.orderCreatedAt)}</small>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}