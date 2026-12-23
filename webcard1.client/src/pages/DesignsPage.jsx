import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, toArabicNumber } from '../api';
import DesignCard, { DesignCardSkeleton } from '../components/DesignCard';

export default function DesignsPage() {
    const [templates, setTemplates] = useState([]);
    const [categories, setCategories] = useState([]);
    const [status, setStatus] = useState('loading');

    // القسم المختار بالرابط (/designs?cat=3) عشان ينفع من الرئيسية وينحفظ مع الرجوع
    const [params, setParams] = useSearchParams();
    const catId = Number(params.get('cat')) || null;

    useEffect(() => {
        Promise.all([api.templates(), api.categories().catch(() => [])])
            .then(([t, c]) => { setTemplates(t); setCategories(c); setStatus('ok'); })
            .catch(() => setStatus('error'));
    }, []);

    // إذا القسم بالرابط مش موجود (مخفي أو فاضي) منعرض الكل
    const active = categories.some((c) => c.categoryId === catId) ? catId : null;
    const shown = active ? templates.filter((t) => t.templateCategoryId === active) : templates;

    const choose = (id) => setParams(id ? { cat: String(id) } : {}, { replace: true });

    return (
        <div className="designs-page">
            <div className="page-head">
                <h1>{active ? categories.find((c) => c.categoryId === active).categoryName : 'كل التصاميم'}</h1>
                <p>
                    {status === 'ok'
                        ? `${toArabicNumber(shown.length)} تصميم · اضغط على أي تصميم لمعاينته`
                        : 'اختار التصميم اللي بيشبهكم'}
                </p>
            </div>

            {categories.length > 1 && (
                <div className="chips">
                    <button type="button" className={active ? 'chip' : 'chip active'} onClick={() => choose(null)}>الكل</button>
                    {categories.map((c) => (
                        <button key={c.categoryId} type="button"
                            className={c.categoryId === active ? 'chip active' : 'chip'}
                            onClick={() => choose(c.categoryId)}>
                            {c.categoryName}
                        </button>
                    ))}
                </div>
            )}

            {status === 'error' && <p className="empty">صار خطأ بتحميل التصاميم، جرّب مرة ثانية</p>}
            {status === 'ok' && shown.length === 0 && <p className="empty">ما في تصاميم هون لسا</p>}

            <div className="dgrid">
                {status === 'loading'
                    ? Array.from({ length: 8 }, (_, i) => <DesignCardSkeleton key={i} />)
                    : shown.map((t) => <DesignCard key={t.templateId} t={t} />)}
            </div>
        </div>
    );
}
