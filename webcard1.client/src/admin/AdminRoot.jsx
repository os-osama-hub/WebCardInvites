import { useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { api } from '../api';
import LoginPage from './LoginPage';
import SettingsPage from './SettingsPage';
import InvitationsPage from './InvitationsPage';
import InvitationNewPage from './InvitationNewPage';
import InvitationDetailsPage from './InvitationDetailsPage';
import FormRequestsPage from './FormRequestsPage';
import TemplatesPage from './TemplatesPage';
import CurrenciesPage from './CurrenciesPage';
import CategoriesPage from './CategoriesPage';

export default function AdminRoot() {
    const [me, setMe] = useState(undefined); // undefined = جاري الفحص، null = مش مسجّل

    // لوحة الأدمن كتطبيق على الآيفون (manifest + أيقونة)
    useEffect(() => {
        const add = (tag, attrs) => {
            const el = document.createElement(tag);
            Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
            document.head.appendChild(el);
            return el;
        };
        const els = [
            add('link', { rel: 'manifest', href: '/admin.webmanifest' }),
            add('link', { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' }),
            add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }),
            add('meta', { name: 'apple-mobile-web-app-title', content: 'WebCard أدمن' }),
            add('meta', { name: 'theme-color', content: '#111c36' }),
        ];
        return () => els.forEach((e) => e.remove());
    }, []);

    const [newRequests, setNewRequests] = useState(0);

    useEffect(() => {
        api.admin.me().then(setMe).catch(() => setMe(null));
    }, []);

    // عدد طلبات الفورم الجديدة (للقائمة)
    useEffect(() => {
        if (!me) return;
        const load = () => api.admin.formRequestsNewCount().then(setNewRequests).catch(() => { });
        load();
        const t = setInterval(load, 60000);
        return () => clearInterval(t);
    }, [me]);

    async function logout() {
        await api.admin.logout().catch(() => { });
        setMe(null);
    }

    if (me === undefined) return <p className="empty">جاري التحميل…</p>;
    if (me === null) return <LoginPage onLogin={setMe} />;

    return (
        <div className="admin">
            <aside className="admin-nav">
                <div className="admin-brand">WebCard <small>أدمن</small></div>
                <NavLink to="/admin" end>💌 دعوات الزباين</NavLink>
                <NavLink to="/admin/requests">
                    📝 طلبات الفورم{newRequests > 0 && <span className="nav-count">{newRequests.toLocaleString('ar-JO-u-nu-latn')}</span>}
                </NavLink>
                <NavLink to="/admin/templates">🎨 التصاميم</NavLink>
                <NavLink to="/admin/categories">📂 الأقسام</NavLink>
                <NavLink to="/admin/currencies">💱 العملات</NavLink>
                <NavLink to="/admin/settings">⚙️ الإعدادات</NavLink>
                <div className="admin-user">
                    <span>👤 {me.adminUserName}</span>
                    <button type="button" className="link" onClick={logout}>تسجيل الخروج</button>
                </div>
            </aside>

            <main className="admin-main">
                <Routes>
                    <Route index element={<InvitationsPage />} />
                    <Route path="invitations/new" element={<InvitationNewPage />} />
                    <Route path="invitations/:id" element={<InvitationDetailsPage />} />
                    <Route path="orders/:id" element={<InvitationDetailsPage />} />
                    <Route path="requests" element={<FormRequestsPage onCountChange={setNewRequests} />} />
                    <Route path="templates" element={<TemplatesPage />} />
                    <Route path="categories" element={<CategoriesPage />} />
                    <Route path="currencies" element={<CurrenciesPage />} />
                    <Route path="settings" element={<SettingsPage />} />
                    <Route path="*" element={<p className="empty">الصفحة مش موجودة</p>} />
                </Routes>
            </main>
        </div>
    );
}