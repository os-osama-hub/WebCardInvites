import { useEffect, useRef, useState } from 'react';
import { useCurrency } from '../currency';
import { BRAND } from '../brand';
import { copyText } from '../copyText';

// رابط المحادثة المباشرة على إنستغرام (إنستغرام ما بيسمح نعبّي الرسالة، فبننسخها للزبون)
const IG_DM = `https://ig.me/m/${BRAND.instagramHandle.replace('@', '')}`;

// نافذة "اختار": الرسالة جاهزة ومنسوخة، وزر بيفتح إنستغرام
function ChooseModal({ name, onClose }) {
    const message = `مرحبا، عجبني تصميم "${name}" وبدي أطلبه 🤍`;
    const [copied, setCopied] = useState(null); // null = لسا، true = انسخت، false = ما زبط

    // ننسخ الرسالة مرة وحدة لما تنفتح النافذة
    useEffect(() => {
        copyText(message).then(setCopied);
    }, [message]);

    useEffect(() => {
        const onKey = (e) => e.key === 'Escape' && onClose();
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [onClose]);

    return (
        <div className="cm-backdrop" onClick={onClose}>
            <div className="cm-box choose-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
                <h3>{copied === false ? 'انسخ الرسالة وابعتلنا ياها 🤍' : 'انسخنا الرسالة ✓'}</h3>
                <p className="hint">ابعتلنا ياها على إنستغرام وبنكمّل معك تفاصيل دعوتك.</p>
                <div className="choose-msg">
                    <span>{message}</span>
                    <button type="button" className="copy-btn" onClick={() => copyText(message).then(setCopied)}>
                        {copied ? '✓ منسوخة' : 'نسخ'}
                    </button>
                </div>
                <div className="cm-btns">
                    <button type="button" className="btn-outline" onClick={onClose}>رجوع</button>
                    <a className="btn-primary choose-ig" href={IG_DM} target="_blank" rel="noopener noreferrer" onClick={onClose}>
                        افتح إنستغرام
                    </a>
                </div>
            </div>
        </div>
    );
}

export default function DesignCard({ t }) {
    const { money } = useCurrency();
    const previewUrl = `/preview/${t.templateId}`;
    const imgRef = useRef(null);
    const [loaded, setLoaded] = useState(false);
    const [choosing, setChoosing] = useState(false);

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
                    <button type="button" className="dbtn" onClick={() => setChoosing(true)}>اختار</button>
                </div>
            </div>
            {choosing && <ChooseModal name={t.templateName} onClose={() => setChoosing(false)} />}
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