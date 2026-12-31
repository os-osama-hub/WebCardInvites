import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarClock, Check, ChevronDown, Link2, MapPin, MessageCircleHeart, Music, UsersRound } from 'lucide-react';
import { api, toArabicNumber } from '../api';
import { useCurrency } from '../currency';
import { useSiteSettings } from '../useSiteSettings';
import { cn } from '../lib/utils';
import DesignCard, { DesignCardSkeleton } from '../components/DesignCard';
import { Button } from '../components/ui/button';

const FEATURES = [
    { icon: Link2, title: 'رابط واحد للكل', text: 'بتبعته على الواتساب أو الإنستغرام لكل ضيوفك، وصورة الرابط بتطلع بأسمائكم.' },
    { icon: MapPin, title: 'موقع القاعة', text: 'زر بيفتح الخريطة مباشرة، فما حدا بيضيع الطريق.' },
    { icon: CalendarClock, title: 'عدّاد تنازلي', text: 'بيعدّ الأيام والساعات لحد يوم المناسبة.' },
    { icon: Music, title: 'مقطع صوتي خاص', text: 'المقطع اللي بتختاروه بيشتغل أول ما تنفتح الدعوة.' },
    { icon: UsersRound, title: 'تأكيد الحضور', text: 'برابط خاص إلك بتشوف أسماء اللي جايين وعددهم الكلي.' },
    { icon: MessageCircleHeart, title: 'تهاني الضيوف', text: 'رسائل تهنئة من ضيوفك، محفوظة إلك وبتقرأها وقت ما بدك.' },
];

const INCLUDED = [
    'أسماء العرسان والأهل',
    'التاريخ والوقت مع عدّاد تنازلي',
    'القاعة وموقعها على الخريطة',
    'برنامج الحفل',
    'آية أو دعاء من اختياركم',
    'مقطع صوتي',
];

// عنوان القسم: سطر صغير رمادي فوق، والعنوان هو الأبرز
function SectionHead({ kicker, title, text }) {
    return (
        <div className="mb-8 max-w-2xl">
            {kicker && <p className="mb-2 text-small text-text-muted">{kicker}</p>}
            <h2 className="m-0 font-heading text-title font-bold text-navy sm:text-display">{title}</h2>
            {text && <p className="mb-0 mt-2 text-body text-text-muted">{text}</p>}
        </div>
    );
}

function Section({ id, className, children }) {
    return (
        <section id={id} className={cn('scroll-mt-20 py-12 sm:py-16', className)}>
            <div className="mx-auto w-[min(1120px,100%)] px-4 sm:px-6">{children}</div>
        </section>
    );
}

