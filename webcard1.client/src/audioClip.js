// ============================================================
// تطليع مقطع صوتي (دقيقة ونص) من فيديو أو ملف صوت، على تلفون الزبون
//
// الفيديوهات (mp4 / mov / m4a): منقرأ من الملف بس أجزاء الصوت اللي
// بالمقطع المختار، فما بيفرق حجم الفيديو ولا طوله (حتى تسجيل شاشة ساعة).
// باقي الصيغ (mp3...): منفك الصوت كله إذا معقول، أو منقص جزء تقريبي من mp3.
// ============================================================

export const CLIP_SECONDS = 90;          // طول المقطع بالدعوة
const FADE_SECONDS = 1;                  // تلاشي بالبداية والنهاية
const KBPS = 128;
const FULL_DECODE_MAX_SECONDS = 12 * 60; // الفك الكامل (لغير الفيديو) لحد 12 دقيقة
const FULL_DECODE_MAX_BYTES = 120 * 1024 * 1024;

export class ClipError extends Error { }

// ===== قراءة بايتات من الملف بدون ما نحمّله كله =====
const readBytes = async (file, start, end) => new Uint8Array(await file.slice(start, end).arrayBuffer());
const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u64 = (b, o) => u32(b, o) * 4294967296 + u32(b, o + 4);
const typeAt = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

// ===== MP4 / MOV =====

// صناديق المستوى الأول بالملف (منقرأ الرأس بس ومنقفز عن الباقي)
async function findTopBox(file, wanted) {
    let pos = 0;
    for (let guard = 0; pos + 8 <= file.size && guard < 10000; guard++) {
        const h = await readBytes(file, pos, Math.min(file.size, pos + 16));
        let size = u32(h, 0);
        const type = typeAt(h, 4);
        let header = 8;
        if (size === 1) { size = u64(h, 8); header = 16; }
        else if (size === 0) size = file.size - pos;
        if (size < header) return null;
        if (type === wanted) return { start: pos, size, header };
        pos += size;
    }
    return null;
}

function* boxes(b, start, end) {
    let p = start;
    while (p + 8 <= end) {
        let size = u32(b, p);
        const type = typeAt(b, p + 4);
        let header = 8;
        if (size === 1) { size = u64(b, p + 8); header = 16; }
        else if (size === 0) size = end - p;
        if (size < header || p + size > end) return;
        yield { type, start: p, body: p + header, end: p + size };
        p += size;
    }
}

const child = (b, box, type) => {
    for (const c of boxes(b, box.body, box.end)) if (c.type === type) return c;
    return null;
};

// إعدادات الـ AAC من صندوق esds
function parseEsds(b, start, end) {
    let p = start + 12; // رأس الصندوق + version/flags
    const desc = () => {
        const tag = b[p++];
        let len = 0;
        for (let i = 0; i < 4; i++) {
            const c = b[p++];
            len = (len << 7) | (c & 0x7f);
            if (!(c & 0x80)) break;
        }
        return { tag, len, body: p };
    };

    const es = desc();
    if (es.tag !== 0x03) return null;
    const flags = b[p + 2];
    p += 3;
    if (flags & 0x80) p += 2;
    if (flags & 0x40) p += 1 + b[p];
    if (flags & 0x20) p += 2;

    const dc = desc();
    if (dc.tag !== 0x04) return null;
    const oti = b[dc.body];
    if (![0x40, 0x66, 0x67, 0x68].includes(oti)) return null; // مش AAC
    p = dc.body + 13;

    const dsi = desc();
    if (dsi.tag !== 0x05 || dsi.body + dsi.len > end) return null;

    // AudioSpecificConfig
    let bit = dsi.body * 8;
    const read = (n) => {
        let v = 0;
        for (let i = 0; i < n; i++, bit++) v = (v << 1) | ((b[bit >> 3] >> (7 - (bit & 7))) & 1);
        return v;
    };
    let ot = read(5);
    if (ot === 31) ot = 32 + read(6);
    const fi = read(4);
    if (fi === 15) return null;
    const ch = read(4);
    if (ot === 5 || ot === 29) {                 // HE-AAC: منستعمل الأساس
        if (read(4) === 15) read(24);
        ot = read(5);
    }
    if (ot < 1 || ot > 4 || ch < 1 || ch > 7) return null;
    return { profile: ot - 1, freqIndex: fi, channels: ch };
}

