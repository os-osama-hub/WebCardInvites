import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCurrency } from '../currency';

// علم صغير (صور، لأنه ويندوز ما بيعرض إيموجي الأعلام)
export function Flag({ code, size = 22 }) {
    if (!code || code === 'XX') return <span className="flag flag-globe" aria-hidden="true">🌍</span>;
    return (
        <img className="flag" src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
            width={size} height={Math.round(size * 0.72)} alt="" loading="lazy" />
    );
}

// القائمة بتنرسم بآخر الصفحة (Portal)، عشان الهيدر (فيه blur) ما يقصّها
export default function CountryPicker() {
    const { countries, currencies, country, currency, setCountry } = useCurrency();
    const [open, setOpen] = useState(false);
    const [pos, setPos] = useState(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);

    // مكان القائمة تحت الزر (على الكمبيوتر)
    useLayoutEffect(() => {
        if (!open || !btnRef.current) return;
        const place = () => {
            const r = btnRef.current.getBoundingClientRect();
            setPos({ top: r.bottom + 8, left: Math.max(8, r.left) });
        };
        place();
        window.addEventListener('resize', place);
        window.addEventListener('scroll', place, { passive: true });
        return () => {
            window.removeEventListener('resize', place);
            window.removeEventListener('scroll', place);
        };
    }, [open]);

    // إغلاق بالضغط برا أو بـ Esc
    useEffect(() => {
        if (!open) return;
        const onDoc = (e) => {
            if (btnRef.current?.contains(e.target) || menuRef.current?.contains(e.target)) return;
            setOpen(false);
        };
        const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('mousedown', onDoc);
        document.addEventListener('touchstart', onDoc);
        window.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('mousedown', onDoc);
            document.removeEventListener('touchstart', onDoc);
            window.removeEventListener('keydown', onKey);
        };
    }, [open]);

    if (!countries.length) return null;

    const symbolOf = (c) => currencies.find((x) => x.currencyCode === c.countryCurrencyCode)?.currencySymbolAr ?? '';

    return (
        <div className="cpick">
            <button ref={btnRef} type="button" className="cpick-btn" aria-expanded={open} aria-label="اختار دولتك"
                onClick={() => setOpen((o) => !o)}>
                <Flag code={country?.countryCode} />
                {/* اسم العملة كامل (دينار أردني، درهم إماراتي...) + سهم، عشان يبيّن إنه بيتغيّر */}
                <span className="cpick-cur">{currency.currencyNameAr || currency.currencySymbolAr}</span>
                <svg className="cpick-caret" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
                    <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
            </button>

            {open && createPortal(
                <>
                    <div className="cpick-backdrop" onClick={() => setOpen(false)} />
                    <div ref={menuRef} className="cpick-menu" role="listbox"
                        style={pos ? { top: pos.top, left: pos.left } : undefined}>
                        <div className="cpick-head">
                            <p className="cpick-title">من وين بتطلب؟</p>
                            <button type="button" className="cpick-close" onClick={() => setOpen(false)} aria-label="إغلاق">✕</button>
                        </div>
                        <div className="cpick-list">
                            {countries.map((c) => (
                                <button type="button" key={c.countryCode} role="option"
                                    aria-selected={c.countryCode === country?.countryCode}
                                    className={c.countryCode === country?.countryCode ? 'cpick-item on' : 'cpick-item'}
                                    onClick={() => { setCountry(c.countryCode); setOpen(false); }}>
                                    <Flag code={c.countryCode} />
                                    <span className="cpick-name">{c.countryNameAr}</span>
                                    <small>{symbolOf(c)}</small>
                                </button>
                            ))}
                        </div>
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}
