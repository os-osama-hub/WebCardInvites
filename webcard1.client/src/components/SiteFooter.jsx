import { Link } from 'react-router-dom';
import { BRAND } from '../brand';
import { waNumber } from '../api';
import { useSiteSettings } from '../useSiteSettings';
import Logo from './Logo';

function InstagramIcon() {
    return (
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" />
        </svg>
    );
}

function WhatsAppIcon() {
    return (
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z" />
        </svg>
    );
}

export default function SiteFooter() {
    const settings = useSiteSettings();
    const wa = waNumber(settings.BusinessWhatsApp);

    return (
        <footer className="ftr">
            <div className="ftr-inner">
                <div className="ftr-col ftr-brand">
                    <Logo variant="dark" />
                    <p>{BRAND.tagline}. صمّم دعوة مناسبتك وشاركها مع ضيوفك برابط واحد.</p>
                </div>

                <div className="ftr-col">
                    <h4>روابط سريعة</h4>
                    <Link to="/">الرئيسية</Link>
                    <Link to="/designs">التصاميم</Link>
                    <Link to="/#how">كيف بتشتغل</Link>
                    <Link to="/#pricing">الأسعار</Link>
                    <Link to="/#faq">أسئلة شائعة</Link>
                </div>

                <div className="ftr-col">
                    <h4>تواصل معنا</h4>
                    <a className="ftr-social" href={BRAND.instagram} target="_blank" rel="noopener noreferrer">
                        <InstagramIcon />
                        <span dir="ltr">{BRAND.name}</span>
                    </a>
                    {wa && (
                        <a className="ftr-social" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer">
                            <WhatsAppIcon />
                            <span>واتساب</span>
                        </a>
                    )}
                </div>
            </div>

            <div className="ftr-bottom">
                © {new Date().getFullYear()} {BRAND.name}. جميع الحقوق محفوظة.
            </div>
        </footer>
    );
}