function HeroPhone({ t, className }) {
    const [loaded, setLoaded] = useState(false);
    return (
        <div className={cn('aspect-[9/16] overflow-hidden rounded-card border-4 border-navy bg-cream', !loaded && 'animate-pulse', className)}>
            {t && (
                <img src={t.templatePreviewImageUrl} alt={t.templateName} decoding="async" onLoad={() => setLoaded(true)}
                    className={cn('size-full object-cover transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0')} />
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

    const FAQ = [
        ['كم بتاخذ الدعوة وقت لتجهز؟', `خلال ${toArabicNumber(hours)} ساعة كحد أقصى من تأكيد الدفع، وغالباً أسرع.`],
        ['كيف بشارك الدعوة مع الضيوف؟', 'بتنسخ الرابط وبتبعته على الواتساب أو أي مكان، وبينفتح من أي تلفون بدون ما ينزّلوا تطبيق.'],
        ['كيف بطلب دعوتي؟', 'اختار التصميم اللي عجبك واضغط "اختار"، وابعتلنا الرسالة على إنستغرام، وبنكمّل معك التفاصيل.'],
        ['كيف بدفع؟', 'داخل الأردن عن طريق CliQ، ومن برا الأردن بحوالة مالية (ويسترن يونيون أو أي شركة تحويل).'],
        ['إذا لقيت غلط بعد ما استلمت الدعوة؟', 'تواصل معنا على إنستغرام وبنعدّله إلك.'],
        ['كيف بعرف مين أكّد حضوره؟', 'مع إضافة "تأكيد الحضور"، كل ضيف بيأكد حضوره من الدعوة، والأسماء والعدد الكلي بيوصلوك على صفحتك الخاصة.'],
        ['وين بتوصلني التهاني؟', 'مع إضافة "التهاني"، الضيوف بيكتبوا تهانيهم على الدعوة، وبتوصلك كلها على صفحتك الخاصة.'],
    ];

    const STEPS = [
        ['اختار التصميم', 'تصفّح التصاميم وشوف معاينة كل واحد قبل ما تختار.'],
        ['ابعتلنا على إنستغرام', 'اضغط "اختار" وابعتلنا الرسالة، وبناخذ منك الأسماء والموعد والقاعة.'],
        ['ادفع واستلم الرابط', `حوّل المبلغ، وبيوصلك رابط دعوتك على الواتساب خلال ${toArabicNumber(hours)} ساعة.`],
    ];

    return (
        <div className="bg-bg font-body text-text">
            {/* ===== الترحيب: زر رئيسي واحد ===== */}
            <Section className="pt-8 sm:pt-16">
                <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
                    <div>
                        <p className="mb-2 text-small text-text-muted">دعوات إلكترونية بلمسة فخمة</p>
                        <h1 className="m-0 font-heading text-display font-bold text-navy sm:text-[40px] sm:leading-[1.4]">
                            دعوتك بصفحة أنيقة، بتوصل لكل ضيوفك برابط
                        </h1>
                        <p className="mb-8 mt-4 max-w-xl text-body text-text-muted">
                            دعوة لعرسك أو خطوبتك أو تخرجك على رابط خاص فيك: مقطع صوتي، وعدّاد للموعد،
                            وموقع القاعة، وتأكيد حضور. وكله بينفتح من التلفون.
                        </p>
                        <div className="flex flex-wrap items-center gap-4">
                            <Button asChild size="lg"><Link to="/designs">تصفح التصاميم <ArrowLeft aria-hidden="true" /></Link></Button>
                            <Button asChild variant="link"><Link to="/#about">شو هي الدعوة الإلكترونية؟</Link></Button>
                        </div>
                    </div>

                    {(loading || hero.length > 0) && (
                        <div className="mx-auto flex w-full max-w-sm items-end justify-center gap-4" aria-hidden="true">
                            <HeroPhone t={hero[1]} className="w-[42%]" />
                            <HeroPhone t={hero[0]} className="mb-8 w-[48%]" />
                        </div>
                    )}
                </div>
            </Section>

            {/* ===== شو هي ===== */}
            <Section id="about">
                <SectionHead kicker="بدل الكرت الورقي" title="شو هي الدعوة الإلكترونية؟"
                    text="صفحة أنيقة على رابط خاص فيك، بتنفتح من أي تلفون وفيها كل تفاصيل مناسبتك." />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {FEATURES.map((f) => (
                        <div key={f.title} className="flex gap-4 rounded-card border border-line bg-surface p-6">
                            <span className="flex size-12 shrink-0 items-center justify-center rounded-control bg-bg text-gold-dark">
                                <f.icon className="size-6" strokeWidth={1.75} aria-hidden="true" />
                            </span>
                            <div>
                                <h3 className="m-0 text-body font-semibold text-text">{f.title}</h3>
                                <p className="mb-0 mt-1 text-small text-text-muted">{f.text}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </Section>

            {/* ===== كيف بتشتغل ===== */}
            <Section id="how">
                <SectionHead kicker="3 خطوات بس" title="كيف بتشتغل؟" />
                <ol className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
                    {STEPS.map(([title, text], i) => (
                        <li key={title} className="rounded-card border border-line bg-surface p-6">
                            <span className="mb-4 flex size-8 items-center justify-center rounded-full bg-navy text-small font-semibold text-white">
                                {toArabicNumber(i + 1)}
                            </span>
                            <h3 className="m-0 text-section font-semibold text-text">{title}</h3>
                            <p className="mb-0 mt-1 text-small text-text-muted">{text}</p>
                        </li>
                    ))}
                </ol>
            </Section>

            {/* ===== تصاميم مختارة ===== */}
            {(loading || featured.length > 0) && (
                <Section id="featured">
                    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                        <div>
                            <p className="mb-2 text-small text-text-muted">من أحدث تصاميمنا</p>
                            <h2 className="m-0 font-heading text-title font-bold text-navy sm:text-display">تصاميم مختارة</h2>
                        </div>
                        <Button asChild variant="link"><Link to="/designs">كل التصاميم <ArrowLeft aria-hidden="true" /></Link></Button>
                    </div>

                    {/* الأقسام: بتطلع إذا في أكثر من قسم */}
                    {categories.length > 1 && (
                        <div className="mb-6 flex flex-wrap gap-2">
                            {categories.map((c) => (
                                <Button key={c.categoryId} asChild variant="outline" size="sm" className="rounded-full">
                                    <Link to={`/designs?cat=${c.categoryId}`}>{c.categoryName}</Link>
                                </Button>
                            ))}
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        {loading
                            ? Array.from({ length: 4 }, (_, i) => <DesignCardSkeleton key={i} />)
                            : featured.map((t) => <DesignCard key={t.templateId} t={t} />)}
                    </div>
                </Section>
            )}

            {/* ===== الأسعار: السعر الأساسي هو الأبرز (كرت غامق واحد) ===== */}
            <Section id="pricing">
                <SectionHead kicker="أسعار واضحة، بدون مفاجآت" title="الأسعار" />
                {pricing ? (
                    <div className="grid gap-4 md:grid-cols-2">
                        <div className="rounded-card bg-navy p-6 text-white sm:p-8">
                            <p className="m-0 text-small text-mist">الدعوة الأساسية</p>
                            <p className="m-0 text-display font-bold">{money(pricing.pricingBasePrice)}</p>
                            <ul className="mb-0 mt-6 list-none space-y-2 p-0">
                                {INCLUDED.map((x) => (
                                    <li key={x} className="flex items-center gap-2 text-body">
                                        <Check className="size-5 shrink-0 text-gold" aria-hidden="true" /> {x}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="rounded-card border border-line bg-surface p-6 sm:p-8">
                            <h3 className="m-0 text-section font-semibold text-text">الإضافات</h3>
                            <p className="mb-4 mt-1 text-small text-text-muted">اختياري، بتضيفها على أي تصميم.</p>
                            <ul className="m-0 list-none p-0">
                                {addons.map((f) => (
                                    <li key={f.featureKey} className="flex items-center justify-between border-b border-line py-4 text-body last:border-0">
                                        <span>{f.featureNameAr}</span>
                                        <b className="font-semibold">+{money(f.featurePrice)}</b>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {[0, 1].map((i) => <div key={i} className="h-80 animate-pulse rounded-card bg-surface" />)}
                    </div>
                )}
            </Section>

            {/* ===== أسئلة شائعة ===== */}
            <Section id="faq">
                <SectionHead title="أسئلة شائعة" />
                <div className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                    {FAQ.map(([q, a]) => (
                        <details key={q} className="group">
                            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 py-4 text-body font-semibold text-text [&::-webkit-details-marker]:hidden">
                                {q}
                                <ChevronDown className="size-5 shrink-0 text-text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
                            </summary>
                            <p className="m-0 px-6 pb-6 text-body text-text-muted">{a}</p>
                        </details>
                    ))}
                </div>
            </Section>
        </div>
    );
}
