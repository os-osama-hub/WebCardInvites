import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { CLIP_SECONDS, ClipError, makeClip, probe } from '../audioClip';

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// اختيار المقطع الصوتي: فيديو أو صوت (أي حجم وأي طول) ← دقيقة ونص من البداية اللي بيختارها الزبون
export default function AudioPicker({ value, onChange }) {
    const [step, setStep] = useState('idle'); // idle | reading | choose | working
    const [error, setError] = useState('');
    const [file, setFile] = useState(null);
    const [url, setUrl] = useState('');
    const [info, setInfo] = useState(null);
    const [start, setStart] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [inputKey, setInputKey] = useState(0);

    const mediaRef = useRef(null);
    const stopAtRef = useRef(0);
    const savedRef = useRef(null);            // مشغّل المقطع المرفوع
    const [savedPlaying, setSavedPlaying] = useState(false);

    function toggleSaved() {
        const a = savedRef.current;
        if (!a) return;
        if (savedPlaying) { a.pause(); return; }
        a.currentTime = 0;
        a.play().catch(() => setSavedPlaying(false));
    }

    // تنظيف رابط الملف المؤقت
    useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

    const duration = info?.duration ?? 0;
    const maxStart = Math.max(0, Math.floor(duration - CLIP_SECONDS));
    const end = Math.min(duration, start + CLIP_SECONDS);

    function stop() {
        mediaRef.current?.pause();
        setPlaying(false);
    }

    function reset() {
        stop();
        setFile(null);
        setInfo(null);
        setUrl('');
        setStep('idle');
    }

    async function pick(f) {
        if (!f) return;
        savedRef.current?.pause();
        reset();
        setError('');
        setStep('reading');
        const u = URL.createObjectURL(f);
        try {
            const i = await probe(f, u);
            setFile(f);
            setUrl(u);
            setInfo(i);
            setStart(0);
            setStep('choose');
        } catch (e) {
            URL.revokeObjectURL(u);
            setError(e instanceof ClipError ? e.message : 'ما قدرنا نقرأ هالملف. جرّب فيديو ثاني أو ملف صوت mp3.');
            setStep('idle');
        } finally {
            setInputKey((k) => k + 1);
        }
    }

    // السماع: من الملف نفسه بدون ما نحمّله كله
    async function togglePlay() {
        const m = mediaRef.current;
        if (!m) return;
        if (playing) { stop(); return; }
        try {
            m.currentTime = start;
            stopAtRef.current = end;
            await m.play();
            setPlaying(true);
        } catch {
            setPlaying(false);
        }
    }

    function onTime() {
        const m = mediaRef.current;
        if (m && m.currentTime >= stopAtRef.current) stop();
    }

    async function confirm() {
        stop();
        setError('');
        setStep('working');
        setProgress(0);
        try {
            const mp3 = await makeClip(file, info, start, setProgress);
            const r = await api.upload(mp3, 'audio');
            onChange(r.uploadUrl);
            reset();
        } catch (e) {
            setError(e instanceof ClipError ? e.message : (e?.message || 'صار خطأ، جرّب مرة ثانية.'));
            setStep('choose');
        }
    }

    const busy = step === 'working';

    const fileInput = (
        <input key={inputKey} type="file" className="vh-input"
            accept="video/*,audio/*,.mp3,.m4a,.mp4,.mov"
            onChange={(e) => pick(e.target.files?.[0])} />
    );

    return (
        <div className="audio-picker">
            {step === 'reading' && (
                <div className="up-card"><span className="up-ico">⏳</span><span>جاري قراءة الملف…</span></div>
            )}

            {/* لسا ما في مقطع: زر الاختيار */}
            {step === 'idle' && !value && (
                <>
                    <label className="pick-btn">🎵 اختار المقطع الصوتي{fileInput}</label>
                    {!error && <small className="hint">بنوخذ منه دقيقة ونص من المكان اللي بتختاره. وإذا ما اخترت إشي بيشتغل المقطع الأصلي للتصميم.</small>}
                </>
            )}

            {/* في مقطع مرفوع: اسمع / تغيير / إزالة */}
            {step === 'idle' && value && (
                <div className="up-card">
                    <audio ref={savedRef} src={value} preload="none"
                        onPlay={() => setSavedPlaying(true)} onPause={() => setSavedPlaying(false)} onEnded={() => setSavedPlaying(false)} />
                    <span className="up-ico">🎵</span>
                    <span className="up-text">✓ المقطع جاهز</span>
                    <div className="up-actions">
                        <button type="button" className="up-btn" onClick={toggleSaved}>{savedPlaying ? '⏸️ وقّف' : '▶️ اسمع'}</button>
                        <label className="up-btn">🔄 تغيير{fileInput}</label>
                        <button type="button" className="up-btn danger" onClick={() => { savedRef.current?.pause(); onChange(''); }}>إزالة</button>
                    </div>
                </div>
            )}

            {(step === 'choose' || busy) && info && (
                <div className="ap-box">
                    {/* مشغّل مخفي للسماع */}
                    <video ref={mediaRef} src={url} playsInline preload="metadata"
                        className="ap-media" onTimeUpdate={onTime} onEnded={stop} onPause={() => setPlaying(false)} />

                    {duration > CLIP_SECONDS ? (
                        <>
                            <span className="ap-title">اختار من وين يبلش المقطع</span>
                            <input type="range" min={0} max={maxStart} step={1} value={start} disabled={busy}
                                onChange={(e) => { stop(); setStart(Number(e.target.value)); }} />
                        </>
                    ) : (
                        <span className="ap-title">المقطع كامل</span>
                    )}
                    <div className="ap-range" dir="ltr">{fmt(start)} ← {fmt(end)}</div>

                    <div className="ap-btns">
                        <button type="button" className="btn-outline" disabled={busy} onClick={togglePlay}>
                            {playing ? '⏸️ وقّف' : '▶️ اسمع'}
                        </button>
                        <button type="button" className="btn-primary" disabled={busy} onClick={confirm}>
                            {busy ? `جاري التجهيز… ${Math.round(progress * 100)}%` : '✓ تمام، اعتمده'}
                        </button>
                    </div>
                    {!busy && <button type="button" className="link" onClick={reset}>اختار ملف ثاني</button>}
                </div>
            )}

            {error && <small className="form-error">{error}</small>}
        </div>
    );
}
