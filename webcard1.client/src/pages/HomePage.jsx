import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, toArabicNumber } from '../api';
import { useCurrency } from '../currency';
import { useSiteSettings } from '../useSiteSettings';
import DesignCard, { DesignCardSkeleton } from '../components/DesignCard';

const FEATURES = [
    { icon: '🔗', title: 'رابط واحد للكل', text: 'بتبعته على الواتساب أو الإنستغرام لكل ضيوفك بثواني، وصورة الدعوة على الواتساب بتطلع مكتوب عليها أسماءكم.' },
    { icon: '📍', title: 'موقع القاعة', text: 'زر بيفتح الخريطة مباشرة، فما حدا بيضيع الطريق.' },
    { icon: '⏳', title: 'عدّاد تنازلي', text: 'بيعدّ الأيام والساعات لحد يوم المناسبة.' },
    { icon: '🎵', title: 'مقطع صوتي خاص', text: 'المقطع الصوتي اللي بتختاروه بيشتغل أول ما تنفتح الدعوة.' },
    { icon: '✅', title: 'تأكيد الحضور', text: 'برابط خاص إلك بتشوف أسماء كل اللي جايين وكم شخص مع كل واحد، والعدد الكلي جاهز قدامك.' },
    { icon: '💌', title: 'تهاني الضيوف', text: 'رسائل تهنئة تذكارية من ضيوفك، بتضل محفوظة إلك وبتقرأها وقت ما بدك.' },
];

const INCLUDED = [
    'أسماء العرسان والأهل',
    'التاريخ والوقت مع عدّاد تنازلي',
    'القاعة وموقعها على الخريطة',
    'برنامج الحفل',
    'آية أو دعاء من اختياركم',
    'مقطع صوتي',
];

function HeroPhone({ t, index }) {
    const [loaded, setLoaded] = useState(false);
    return (
        <div className={`mock-phone p${index + 1}${loaded ? '' : ' shimmer'}`}>
            {t && (
                <img src={t.templatePreviewImageUrl} alt={t.templateName} decoding="async"
                    className={loaded ? 'loaded' : ''} onLoad={() => setLoaded(true)} />
            )}
        </div>
    );
}

