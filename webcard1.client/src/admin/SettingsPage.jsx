import { useEffect, useState } from 'react';
import { api } from '../api';
import NotificationsCard from './NotificationsCard';
export default function SettingsPage() {
    const [settings, setSettings] = useState([]);
    const [values, setValues] = useState({});
    const [saved, setSaved] = useState({});
    const [error, setError] = useState('');

    useEffect(() => {
        api.admin.settings()
            .then((list) => {
                setSettings(list);
                setValues(Object.fromEntries(list.map((s) => [s.siteSettingKey, s.siteSettingValue])));
            })
            .catch((e) => setError(e.message));
    }, []);

    async function save(key) {
        setError('');
        try {
            await api.admin.updateSetting(key, values[key] ?? '');
            setSaved((s) => ({ ...s, [key]: true }));
            setTimeout(() => setSaved((s) => ({ ...s, [key]: false })), 1500);
        } catch (e) {
            setError(e.message);
        }
    }

    return (
        <div>
            <h1 className="admin-title">الإعدادات</h1>
            <NotificationsCard />
            {error && <p className="form-error">{error}</p>}

            <div className="box">
                {settings.map((s) => (
                    <div className="setting-row" key={s.siteSettingKey}>
                        <label className="fld">
                            <span className="fld-label">
                                {s.siteSettingLabelAr}
                                {!s.siteSettingIsPublic && <small className="private"> 🔒 خاص فيك</small>}
                            </span>
                            <input value={values[s.siteSettingKey] ?? ''}
                                onChange={(e) => setValues({ ...values, [s.siteSettingKey]: e.target.value })} />
                        </label>
                        <button type="button" className="btn-small" onClick={() => save(s.siteSettingKey)}>
                            {saved[s.siteSettingKey] ? '✓ انحفظ' : 'حفظ'}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}   