import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Logo from './Logo';
import CountryPicker from './CountryPicker';

export default function SiteHeader() {
    const [scrolled, setScrolled] = useState(false);
    const { pathname } = useLocation();
    const onDesigns = pathname === '/designs';

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    return (
        <header className={scrolled ? 'hdr scrolled' : 'hdr'}>
            <div className="hdr-inner">
                <Logo />
                <div className="hdr-actions">
                    <CountryPicker />
                    {onDesigns ? (
                        <Link to="/" className="hdr-cta ghost">
                            <span aria-hidden="true">→ </span>
                            <span className="cta-long">الصفحة الرئيسية</span>
                            <span className="cta-short">الرئيسية</span>
                        </Link>
                    ) : (
                        <Link to="/designs" className="hdr-cta">
                            <span className="cta-long">تصفح التصاميم</span>
                            <span className="cta-short">التصاميم</span>
                            <span aria-hidden="true"> ←</span>
                        </Link>
                    )}
                </div>
            </div>
        </header>
    );
}