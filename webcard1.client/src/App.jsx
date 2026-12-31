import { Navigate, Route, Routes } from 'react-router-dom';
import HomePage from './pages/HomePage';
import DesignsPage from './pages/DesignsPage';
import OrderPage from './pages/OrderPage';
import RequestPage from './pages/RequestPage';
import AdminRoot from './admin/AdminRoot';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import WhatsAppFab from './components/WhatsAppFab';
import ScrollManager from './components/ScrollManager';
import { Button } from './components/ui/button';

// روابط المحرر القديمة ← صفحة التصاميم (المحرر انلغى)
function OldDesignRedirect() {
    return <Navigate to="/designs" replace />;
}

function NotFound() {
    return (
        <div className="empty">
            <h2>الصفحة مش موجودة</h2>
            <Button asChild variant="outline"><a href="/">← الرئيسية</a></Button>
        </div>
    );
}

function CustomerSite() {
    return (
        <div className="app">
            <ScrollManager />
            <SiteHeader />

            <main className="site-main">
                <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/designs" element={<DesignsPage />} />
                    <Route path="/design/:id" element={<OldDesignRedirect />} />
                    <Route path="/design/:id/edit" element={<OldDesignRedirect />} />
                    <Route path="/order/:token" element={<OrderPage />} />
                    <Route path="/request" element={<RequestPage />} />
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </main>

            <SiteFooter />
            <WhatsAppFab />
        </div>
    );
}

export default function App() {
    return (
        <Routes>
            <Route path="/admin/*" element={<AdminRoot />} />
            <Route path="*" element={<CustomerSite />} />
        </Routes>
    );
}