// جدول عينات الصوت: وين كل قطعة بالملف ووقتها
async function parseMp4(file) {
    const moovBox = await findTopBox(file, 'moov');
    if (!moovBox || moovBox.size > 80 * 1024 * 1024) return null;
    const b = await readBytes(file, moovBox.start, moovBox.start + moovBox.size);
    const moov = { body: moovBox.header, end: b.length };

    for (const trak of boxes(b, moov.body, moov.end)) {
        if (trak.type !== 'trak') continue;
        const mdia = child(b, trak, 'mdia');
        const hdlr = mdia && child(b, mdia, 'hdlr');
        if (!hdlr || typeAt(b, hdlr.body + 8) !== 'soun') continue;

        const mdhd = child(b, mdia, 'mdhd');
        const timescale = b[mdhd.body] === 1 ? u32(b, mdhd.body + 20) : u32(b, mdhd.body + 12);
        const stbl = child(b, child(b, mdia, 'minf'), 'stbl');
        const stsd = child(b, stbl, 'stsd');
        const entry = [...boxes(b, stsd.body + 8, stsd.end)][0];
        if (!entry || entry.type !== 'mp4a') return { noAac: true };

        // صندوق esds ممكن يكون جوا wave (بالـ mov)، فمندوّر عليه
        let esdsAt = -1;
        for (let i = entry.body; i < entry.end - 4; i++) {
            if (b[i] === 0x65 && b[i + 1] === 0x73 && b[i + 2] === 0x64 && b[i + 3] === 0x73) { esdsAt = i - 4; break; }
        }
        const cfg = esdsAt >= 0 ? parseEsds(b, esdsAt, entry.end) : null;
        if (!cfg) return { noAac: true };

        const stts = child(b, stbl, 'stts');
        const stsc = child(b, stbl, 'stsc');
        const stsz = child(b, stbl, 'stsz');
        const stco = child(b, stbl, 'stco') || child(b, stbl, 'co64');
        if (!stts || !stsc || !stsz || !stco) return null;

        const fixed = u32(b, stsz.body + 4);
        const count = u32(b, stsz.body + 8);
        if (count === 0) return null; // mp4 مقطّع (fragmented)
        const sizes = new Uint32Array(count);
        for (let i = 0; i < count; i++) sizes[i] = fixed || u32(b, stsz.body + 12 + i * 4);

        const times = new Float64Array(count);
        let s = 0, t = 0;
        const sttsN = u32(b, stts.body + 4);
        for (let e = 0; e < sttsN && s < count; e++) {
            const n = u32(b, stts.body + 8 + e * 8), d = u32(b, stts.body + 12 + e * 8);
            for (let k = 0; k < n && s < count; k++, s++) { times[s] = t; t += d; }
        }

        const is64 = stco.type === 'co64';
        const chunks = u32(b, stco.body + 4);
        const scN = u32(b, stsc.body + 4);
        const offsets = new Float64Array(count);
        s = 0;
        let sc = 0;
        for (let c = 0; c < chunks && s < count; c++) {
            while (sc + 1 < scN && u32(b, stsc.body + 8 + (sc + 1) * 12) <= c + 1) sc++;
            const perChunk = u32(b, stsc.body + 8 + sc * 12 + 4);
            let off = is64 ? u64(b, stco.body + 8 + c * 8) : u32(b, stco.body + 8 + c * 4);
            for (let k = 0; k < perChunk && s < count; k++, s++) { offsets[s] = off; off += sizes[s]; }
        }

        return { cfg, timescale, sizes, times, offsets, count, duration: t / timescale };
    }
    return { noAudio: true }; // ما في ولا مسار صوت
}

// منقرأ بس قطع الصوت اللي بالمقطع، ومنفكها
async function decodeMp4Range(file, mp4, startSec) {
    const ts = mp4.timescale;
    const from = (startSec - 0.5) * ts;
    const to = (startSec + CLIP_SECONDS + 0.3) * ts;

    let first = -1, last = -1;
    for (let i = 0; i < mp4.count; i++) {
        if (mp4.times[i] < from) continue;
        if (mp4.times[i] > to) break;
        if (first < 0) first = i;
        last = i;
    }
    if (first < 0) throw new ClipError('ما لقينا صوت بهالجزء من الفيديو.');

    // قراءة القطع المتلاصقة مع بعض
    const parts = [];
    for (let i = first; i <= last;) {
        let j = i, end = mp4.offsets[i] + mp4.sizes[i];
        while (j + 1 <= last && mp4.offsets[j + 1] === end) { j++; end += mp4.sizes[j]; }
        parts.push({ i, j, bytes: await readBytes(file, mp4.offsets[i], end) });
        i = j + 1;
    }

    // نحطها بصيغة ADTS عشان المتصفح يفكها
    const total = parts.reduce((a, p) => a + p.bytes.length, 0) + (last - first + 1) * 7;
    const out = new Uint8Array(total);
    const { profile, freqIndex, channels } = mp4.cfg;
    let w = 0;
    for (const p of parts) {
        let r = 0;
        for (let k = p.i; k <= p.j; k++) {
            const size = mp4.sizes[k], len = size + 7;
            out[w] = 0xff;
            out[w + 1] = 0xf1;
            out[w + 2] = (profile << 6) | (freqIndex << 2) | (channels >> 2);
            out[w + 3] = ((channels & 3) << 6) | (len >> 11);
            out[w + 4] = (len >> 3) & 0xff;
            out[w + 5] = ((len & 7) << 5) | 0x1f;
            out[w + 6] = 0xfc;
            out.set(p.bytes.subarray(r, r + size), w + 7);
            w += len;
            r += size;
        }
    }

    const buffer = await decodeBytes(out.buffer, 44100);
    return { buffer, offset: Math.max(0, startSec - mp4.times[first] / ts) };
}

