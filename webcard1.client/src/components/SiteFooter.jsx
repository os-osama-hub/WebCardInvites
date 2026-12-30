import { Link } from 'react-router-dom';
import { CircleHelp, Heart, House, LayoutGrid, Tag } from 'lucide-react';
import { InstagramIcon as Instagram, WhatsAppIcon } from './ui/brand-icons';
import { BRAND } from '../brand';
import { waNumber } from '../api';
import { useSiteSettings } from '../useSiteSettings';
import Logo from './Logo';
import { Button } from './ui/button';

const LINKS = [
    { to: '/', label: 'الرئيسية', icon: House },
    { to: '/designs', label: 'التصاميم', icon: LayoutGrid },
    { to: '/#pricing', label: 'الأسعار', icon: Tag },
    { to: '/#faq', label: 'أسئلة شائعة', icon: CircleHelp },
];

const socialClass = 'inline-flex size-10 items-center justify-center rounded-full border border-gold/30 text-gold no-underline transition-colors hover:bg-gold/10';

export default function SiteFooter() {
    const settings = useSiteSettings();
    const wa = waNumber(settings.BusinessWhatsApp);

    return (
        <footer className="ftr">
            {/* شريط الطلب */}
            <div className="mx-auto w-[min(1200px,100%)] px-4 pt-6 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/25 bg-navy-soft p-5">
                    <div>
                        <b className="block text-lg font-semibold text-white">جاهز لدعوة مناسبتك؟</b>
                        <span className="text-sm text-mist">اختار تصميمك وابعتلنا، والباقي علينا.</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button asChild variant="gold">
                            <Link to="/designs"><LayoutGrid aria-hidden="true" /> شوف التصاميم</Link>
                        </Button>
                        <Button asChild variant="outline-gold">
                            <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
                                <Instagram aria-hidden="true" /> راسلنا
                            </a>
                        </Button>
                    </div>
                </div>
            </div>

            <div className="mx-auto grid w-[min(1200px,100%)] gap-8 px-5 py-9 sm:grid-cols-[1.4fr_1fr_1fr]">
                <div>
                    <Logo variant="dark" />
                    <p className="mt-3 text-sm leading-7 text-mist">{BRAND.tagline}. شاركها مع ضيوفك برابط واحد.</p>
                </div>

                <div>
                    <h4 className="mb-3 text-sm font-semibold text-gold">روابط سريعة</h4>
                    <ul className="m-0 list-none space-y-1 p-0">
                        {LINKS.map((l) => (
                            <li key={l.to}>
                                <Link to={l.to} className="flex items-center gap-2 py-1 text-[15px] text-[#d8d2c4] no-underline transition-colors hover:text-white">
                                    <l.icon className="size-4 text-steel" aria-hidden="true" /> {l.label}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                <div>
                    <h4 className="mb-3 text-sm font-semibold text-gold">تواصل معنا</h4>
                    <a href={BRAND.instagram} target="_blank" rel="noopener noreferrer" dir="ltr"
                        className="mb-3 inline-block text-[15px] text-[#d8d2c4] no-underline hover:text-white">
                        {BRAND.instagramHandle}
                    </a>
                    <div className="flex gap-2">
                        <a className={socialClass} href={BRAND.instagram} target="_blank" rel="noopener noreferrer" aria-label="إنستغرام">
                            <Instagram className="size-[18px]" aria-hidden="true" />
                        </a>
                        {wa && (
                            <a className={socialClass} href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" aria-label="واتساب">
                                <WhatsAppIcon className="size-[18px]" aria-hidden="true" />
                            </a>
                        )}
                    </div>
                </div>
            </div>

            <div className="border-t border-gold/20">
                <div className="mx-auto flex w-[min(1200px,100%)] flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-xs text-steel">
                    <span>© {new Date().getFullYear()} {BRAND.name}. جميع الحقوق محفوظة.</span>
                    <span className="inline-flex items-center gap-1">
                        صُنع بـ <Heart className="size-3.5 fill-gold text-gold" aria-hidden="true" /> في الأردن
                    </span>
                </div>
            </div>
        </footer>
    );
}
