import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { formatMoney } from '../currency';
import { BRAND } from '../brand';
import { copyText } from '../copyText';
import GuestsPanel from './GuestsPanel';
import { Button } from '../components/ui/button';

// صفحة الزبون: رابط دعوته + قائمة الحضور والتهاني (الرابط بتبعته إنت من الأدمن)

function CopyButton({ text }) {
    const [done, setDone] = useState(false);

    function copy() {
        copyText(text).then((ok) => {
            if (!ok) return;
            setDone(true);
            setTimeout(() => setDone(false), 1500);
        });
    }

    return (
        <Button type="button" variant="outline" size="xs" onClick={copy}>
            {done ? '✓ تم النسخ' : 'نسخ'}
        </Button>
    );
}

export default function OrderPage() {
    const { token } = useParams();
    const [order, setOrder] = useState(null);
    const [status, setStatus] = useState('loading');

    useEffect(() => {
        api.order(token)
            .then((d) => { setOrder(d); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, [token]);

    if (status === 'loading') return <p className="empty">جاري التحميل…</p>;
    if (status === 'error' || !order) {
        return <p className="empty">الصفحة مش موجودة. تأكد من الرابط. <Link to="/">الرئيسية</Link></p>;
    }

    const o = order;
    const pageUrl = window.location.href;
    const amount = formatMoney(o.orderAmountInCurrency, { currencySymbolAr: o.orderCurrencySymbol });

    return (
        <div className="order">
            <div className="order-head">
                {o.orderCoverUrl && <img src={o.orderCoverUrl} alt="" />}
                <div>
                    <span className="tag">رقم <b dir="ltr">{o.orderNumber}</b></span>
                    <h1>{o.orderCustomerName}</h1>
                    <p className="muted">{o.orderTemplateName} · {amount}</p>
                </div>
            </div>

            {o.orderStatus === 'Active' && (
                <section className="box status-card">
                    <div className="okc">🎉</div>
                    <h2>دعوتك جاهزة!</h2>
                    <div className="copy-row" dir="ltr">
                        <span>{o.orderInvitationUrl}</span>
                        <CopyButton text={o.orderInvitationUrl} />
                    </div>
                    <Button asChild variant="default"><a href={o.orderInvitationUrl} target="_blank" rel="noopener noreferrer">
                        افتح الدعوة
                    </a></Button>
                    <Button asChild variant="outline"><a target="_blank" rel="noopener noreferrer"
                        href={`https://wa.me/?text=${encodeURIComponent(o.orderInvitationUrl)}`}>
                        شاركها على الواتساب
                    </a></Button>
                </section>
            )}
            {o.orderStatus === 'Active' && <GuestsPanel token={token} />}

            {o.orderStatus === 'Suspended' && (
                <section className="box status-card">
                    <h2>دعوتك موقوفة حالياً</h2>
                    <p>إذا عندك أي سؤال، تواصل معنا على إنستغرام.</p>
                </section>
            )}

            {o.orderStatus === 'Expired' && (
                <section className="box status-card">
                    <h2>الدعوة منتهية</h2>
                </section>
            )}

            {!['Active', 'Suspended', 'Expired'].includes(o.orderStatus) && (
                <section className="box status-card">
                    <h2>دعوتك قيد التجهيز</h2>
                    <p>رح يظهر رابط دعوتك هون أول ما تجهز.</p>
                </section>
            )}

            <section className="box save-link">
                <p>📌 احفظ رابط هالصفحة عشان ترجع تشوف الحضور والتهاني</p>
                <div className="copy-row" dir="ltr">
                    <span>{pageUrl}</span>
                    <CopyButton text={pageUrl} />
                </div>
                <a className="wa-help" href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
                    💬 عندك سؤال؟ تواصل معنا على إنستغرام {BRAND.instagramHandle}
                </a>
            </section>
        </div>
    );
}
