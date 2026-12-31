import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { Button } from '../components/ui/button';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';

// حالة القسم عند الزبون
function visibility(c) {
    if (!c.categoryIsVisible) return { text: '🙈 مخفي', cls: 'off' };
    if (c.categoryActiveTemplatesCount === 0) return { text: '⚪ ما بيطلع (ما فيه تصاميم شغالة)', cls: 'empty-cat' };
    return { text: '✅ ظاهر للزبون', cls: '' };
}

export default function CategoriesPage() {
    const [list, setList] = useState([]);
    const [status, setStatus] = useState('loading');
    const [error, setError] = useState('');
    const [newName, setNewName] = useState('');
    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState(null);   // { id, name }
    const [busyId, setBusyId] = useState(null);
    const [confirmDelete, setConfirmDelete] = useState(null);

    const load = useCallback(() => {
        api.admin.categories()
            .then((d) => { setList(d); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, []);

    useEffect(() => { load(); }, [load]);

    const replace = (u) => setList((l) => l.map((x) => (x.categoryId === u.categoryId ? u : x)));

    async function add(e) {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        setError('');
        setAdding(true);
        try {
            const c = await api.admin.createCategory(name);
            setList((l) => [...l, c]);
            setNewName('');
        } catch (err) {
            setError(err.message);
        } finally {
            setAdding(false);
        }
    }

    async function run(id, fn) {
        setError('');
        setBusyId(id);
        try { await fn(); }
        catch (err) { setError(err.message); }
        finally { setBusyId(null); }
    }

    const saveName = () => run(editing.id, async () => {
        replace(await api.admin.renameCategory(editing.id, editing.name.trim()));
        setEditing(null);
    });

    const toggle = (c) => run(c.categoryId, async () => replace(await api.admin.toggleCategory(c.categoryId)));
    const move = (c, dir) => run(c.categoryId, async () => setList(await api.admin.moveCategory(c.categoryId, dir)));

    const remove = () => run(confirmDelete.categoryId, async () => {
        await api.admin.deleteCategory(confirmDelete.categoryId);
        setList((l) => l.filter((x) => x.categoryId !== confirmDelete.categoryId));
        setConfirmDelete(null);
    });

    return (
        <div>
            <h1 className="admin-title">الأقسام</h1>
            <p className="hint">
                الزبون بيشوف بس الأقسام الظاهرة اللي فيها تصاميم شغالة، وبنفس الترتيب اللي هون.
                والقسم المخفي بتختفي تصاميمه كمان عن الزبون.
            </p>
            {error && <p className="form-error">{error}</p>}

            {/* ===== إضافة قسم ===== */}
            <form className="box cat-add" onSubmit={add}>
                <input maxLength={50} value={newName} placeholder="اسم القسم، مثلاً: خطوبة"
                    onChange={(e) => setNewName(e.target.value)} />
                <Button variant="outline" size="sm" type="submit" disabled={adding || !newName.trim()}>
                    {adding ? 'جاري الإضافة…' : <><Plus aria-hidden="true" /> إضافة قسم</>}
                </Button>
            </form>

            {/* ===== القائمة ===== */}
            {status === 'loading' && <p className="empty">جاري التحميل…</p>}
            {status === 'error' && <p className="empty">ما قدرنا نجيب الأقسام</p>}
            {status === 'ok' && list.length === 0 && <p className="empty">ما في أقسام لسا. ضيف أول قسم من فوق.</p>}

            <div className="cat-list">
                {list.map((c, i) => {
                    const v = visibility(c);
                    const busy = busyId === c.categoryId;
                    return (
                        <div key={c.categoryId} className={`box cat-row ${v.cls}`}>
                            <div className="cat-order">
                                <button type="button" title="لفوق" disabled={busy || i === 0} onClick={() => move(c, 'up')}>▲</button>
                                <button type="button" title="لتحت" disabled={busy || i === list.length - 1} onClick={() => move(c, 'down')}>▼</button>
                            </div>

                            <div className="cat-info">
                                {editing?.id === c.categoryId ? (
                                    <div className="cat-edit">
                                        <input maxLength={50} value={editing.name} autoFocus
                                            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                                            onKeyDown={(e) => { if (e.key === 'Enter') saveName(); if (e.key === 'Escape') setEditing(null); }} />
                                        <Button type="button" variant="outline" size="sm" disabled={busy || !editing.name.trim()} onClick={saveName}>حفظ</Button>
                                        <button type="button" className="link" onClick={() => setEditing(null)}>إلغاء</button>
                                    </div>
                                ) : (
                                    <b className="cat-name">{c.categoryName}</b>
                                )}
                                <small>
                                    {c.categoryTemplatesCount} تصميم
                                    {c.categoryTemplatesCount !== c.categoryActiveTemplatesCount && ` (${c.categoryActiveTemplatesCount} شغال)`}
                                    {' · '}{v.text}
                                </small>
                            </div>

                            {editing?.id !== c.categoryId && (
                                <div className="cat-actions">
                                    <Button type="button" variant="link" disabled={busy}
                                        onClick={() => setEditing({ id: c.categoryId, name: c.categoryName })}><Pencil aria-hidden="true" /> تعديل</Button>
                                    <Button type="button" variant="link" disabled={busy} onClick={() => toggle(c)}>
                                        {c.categoryIsVisible ? <><EyeOff aria-hidden="true" /> إخفاء</> : <><Eye aria-hidden="true" /> إظهار</>}
                                    </Button>
                                    {c.categoryTemplatesCount === 0 && (
                                        <Button type="button" className="text-[#b3412b]" variant="link" disabled={busy}
                                            onClick={() => setConfirmDelete(c)}><Trash2 aria-hidden="true" /> حذف</Button>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* ===== تأكيد الحذف ===== */}
            {confirmDelete && (
                <div className="cm-backdrop" onClick={() => busyId == null && setConfirmDelete(null)}>
                    <div className="cm-box del-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                        <h3>بدك تحذف قسم <b>{confirmDelete.categoryName}</b>؟</h3>
                        <p className="hint">القسم فاضي، فما في ولا تصميم بيتأثر.</p>
                        <div className="cm-btns">
                            <Button type="button" variant="outline" disabled={busyId != null} onClick={() => setConfirmDelete(null)}>إلغاء</Button>
                            <Button type="button" variant="danger" disabled={busyId != null} onClick={remove}>
                                {busyId != null ? 'جاري الحذف…' : 'احذف'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
