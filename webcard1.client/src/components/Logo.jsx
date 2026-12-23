import { Link } from 'react-router-dom';

// الشعار (صور من التصميم الأصلي):
// variant="header" ← الأفقي للهيدر · variant="dark" ← الكامل على كحلي للفوتر
export default function Logo({ variant = 'header' }) {
    if (variant === 'dark') {
        return (
            <Link to="/" className="logo logo-dark" aria-label="WebCard Invites">
                <img src="/brand/logo-full-dark.webp" alt="WebCard Invites" width="1000" height="706" loading="lazy" decoding="async" />
            </Link>
        );
    }

    return (
        <Link to="/" className="logo" aria-label="WebCard Invites">
            <img src="/brand/logo-header.webp" alt="WebCard Invites" width="759" height="200" decoding="async" />
        </Link>
    );
}
