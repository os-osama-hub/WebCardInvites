import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, formatPrice } from '../api';
import { Button } from '../components/ui/button';
import { Eye, Pause, Pencil, Play } from 'lucide-react';

export default function TemplatesPage() {
    const [templates, setTemplates] = useState([]);
    const [status, setStatus] = useState('loading');
    const [error, setError] = useState('');

    // فورم الرفع
    const [form, setForm] = useState({ name: '', categoryId: '', price: '12' });
    const [categories, setCategories] = useState([]);
    const [zip, setZip] = useState(null);
    const [cover, setCover] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);
    const [formKey, setFormKey] = useState(0); // لتفريغ خانات الملفات بعد الرفع

    // التعديل
    const [editing, setEditing] = useState(null); // { id, name, category, price, locked, zip, cover }
    const [saving, setSaving] = useState(false);
    const [editResult, setEditResult] = useState(null); // ملاحظات بعد استبدال الملفات
    const [home, setHome] = useState({ hero: [], featured: [] }); // تصاميم الصفحة الرئيسية

    const load = useCallback(() => {
        api.admin.templates()
            .then((d) => { setTemplates(d); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, []);

    useEffect(() => { load(); }, [load]);
    useEffect(() => { api.admin.categories().then(setCategories).catch(() => { }); }, []);
    useEffect(() => { api.admin.homeDesigns().then(setHome).catch(() => { }); }, []);

    // 📱 الواجهة (2) و ⭐ المختارة (4)
    async function toggleHome(kind, id) {
        const max = kind === 'hero' ? 2 : 4;
        const list = home[kind] ?? [];
        let next;
        if (list.includes(id)) next = list.filter((x) => x !== id);
        else if (list.length >= max) {
            setError(kind === 'hero'
                ? 'الواجهة فيها تصميمين. شيل واحد أول (📱) وبعدين اختار الجديد.'
                : 'المختارة فيها 4 تصاميم. شيل واحد أول (⭐) وبعدين اختار الجديد.');
            return;
        } else next = [...list, id];

        setError('');
        try {
            const body = { ...home, [kind]: next };
            setHome(await api.admin.saveHomeDesigns(body.hero, body.featured));
        } catch (e) {
            setError(e.message);
        }
    }

    // قائمة اختيار القسم
    const categoryOptions = (
        <>
            <option value="">اختار القسم…</option>
            {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}{c.categoryIsVisible ? '' : ' (مخفي)'}
                </option>
            ))}
        </>
    );

    const replace = (u) => setTemplates((list) => list.map((x) => (x.templateId === u.templateId ? u : x)));

    async function upload(e) {
        e.preventDefault();
        setError('');
        setResult(null);
        if (!form.categoryId) { setError('اختار القسم'); return; }
        if (!zip || !cover) { setError('اختار ملف التصميم (zip) وصورة الغلاف'); return; }

        setUploading(true);
        try {
            const r = await api.admin.uploadTemplate({
                TemplateName: form.name,
                TemplateCategoryId: form.categoryId,
                TemplateBasePrice: form.price,
                TemplateZip: zip,
                TemplateCoverImage: cover,
            });
            setResult(r);
            setForm({ ...form, name: '' });
            setZip(null);
            setCover(null);
            setFormKey((k) => k + 1);
            load();
        } catch (err) {
            setError(err.message);
        } finally {
            setUploading(false);
        }
    }

    async function toggle(t) {
        if (t.templateIsActive &&
            !window.confirm(`إيقاف "${t.templateName}"؟\nرح يختفي من الكتالوج، والدعوات القديمة بتضل شغالة.`)) return;
        setError('');
        try { replace(await api.admin.toggleTemplate(t.templateId)); }
        catch (e) { setError(e.message); }
    }

    async function saveEdit() {
        setError('');
        setEditResult(null);
        setSaving(true);
        try {
            let u = await api.admin.updateTemplate(editing.id, {
                templateName: editing.name,
                templateCategoryId: Number(editing.categoryId),
                templateBasePrice: Number(editing.price),
            });
            if (!editing.locked && (editing.zip || editing.cover)) {
                u = await api.admin.replaceTemplateFiles(editing.id, { zip: editing.zip, cover: editing.cover });
                setEditResult(u);
            }
            replace(u);
            setEditing(null);
        } catch (e) {
            setError(e.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div>
            <h1 className="admin-title">التصاميم</h1>
            {error && <p className="form-error">{error}</p>}

            {/* ===== رفع تصميم ===== */}
            <form className="box" onSubmit={upload} key={formKey}>
                <h3>➕ رفع تصميم جديد</h3>
                <div className="fields">
                    <label className="fld">
                        <span className="fld-label">اسم التصميم</span>
                        <input required maxLength={100} value={form.name} placeholder="دانتيل وختم"
                            onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </label>
                    <label className="fld">
                        <span className="fld-label">القسم</span>
                        <select required value={form.categoryId}
                            onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
                            {categoryOptions}
                        </select>
                        {categories.length === 0 && (
                            <small className="hint">ما في أقسام لسا. <Link to="/admin/categories">ضيف قسم أول</Link></small>
                        )}
                    </label>
                    <label className="fld">
                        <span className="fld-label">السعر الأساسي (د.أ)</span>
                        <input type="number" min="0" step="0.5" required value={form.price}
                            onChange={(e) => setForm({ ...form, price: e.target.value })} />
                    </label>
                    <label className="fld">
                        <span className="fld-label">ملف التصميم (zip)</span>
                        <input type="file" accept=".zip" onChange={(e) => setZip(e.target.files?.[0] ?? null)} />
                    </label>
                    <label className="fld wide">
                        <span className="fld-label">صورة الغلاف (طولية، بمقاس موبايل)</span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
                    </label>
                </div>
                <p className="hint">الـ zip لازم يكون فيه index.html بأوله مباشرة (حدد الملفات نفسها واعملهم zip، مش المجلد).</p>
                <Button variant="default" type="submit" disabled={uploading}>
                    {uploading ? 'جاري الرفع…' : 'رفع التصميم'}
                </Button>

                {result && (
                    <div className="upload-result">
                        <b>✓ انرفع "{result.templateName}"</b>
                        <span>الفراغات: {result.templateFields.length.toLocaleString('ar-JO-u-nu-latn')} · الميزات: {result.templateFeatureKeys.join('، ') || 'ولا وحدة'}</span>
                        {result.templateWarnings.map((w) => <span className="warn" key={w}>⚠️ {w}</span>)}
                    </div>
                )}
            </form>

            {editResult && (
                <div className="upload-result">
                    <b>✓ انحدثت ملفات "{editResult.templateName}"</b>
                    <span>الفراغات: {editResult.templateFields.length.toLocaleString('ar-JO-u-nu-latn')} · الميزات: {editResult.templateFeatureKeys.join('، ') || 'ولا وحدة'}</span>
                    {editResult.templateWarnings.map((w) => <span className="warn" key={w}>⚠️ {w}</span>)}
                </div>
            )}

            {/* ===== القائمة ===== */}
            {status === 'loading' && <p className="empty">جاري التحميل…</p>}
            {status === 'error' && <p className="empty">صار خطأ بالتحميل</p>}

            <div className="tpl-list">
                {templates.map((t) => {
                    const isEditing = editing?.id === t.templateId;
                    return (
                        <div key={t.templateId} className={t.templateIsActive ? 'tpl-card' : 'tpl-card off'}>
                            <img src={t.templatePreviewImageUrl} alt="" />
                            <div className="tpl-body">
                                {isEditing ? (
                                    <div className="tpl-edit">
                                        <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                                        <select value={editing.categoryId ?? ''} onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}>
                                            {categoryOptions}
                                        </select>
                                        <input type="number" min="0" step="0.5" value={editing.price}
                                            onChange={(e) => setEditing({ ...editing, price: e.target.value })} />

                                        {editing.locked ? (
                                            <p className="hint tpl-lock">🔒 مثبّت، عليه طلبات. ما بتقدر تستبدل الملف أو الصورة.</p>
                                        ) : (
                                            <>
                                                <label className="tpl-file">
                                                    <span>استبدال ملف التصميم (zip)</span>
                                                    <input type="file" accept=".zip"
                                                        onChange={(e) => setEditing({ ...editing, zip: e.target.files?.[0] ?? null })} />
                                                </label>
                                                <label className="tpl-file">
                                                    <span>استبدال صورة الغلاف</span>
                                                    <input type="file" accept="image/jpeg,image/png,image/webp"
                                                        onChange={(e) => setEditing({ ...editing, cover: e.target.files?.[0] ?? null })} />
                                                </label>
                                                <small className="hint">اللي ما بتختاره بيضل زي ما هو.</small>
                                            </>
                                        )}

                                        <div className="tpl-actions">
                                            <Button type="button" variant="outline" size="sm" disabled={saving} onClick={saveEdit}>
                                                {saving ? 'جاري الحفظ…' : 'حفظ'}
                                            </Button>
                                            <button type="button" className="link" disabled={saving} onClick={() => setEditing(null)}>إلغاء</button>
                                        </div>
                                    </div>
                                ) : (
                                    <>
                                        <span className="tag">{t.templateCategory}</span>
                                        <h3>{t.templateName}</h3>
                                        <p className="muted">
                                            {formatPrice(t.templateBasePrice)} · {t.templateFields.length.toLocaleString('ar-JO-u-nu-latn')} فراغ
                                            {!t.templateIsActive && ' · ⏸️ موقّف'}
                                            {t.templateIsLocked && ' · 🔒 مثبّت'}
                                        </p>
                                        <div className="home-pick">
                                            <button type="button" className={home.hero?.includes(t.templateId) ? 'on' : ''}
                                                title="يطلع بالتلفونين بأول الصفحة الرئيسية" onClick={() => toggleHome('hero', t.templateId)}>
                                                📱 الواجهة{home.hero?.includes(t.templateId) && ` (${home.hero.indexOf(t.templateId) + 1})`}
                                            </button>
                                            <button type="button" className={home.featured?.includes(t.templateId) ? 'on' : ''}
                                                title="يطلع بقسم تصاميم مختارة" onClick={() => toggleHome('featured', t.templateId)}>
                                                ⭐ مختار{home.featured?.includes(t.templateId) && ` (${home.featured.indexOf(t.templateId) + 1})`}
                                            </button>
                                        </div>
                                        <div className="tpl-features">
                                            {t.templateFeatureKeys.map((k) => <span key={k}>{k}</span>)}
                                        </div>
                                        <div className="tpl-actions">
                                            <Button asChild variant="link"><a href={`/preview/${t.templateId}`} target="_blank" rel="noopener noreferrer"><Eye aria-hidden="true" /> معاينة</a></Button>
                                            <Button type="button" variant="link" onClick={() => {
                                                setEditResult(null);
                                                setEditing({
                                                    id: t.templateId, name: t.templateName, categoryId: t.templateCategoryId ?? '', price: t.templateBasePrice,
                                                    locked: t.templateIsLocked, zip: null, cover: null,
                                                });
                                            }}><Pencil aria-hidden="true" /> تعديل</Button>
                                            <Button type="button" variant="link" onClick={() => toggle(t)}>
                                                {t.templateIsActive ? <><Pause aria-hidden="true" /> إيقاف</> : <><Play aria-hidden="true" /> تفعيل</>}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}