import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrency } from '../currency';

export default function DesignCard({ t }) {
    const { money } = useCurrency();
    const previewUrl = `/preview/${t.templateId}`;
    const imgRef = useRef(null);
    const [loaded, setLoaded] = useState(false);

    // إذا الصورة محفوظة بالكاش، بتكون جاهزة قبل ما نسمع للـ onLoad
    useEffect(() => {
        if (imgRef.current?.complete) setLoaded(true);
    }, []);

    return (
        <article className="dcard">
            <a className={loaded ? 'dcard-img' : 'dcard-img shimmer'} href={previewUrl} target="_blank" rel="noopener noreferrer">
                <img
                    ref={imgRef}
                    src={t.templatePreviewImageUrl}
                    alt={t.templateName}
                    loading="lazy"
                    decoding="async"
                    className={loaded ? 'loaded' : ''}
                    onLoad={() => setLoaded(true)}
                />
                <span className="dcard-eye">👁️ معاينة</span>
            </a>
            <div className="dcard-body">
                <span className="tag">{t.templateCategory}</span>
                <h3>{t.templateName}</h3>
                <p className="dcard-price">من <b>{money(t.templateBasePrice)}</b></p>
                <div className="dcard-actions">
                    <a className="dbtn ghost" href={previewUrl} target="_blank" rel="noopener noreferrer">معاينة</a>
                    <Link className="dbtn" to={`/design/${t.templateId}/edit`}>اختار</Link>
                </div>
            </div>
        </article>
    );
}

// كارت رمادي بيلمع وقت التحميل
export function DesignCardSkeleton() {
    return (
        <div className="dcard" aria-hidden="true">
            <div className="dcard-img shimmer" />
            <div className="dcard-body">
                <span className="sk-line shimmer" style={{ width: '35%' }} />
                <span className="sk-line shimmer" style={{ width: '70%', height: 18 }} />
                <span className="sk-line shimmer" style={{ width: '45%' }} />
                <div className="dcard-actions">
                    <span className="sk-btn shimmer" />
                    <span className="sk-btn shimmer" />
                </div>
            </div>
        </div>
    );
}