export default function HomePage() {
    const settings = useSiteSettings();
    const { money } = useCurrency();
    const hours = settings.DeliveryHours || '12';

    const [templates, setTemplates] = useState(null); // null = لسا بيتحمّل
    const [pricing, setPricing] = useState(null);
    const [categories, setCategories] = useState([]);
    const [home, setHome] = useState({ hero: [], featured: [] }); // اختيار الأدمن

    useEffect(() => {
        api.templates().then(setTemplates).catch(() => setTemplates([]));
        api.categories().then(setCategories).catch(() => { });
        api.pricing().then(setPricing).catch(() => { });
        api.homeDesigns().then(setHome).catch(() => { });
    }, []);

    const loading = templates === null;
    // اختيار الأدمن أول، والباقي بيتعبى من الأحدث
    const pick = (ids, count) => {
        const list = templates ?? [];
        const chosen = ids.map((id) => list.find((t) => t.templateId === id)).filter(Boolean);
        const rest = list.filter((t) => !chosen.includes(t));
        return [...chosen, ...rest].slice(0, count);
    };
    const hero = pick(home.hero ?? [], 2);
    const featured = pick(home.featured ?? [], 4);
    const addons = pricing?.pricingFeatures.filter((f) => f.featureIsPaid) ?? [];
    const notes = pricing?.pricingFeatures.filter((f) => !f.featureIsPaid) ?? [];
    const pkg = pricing?.pricingPackages[0];

    const FAQ = [
        ['كم بتاخذ الدعوة وقت لتجهز؟', `خلال ${toArabicNumber(hours)} ساعة كحد أقصى من تأكيد الدفع، وغالباً أسرع.`],
        ['كيف بشارك الدعوة مع الضيوف؟', 'بتنسخ الرابط وبتبعته على الواتساب أو أي مكان، وبينفتح من أي تلفون بدون ما ينزّلوا تطبيق.'],
        ['بقدر أشوف الدعوة قبل ما أدفع؟', 'آه، بعد ما تعبّي بياناتك بتشوف دعوتك كاملة بأسمائكم قبل الدفع.'],
        ['كيف بدفع؟', 'داخل الأردن عن طريق CliQ، ومن برا الأردن بحوالة مالية (ويسترن يونيون أو أي شركة تحويل). وبعد التحويل بترفع صورة الإيصال من الموقع.'],
        ['إذا لقيت غلط بعد ما استلمت الدعوة؟', 'تواصل معنا على الواتساب وبنعدّله إلك.'],
        ['كيف بعرف مين أكّد حضوره؟', 'مع إضافة "تأكيد الحضور"، كل ضيف بيأكد حضوره من الدعوة. الأسماء والعدد الكلي بيوصلوك أول بأول على صفحة طلبك الخاصة.'],
        ['وين بتوصلني التهاني؟', 'مع إضافة "التهاني"، الضيوف بيكتبوا تهانيهم على الدعوة، وبتوصلك كلها على صفحة طلبك الخاصة.'],
    ];

    return (
        <div className="home">
            {/* ===== الترحيب ===== */}
            <section className="hero2">
                <div className="hero2-text">
                    <span className="kicker">دعوات إلكترونية بلمسة فخمة</span>
                    <h1>دعوتك بصفحة أنيقة، بتوصل لكل ضيوفك برابط</h1>
                    <p>
                        صمّم دعوة عرسك أو خطوبتك أو تخرجك على موقع خاص فيك: مقطع صوتي، وعدّاد للموعد،
                        وموقع القاعة، وتأكيد حضور. وكله من تلفونك.
                    </p>
                    <div className="hero2-btns">
                        <Link to="/designs" className="btn-primary">تصفح التصاميم</Link>
                        <Link to="/#about" className="btn-outline">شو هي الدعوة الإلكترونية؟</Link>
                    </div>
                </div>

                {(loading || featured.length > 0) && (
                    <div className="hero2-visual">
                        {[0, 1].map((i) => <HeroPhone key={i} index={i} t={hero[i]} />)}
                    </div>
                )}
            </section>

            {/* ===== شو هي ===== */}
            <section className="sec" id="about">
                <div className="sec-head">
                    <span className="kicker">بدل الكرت الورقي</span>
                    <h2>شو هي الدعوة الإلكترونية؟</h2>
                    <p>
                        صفحة أنيقة على رابط خاص فيك، بتنفتح من أي تلفون وفيها كل تفاصيل مناسبتك.
                        بتبعتها على الواتساب بثواني، بدون طباعة ولا توزيع.
                    </p>
                </div>
                <div className="feat-grid">
                    {FEATURES.map((f) => (
                        <div className="feat" key={f.title}>
                            <span className="feat-icon">{f.icon}</span>
                            <h3>{f.title}</h3>
                            <p>{f.text}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* ===== كيف بتشتغل ===== */}
            <section className="sec alt" id="how">
                <div className="sec-head">
                    <span className="kicker">3 خطوات بس</span>
                    <h2>كيف بتشتغل؟</h2>
                </div>
                <ol className="steps">
                    <li>
                        <span className="step-n">1</span>
                        <h3>اختار التصميم</h3>
                        <p>تصفّح التصاميم وشوف معاينة كل واحد قبل ما تختار.</p>
                    </li>
                    <li>
                        <span className="step-n">2</span>
                        <h3>عبّي بياناتك</h3>
                        <p>الأسماء والموعد والقاعة، وشوف دعوتك كاملة قبل الدفع.</p>
                    </li>
                    <li>
                        <span className="step-n">3</span>
                        <h3>ادفع واستلم الرابط</h3>
                        <p>حوّل المبلغ وارفع الإيصال، وبيوصلك رابط دعوتك على الواتساب خلال {toArabicNumber(hours)} ساعة.</p>
                    </li>
                </ol>
            </section>

            {/* ===== تصاميم مختارة ===== */}
            {(loading || featured.length > 0) && (
                <section className="sec" id="featured">
                    <div className="sec-head">
                        <span className="kicker">من أحدث تصاميمنا</span>
                        <h2>تصاميم مختارة</h2>
                    </div>

                    {/* الأقسام: بتطلع إذا في أكثر من قسم فيه تصاميم */}
                    {categories.length > 1 && (
                        <div className="home-cats">
                            <span>اختار مناسبتك:</span>
                            {categories.map((c) => (
                                <Link key={c.categoryId} to={`/designs?cat=${c.categoryId}`} className="chip">
                                    {c.categoryName}
                                </Link>
                            ))}
                        </div>
                    )}

                    <div className="dgrid">
                        {loading
                            ? Array.from({ length: 4 }, (_, i) => <DesignCardSkeleton key={i} />)
                            : featured.map((t) => <DesignCard key={t.templateId} t={t} />)}
                    </div>
                    <div className="center-btn">
                        <Link to="/designs" className="btn-outline">شوف كل التصاميم ←</Link>
                    </div>
                </section>
            )}

            {/* ===== الأسعار ===== */}
            <section className="sec alt" id="pricing">
                <div className="sec-head">
                    <span className="kicker">أسعار واضحة، بدون مفاجآت</span>
                    <h2>الأسعار</h2>
                </div>

                {pricing ? (
                    <div className="price-grid">
                        <div className="pcard">
                            <h3>الدعوة الأساسية</h3>
                            <p className="pcard-price">{money(pricing.pricingBasePrice)}</p>
                            <ul className="included">
                                {INCLUDED.map((x) => <li key={x}>{x}</li>)}
                            </ul>
                        </div>

                        {pkg && (
                            <div className="pcard featured">
                                <span className="pcard-badge">⭐ الأكثر طلباً</span>
                                <h3>{pkg.packageNameAr}</h3>
                                <p className="pcard-price">
                                    {pkg.packageOldPrice && <s>{money(pkg.packageOldPrice)}</s>}
                                    {money(pkg.packagePrice)}
                                </p>
                                <p className="pcard-desc">{pkg.packageDescription}</p>
                                <Link to="/designs" className="btn-primary">اختار تصميمك</Link>
                            </div>
                        )}

                        <div className="pcard">
                            <h3>الإضافات</h3>
                            <ul className="price-list plain">
                                {addons.map((f) => (
                                    <li key={f.featureKey}><span>{f.featureNameAr}</span><b>+{money(f.featurePrice)}</b></li>
                                ))}
                                {notes.map((f) => (
                                    <li key={f.featureKey}><span>{f.featureNameAr}</span><b className="free">مجاناً</b></li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ) : (
                    <div className="price-grid">
                        {[0, 1, 2].map((i) => <div key={i} className="pcard shimmer sk-pcard" />)}
                    </div>
                )}
            </section>

            {/* ===== أسئلة شائعة ===== */}
            <section className="sec" id="faq">
                <div className="sec-head">
                    <h2>أسئلة شائعة</h2>
                </div>
                <div className="faq">
                    {FAQ.map(([q, a]) => (
                        <details key={q}>
                            <summary>{q}</summary>
                            <p>{a}</p>
                        </details>
                    ))}
                </div>
            </section>

            {/* ===== دعوة للطلب ===== */}
            <section className="cta-band">
                <h2>جاهز تبلش دعوتك؟</h2>
                <p>اختار تصميمك وعبّي بياناتك بدقائق.</p>
                <Link to="/designs" className="btn-light">صمّم دعوتك هلأ</Link>
            </section>
        </div>
    );
}