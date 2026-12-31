import { useEffect, useState } from 'react';
import { api } from '../api';
import { Button } from '../components/ui/button';

export default function LoginPage({ onLogin }) {
    const [needsSetup, setNeedsSetup] = useState(false);
    const [form, setForm] = useState({ adminUserName: '', adminPassword: '', adminSetupKey: '' });
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        api.admin.status().then((s) => setNeedsSetup(s.adminNeedsSetup)).catch(() => { });
    }, []);

    const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

    async function submit(e) {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            const me = needsSetup
                ? await api.admin.setup(form)
                : await api.admin.login({ adminUserName: form.adminUserName, adminPassword: form.adminPassword });
            onLogin(me);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="login-wrap">
            <form className="login-card" onSubmit={submit}>
                <div className="admin-brand">web_card1 <small>أدمن</small></div>
                <h1>{needsSetup ? 'إنشاء حساب الأدمن' : 'تسجيل الدخول'}</h1>
                {needsSetup && <p className="hint">أول مرة بس. بعد ما تعمل الحساب هالصفحة بتتسكّر.</p>}

                <label className="fld">
                    <span className="fld-label">اسم المستخدم</span>
                    <input autoComplete="username" value={form.adminUserName} onChange={set('adminUserName')} required />
                </label>

                <label className="fld">
                    <span className="fld-label">كلمة السر</span>
                    <input type="password" autoComplete={needsSetup ? 'new-password' : 'current-password'}
                        value={form.adminPassword} onChange={set('adminPassword')} required minLength={needsSetup ? 8 : undefined} />
                </label>

                {needsSetup && (
                    <label className="fld">
                        <span className="fld-label">مفتاح الإعداد (من appsettings.json)</span>
                        <input type="password" value={form.adminSetupKey} onChange={set('adminSetupKey')} required />
                    </label>
                )}

                <Button variant="default" type="submit" disabled={busy}>
                    {busy ? 'لحظة…' : needsSetup ? 'إنشاء الحساب' : 'دخول'}
                </Button>
                {error && <p className="form-error">{error}</p>}
            </form>
        </div>
    );
}