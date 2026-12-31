import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import Logo from './Logo';
import CountryPicker from './CountryPicker';
import { Button } from './ui/button';

// الهيدر: اللوغو + العملة + زر واحد (بدون منيو)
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
            <div className="mx-auto flex w-[min(1200px,100%)] items-center gap-2 px-3 py-2.5 sm:gap-3 sm:px-5">
                <Logo />

                <div className="ms-auto flex items-center gap-1.5 sm:gap-2">
                    <CountryPicker />

                    {onDesigns ? (
                        <Button asChild variant="outline" size="sm">
                            <Link to="/">
                                <ArrowRight aria-hidden="true" />
                                <span className="hidden sm:inline">الصفحة الرئيسية</span>
                                <span className="sm:hidden">الرئيسية</span>
                            </Link>
                        </Button>
                    ) : (
                        <Button asChild variant="outline" size="sm">
                            <Link to="/designs">
                                <span className="hidden sm:inline">تصفح التصاميم</span>
                                <span className="sm:hidden">التصاميم</span>
                                <ArrowLeft aria-hidden="true" />
                            </Link>
                        </Button>
                    )}
                </div>
            </div>
        </header>
    );
}