// ===== باقي الصيغ =====
function decodeBytes(data, sampleRate) {
    const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ctx = new Ctx(2, 1, sampleRate);
    return new Promise((resolve, reject) => {
        const p = ctx.decodeAudioData(data, resolve, reject);
        if (p?.then) p.then(resolve, reject);
    });
}

// مدة الملف من المتصفح نفسه (سريع)
export function readDuration(file, url) {
    return new Promise((resolve) => {
        const el = document.createElement(file.type.startsWith('audio') ? 'audio' : 'video');
        el.preload = 'metadata';
        el.onloadedmetadata = () => resolve(Number.isFinite(el.duration) ? el.duration : 0);
        el.onerror = () => resolve(0);
        el.src = url;
    });
}

// ===== الفحص: شو نوع الملف وكيف رح نقصه =====
export async function probe(file, url) {
    const head = await readBytes(file, 0, Math.min(file.size, 12));
    const isMp4 = ['ftyp', 'moov', 'wide', 'mdat', 'free', 'skip', 'pnot'].includes(typeAt(head, 4));
    const isMp3 = /\.mp3$/i.test(file.name) || file.type === 'audio/mpeg' ||
        (head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33);

    let duration = await readDuration(file, url);

    if (isMp4) {
        const mp4 = await parseMp4(file).catch(() => null);
        if (mp4?.noAudio) throw new ClipError('هالفيديو ما فيه صوت.');
        if (mp4 && !mp4.noAac) return { mode: 'mp4', mp4, duration: duration || mp4.duration };
    }

    if (!duration) throw new ClipError('ما قدرنا نقرأ هالملف. جرّب فيديو ثاني أو ملف صوت mp3.');

    if (duration <= FULL_DECODE_MAX_SECONDS && file.size <= FULL_DECODE_MAX_BYTES) return { mode: 'full', duration };
    if (isMp3) return { mode: 'mp3slice', duration };
    throw new ClipError('هالملف كبير كثير. جرّب فيديو من الكاميرا أو ملف صوت mp3.');
}

// ===== تجهيز المقطع النهائي (MP3) =====
export async function makeClip(file, info, startSec, onProgress) {
    let buffer, offset;

    if (info.mode === 'mp4') {
        ({ buffer, offset } = await decodeMp4Range(file, info.mp4, startSec));
    } else if (info.mode === 'mp3slice') {
        // mp3 طويل: منقص جزء تقريبي حوالين المقطع
        const bps = file.size / info.duration;
        const from = Math.max(0, Math.floor((startSec - 2) * bps));
        const to = Math.min(file.size, Math.ceil((startSec + CLIP_SECONDS + 2) * bps));
        buffer = await decodeBytes(await file.slice(from, to).arrayBuffer(), 44100);
        offset = Math.max(0, startSec - from / bps);
    } else {
        buffer = await decodeBytes(await file.arrayBuffer(), 32000);
        offset = startSec;
    }

    return encodeMp3(buffer, offset, onProgress);
}

// قص + تلاشي + MP3
async function encodeMp3(buffer, startSec, onProgress) {
    const sr = buffer.sampleRate;
    const from = Math.min(buffer.length, Math.floor(startSec * sr));
    const to = Math.min(buffer.length, from + CLIP_SECONDS * sr);
    const len = to - from;
    if (len < sr) throw new ClipError('المقطع قصير كثير، اختار بداية أبكر.');
    const fade = Math.min(Math.floor(FADE_SECONDS * sr), Math.floor(len / 4));

    const chan = (i) => buffer.getChannelData(Math.min(i, buffer.numberOfChannels - 1));
    const toInt16 = (src) => {
        const out = new Int16Array(len);
        for (let i = 0; i < len; i++) {
            let g = 1;
            if (i < fade) g = i / fade;
            else if (i > len - fade) g = (len - i) / fade;
            const v = Math.max(-1, Math.min(1, src[from + i] * g));
            out[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
        }
        return out;
    };
    const left = toInt16(chan(0));
    const right = toInt16(chan(1));

    // مكتبة الـ MP3 بتنحمّل بس وقت الحاجة
    const { Mp3Encoder } = await import('@breezystack/lamejs');
    const enc = new Mp3Encoder(2, sr, KBPS);
    const parts = [];
    const block = 1152 * 20;
    for (let i = 0; i < len; i += block) {
        const out = enc.encodeBuffer(left.subarray(i, i + block), right.subarray(i, i + block));
        if (out.length) parts.push(out);
        if ((i / block) % 10 === 0) {
            onProgress?.(i / len);
            await new Promise((r) => setTimeout(r, 0));
        }
    }
    parts.push(enc.flush());
    return new File([new Blob(parts, { type: 'audio/mpeg' })], 'clip.mp3', { type: 'audio/mpeg' });
}
