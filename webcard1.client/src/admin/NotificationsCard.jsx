import { useEffect, useState } from 'react';
import { api } from '../api';
import { Button } from '../components/ui/button';

// المفتاح العام من base64url ← Uint8Array (المتصفح بيطلبه هيك)
function urlBase64ToUint8Array(base64) {
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const b64 = (base64 + padding).replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(b64);
    return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

export default function NotificationsCard() {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const [permission, setPermission] = useState(supported ? Notification.permission : 'unsupported');
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (supported) navigator.serviceWorker.register('/sw.js').catch(() => { });
    }, [supported]);

    async function enable() {
        setError(''); setMsg(''); setBusy(true);
        try {
            const perm = await Notification.requestPermission();
            setPermission(perm);
            if (perm !== 'granted') throw new Error('لازم تسمح بالإشعارات من إعدادات المتصفح');

            const reg = await navigator.serviceWorker.register('/sw.js');
            await navigator.serviceWorker.ready;

            const { pushPublicKey } = await api.admin.pushKey();
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
                sub = await reg.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: urlBase64ToUint8Array(pushPublicKey),
                });
            }

            const json = sub.toJSON();
            await api.admin.pushSubscribe({
                pushEndpoint: json.endpoint,
                pushP256dh: json.keys.p256dh,
                pushAuth: json.keys.auth,
            });

            setMsg('✓ تفعّلت الإشعارات على هالجهاز');
        } catch (e) {
            setError(e.message);
        } finally {
            setBusy(false);
        }
    }

    async function test() {
        setError(''); setMsg('');
        try {
            const r = await api.admin.pushTest();
            setMsg(r.pushSentCount > 0 ? `✓ انبعت لـ ${r.pushSentCount} جهاز` : 'ما في أجهزة مفعّلة، فعّل أول');
        } catch (e) {
            setError(e.message);
        }
    }

    return (
        <div className="box notif-card">
            <h3>🔔 إشعارات الطلبات الجديدة</h3>

            {isIos() && !isStandalone() ? (
                <div className="ios-steps">
                    <p>على الآيفون لازم تضيف اللوحة للشاشة الرئيسية أول:</p>
                    <ol>
                        <li>اضغط زر المشاركة <b>⬆️</b> تحت بـ Safari</li>
                        <li>اختار <b>Add to Home Screen</b> (إضافة إلى الشاشة الرئيسية)</li>
                        <li>افتح اللوحة من أيقونة <b>W1</b> وارجع لهون</li>
                    </ol>
                </div>
            ) : !supported ? (
                <p className="hint">هالمتصفح ما بيدعم الإشعارات.</p>
            ) : (
                <>
                    <p className="hint">
                        {permission === 'granted'
                            ? 'الإشعارات مسموحة على هالجهاز. إذا ما بيوصلك إشي اضغط "تفعيل" مرة ثانية.'
                            : 'فعّلها على كل جهاز بدك يوصلك عليه إشعار (تلفونك، اللابتوب...).'}
                    </p>
                    <div className="notif-actions">
                        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={enable}>
                            {busy ? 'لحظة…' : 'تفعيل الإشعارات على هالجهاز'}
                        </Button>
                        <Button type="button" variant="link" onClick={test}>إرسال إشعار تجربة</Button>
                    </div>
                </>
            )}

            {msg && <p className="ok">{msg}</p>}
            {error && <p className="form-error">{error}</p>}
        </div>
    );
}