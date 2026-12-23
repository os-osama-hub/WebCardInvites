import { useEffect, useState } from 'react';
import { NavLink, Route, Routes } from 'react-router-dom';
import { api } from '../api';
import LoginPage from './LoginPage';
import SettingsPage from './SettingsPage';
import OrdersPage from './OrdersPage';
import OrderDetailsPage from './OrderDetailsPage';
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

    useEffect(() => {
        api.admin.me().then(setMe).catch(() => setMe(null));
    }, []);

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
                <NavLink to="/admin" end>📋 الطلبات</NavLink>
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
                    <Route index element={<OrdersPage />} />
                    <Route path="orders/:id" element={<OrderDetailsPage />} />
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