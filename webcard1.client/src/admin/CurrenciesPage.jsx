import { useEffect, useState } from 'react';
import { api } from '../api';
import { convertJod, formatMoney } from '../currency';
import { Button } from '../components/ui/button';

function CurrencyRow({ c, onSaved }) {
    const [rate, setRate] = useState(String(c.currencyRatePerJod));
    const [step, setStep] = useState(String(c.currencyRoundStep));
    const [active, setActive] = useState(c.currencyIsActive);
    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState('');

    const isBase = c.currencyCode === 'JOD';
    const preview = { ...c, currencyRatePerJod: Number(rate) || 0, currencyRoundStep: Number(step) || 1 };
    const dirty =
        Number(rate) !== Number(c.currencyRatePerJod) ||
        Number(step) !== Number(c.currencyRoundStep) ||
        active !== c.currencyIsActive;

    async function save() {
        setSaving(true);
        setMsg('');
        try {
            const r = await api.admin.updateCurrency(c.currencyCode, {
                currencyRatePerJod: Number(rate),
                currencyRoundStep: Number(step),
                currencyIsActive: active,
            });
            onSaved(r);
            setMsg('✓ انحفظ');
        } catch (e) {
            setMsg(e.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <tr className={active ? '' : 'off'}>
            <td>
                <b>{c.currencyNameAr}</b>
                <small dir="ltr"> {c.currencyCode}</small>
            </td>
            <td>
                <input type="number" step="0.0001" min="0" dir="ltr" value={rate} disabled={isBase}
                    onChange={(e) => setRate(e.target.value)} />
            </td>
            <td>
                <input type="number" step="0.01" min="0.01" dir="ltr" value={step} disabled={isBase}
                    onChange={(e) => setStep(e.target.value)} />
            </td>
            <td className="cur-example">
                12 د.أ ← <b>{formatMoney(convertJod(12, preview), preview)}</b>
            </td>
            <td>
                <label className="cur-active">
                    <input type="checkbox" checked={active} disabled={isBase}
                        onChange={(e) => setActive(e.target.checked)} />
                    مفعّلة
                </label>
            </td>
            <td>
                {isBase ? (
                    <small className="muted">العملة الأساسية</small>
                ) : (
                    <>
                        <Button type="button" variant="default" disabled={!dirty || saving} onClick={save}>
                            {saving ? '…' : 'حفظ'}
                        </Button>
                        {msg && <small className="cur-msg">{msg}</small>}
                        <small className="cur-date">
                            آخر تحديث: {new Date(c.currencyUpdatedAt).toLocaleDateString('ar-JO-u-nu-latn')}
                        </small>
                    </>
                )}
            </td>
        </tr>
    );
}

export default function CurrenciesPage() {
    const [rows, setRows] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        api.admin.currencies().then(setRows).catch((e) => setError(e.message));
    }, []);

    const onSaved = (u) => setRows((rs) => rs.map((r) => (r.currencyCode === u.currencyCode ? u : r)));

    return (
        <div className="admin-page">
            <h1>العملات وأسعار الصرف</h1>
            <p className="hint">
                سعر الصرف يعني <b>كم وحدة من العملة بتساوي 1 دينار</b>. حطه أعلى شوي من السعر الحقيقي
                عشان يغطي فرق شركات التحويل. والتقريب دايماً لفوق، لأقرب "خطوة".
            </p>

            {error && <p className="form-error">{error}</p>}
            {!rows && !error && <p className="empty">جاري التحميل…</p>}

            {rows && (
                <div className="cur-wrap">
                    <table className="cur-table">
                        <thead>
                            <tr>
                                <th>العملة</th>
                                <th>1 د.أ =</th>
                                <th>التقريب لأقرب</th>
                                <th>مثال</th>
                                <th>الحالة</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((c) => (
                                <CurrencyRow key={`${c.currencyCode}-${c.currencyUpdatedAt}`} c={c} onSaved={onSaved} />
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}