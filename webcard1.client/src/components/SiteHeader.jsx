import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, CircleHelp, House, LayoutGrid, Menu, Tag } from 'lucide-react';
import { InstagramIcon as Instagram } from './ui/brand-icons';
import { BRAND } from '../brand';
import { cn } from '../lib/utils';
import Logo from './Logo';
import CountryPicker from './CountryPicker';
import { Button } from './ui/button';
import { Sheet, SheetClose, SheetContent, SheetTrigger } from './ui/sheet';

const LINKS = [
    { to: '/', label: 'الرئيسية', icon: House },
    { to: '/designs', label: 'التصاميم', icon: LayoutGrid },
    { to: '/#pricing', label: 'الأسعار', icon: Tag },
    { to: '/#faq', label: 'أسئلة شائعة', icon: CircleHelp },
];

export default function SiteHeader() {
    const [scrolled, setScrolled] = useState(false);
    const { pathname, hash } = useLocation();
    const onDesigns = pathname === '/designs';
    const isActive = (to) => (to.includes('#') ? `${pathname}${hash}` === to : pathname === to && !hash);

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

                {/* روابط (كمبيوتر) */}
                <nav className="mx-auto hidden items-center gap-0.5 lg:flex" aria-label="القائمة">
                    {LINKS.map((l) => (
                        <Link key={l.to} to={l.to}
                            className={cn(
                                'rounded-full px-3.5 py-2 text-[15px] font-medium text-ink no-underline transition-colors hover:bg-[#f3ead9]',
                                isActive(l.to) && 'bg-navy text-white hover:bg-navy',
                            )}>
                            {l.label}
                        </Link>
                    ))}
                </nav>

                <div className="ms-auto flex items-center gap-1.5 sm:gap-2 lg:ms-0">
                    <CountryPicker />

                    {onDesigns ? (
                        <Button asChild variant="navy" size="sm" className="hidden sm:inline-flex">
                            <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
                                <Instagram aria-hidden="true" /> راسلنا
                            </a>
                        </Button>
                    ) : (
                        <Button asChild variant="navy" size="sm" className="hidden sm:inline-flex">
                            <Link to="/designs">تصفح التصاميم <ArrowLeft aria-hidden="true" /></Link>
                        </Button>
                    )}

                    {/* القائمة (موبايل وتابلت) */}
                    <Sheet>
                        <SheetTrigger asChild>
                            <Button variant="outline" size="icon" className="size-9 lg:hidden" aria-label="القائمة">
                                <Menu aria-hidden="true" />
                            </Button>
                        </SheetTrigger>
                        <SheetContent title="القائمة" dir="rtl">
                            {LINKS.map((l) => (
                                <SheetClose asChild key={l.to}>
                                    <Link to={l.to}
                                        className={cn(
                                            'flex items-center gap-3 rounded-xl px-3 py-3 text-base text-ink no-underline hover:bg-cream',
                                            isActive(l.to) && 'bg-cream-2 font-semibold text-gold-dark',
                                        )}>
                                        <l.icon className="size-5 text-gold-2" aria-hidden="true" />
                                        {l.label}
                                    </Link>
                                </SheetClose>
                            ))}
                            <Button asChild variant="navy" block className="mt-3">
                                <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
                                    <Instagram aria-hidden="true" /> راسلنا على إنستغرام
                                </a>
                            </Button>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>
        </header>
    );
}
