// ============================================================
// صورة معاينة الواتساب الخاصة بكل دعوة (أسماء العرسان + التاريخ)
// بترسم بالمتصفح على خلفية التصميم (assets/og-bg.jpg) حسب assets/og.json،
// لأنه المتصفح بيكتب العربي متصل ومزبوط بخط التصميم نفسه.
// إذا التصميم ما إله og.json أو صار أي خطأ ← بنرجّع null والطلب بيكمل عادي.
// ============================================================
import { api } from './api';

const W = 1200;
const H = 630;

const DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['كانون الثاني', 'شباط', 'آذار', 'نيسان', 'أيار', 'حزيران', 'تموز', 'آب', 'أيلول', 'تشرين الأول', 'تشرين الثاني', 'كانون الأول'];

// أرقام الدعوات بتضل ١٢٣
const ar = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);

// القيم المتاحة بالنصوص: كل خانات الزبون + خانات التاريخ
function tokens(values, eventDate) {
    const t = { ...values };
    if (eventDate) {
        const [y, m, d] = eventDate.split('-').map(Number);
        const date = new Date(y, m - 1, d);
        t.EventDayName = DAYS[date.getDay()];
        t.EventDay = ar(d);
        t.EventMonthName = MONTHS[m - 1];
        t.EventYear = ar(y);
        t.EventDateNumeric = `${ar(d)} / ${ar(m)} / ${ar(y)}`;
        t.ClassYear = String(y);                       // "Class of 2026" بالأرقام الإنجليزية
    }
    return t;
}

const fill = (text, t) => text.replace(/\{\{(\w+)\}\}/g, (_, k) => (t[k] ?? '').trim()).replace(/\s+/g, ' ').trim();

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
    });
}

// تحميل خط التصميم (Google Fonts أو ملف بالتصميم) قبل الرسم
async function loadFont(cfg, base, texts) {
    if (!cfg.font) return;
    if (cfg.fontCss && !document.querySelector(`link[data-og-font="${cfg.font}"]`)) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = cfg.fontCss;
        link.dataset.ogFont = cfg.font;
        document.head.appendChild(link);
        await new Promise((r) => { link.onload = r; link.onerror = r; setTimeout(r, 4000); });
    }
    if (cfg.fontFile) {
        const face = new FontFace(cfg.font, `url(${base}${cfg.fontFile})`);
        document.fonts.add(await face.load());
    }
    // كل خط مستعمل بالأسطر (ممكن سطر الأسماء بخط والباقي بخط ثاني)
    const wanted = new Set((cfg.lines ?? []).map((l) => `${l.weight ?? cfg.weight ?? 400} 40px "${l.font ?? cfg.font}"`));
    await Promise.race([
        Promise.all([...wanted].map((f) => document.fonts.load(f, texts.join(' ')))),
        new Promise((r) => setTimeout(r, 4000)),
    ]);
}

// الرسم
export async function renderOg(og, values, eventDate) {
    const cfg = og.config;
    const t = tokens(values, eventDate);
    const lines = (cfg.lines ?? []).map((l) => ({ ...l, value: fill(l.text ?? '', t) })).filter((l) => l.value);
    if (!lines.length) return null;

    await loadFont(cfg, og.base, lines.map((l) => l.value));
    const bg = await loadImage(og.background);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bg, 0, 0, W, H);
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const l of lines) {
        const weight = l.weight ?? cfg.weight ?? 400;
        const family = `"${l.font ?? cfg.font ?? 'serif'}", serif`;
        let size = l.size ?? 40;
        const maxWidth = l.maxWidth ?? W - 160;
        const x = l.x ?? W / 2;

        // تصغير الخط إذا الاسم طويل
        ctx.font = `${weight} ${size}px ${family}`;
        while (ctx.measureText(l.value).width > maxWidth && size > 14) {
            size -= 2;
            ctx.font = `${weight} ${size}px ${family}`;
        }

        // ظل خفيف (زي اللمعة البيضا تحت الأسماء)
        if (l.glow) {
            ctx.shadowColor = l.glow;
            ctx.shadowBlur = l.glowBlur ?? 4;
            ctx.shadowOffsetY = l.glowOffset ?? 3;
        }
        ctx.fillStyle = l.color ?? cfg.color ?? '#333';
        ctx.fillText(l.value, x, l.y);
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // خطين فوق وتحت السطر (زي التاريخ)
        if (l.rules) {
            const half = l.rules / 2;
            const gap = l.rulesGap ?? size * 1.1;
            ctx.strokeStyle = l.rulesColor ?? cfg.rulesColor ?? l.color ?? cfg.color ?? '#333';
            ctx.globalAlpha = l.rulesOpacity ?? 0.5;
            ctx.lineWidth = 1.5;
            for (const dy of [-gap, gap]) {
                ctx.beginPath();
                ctx.moveTo(x - half, l.y + dy);
                ctx.lineTo(x + half, l.y + dy);
                ctx.stroke();
            }
            ctx.globalAlpha = 1;
        }
    }

    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
}

// الرسم + الرفع ← بيرجع مسار الصورة (/uploads/...jpg) أو null
export async function makeOgImage(templateId, values, eventDate) {
    try {
        const og = await api.templateOg(templateId);
        if (!og?.config) return null;
        const blob = await renderOg(og, values, eventDate);
        if (!blob) return null;
        const r = await api.upload(new File([blob], 'og.jpg', { type: 'image/jpeg' }), 'image');
        return r.uploadUrl?.endsWith('.jpg') ? r.uploadUrl : null;
    } catch {
        return null; // المعاينة مش ضرورية، الطلب بيكمل
    }
}
