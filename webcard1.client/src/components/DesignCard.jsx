import { useEffect, useRef, useState } from 'react';
import { useCurrency } from '../currency';
import { cn } from '../lib/utils';
import { BRAND } from '../brand';
import { copyText } from '../copyText';
import { Check, Copy, Eye } from 'lucide-react';
import { Button } from './ui/button';
import { Dialog, DialogClose, DialogContent } from './ui/dialog';
import { InstagramIcon } from './ui/brand-icons';

// رابط المحادثة المباشرة على إنستغرام (إنستغرام ما بيسمح نعبّي الرسالة، فبننسخها للزبون)
const IG_DM = `https://ig.me/m/${BRAND.instagramHandle.replace('@', '')}`;

// نافذة "اختار": الرسالة جاهزة ومنسوخة، وزر بيفتح إنستغرام
function ChooseDialog({ name, open, onOpenChange }) {
    const message = `مرحبا، عجبني تصميم "${name}" وبدي أطلبه 🤍`;
    const [copied, setCopied] = useState(null); // null = لسا، true = انسخت، false = ما زبط

    // ننسخ الرسالة لما تنفتح النافذة
    useEffect(() => {
        if (open) copyText(message).then(setCopied);
    }, [open, message]);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                title={copied === false ? 'انسخ الرسالة وابعتلنا ياها' : 'نسخنا الرسالة'}
                description="ابعتلنا ياها على إنستغرام وبنكمّل معك تفاصيل دعوتك."
            >
                <div className="mt-4 flex items-center gap-2 rounded-control border border-line bg-bg p-4">
                    <span className="flex-1 text-body leading-8">{message}</span>
                    <Button variant="outline" size="icon" aria-label="نسخ الرسالة" onClick={() => copyText(message).then(setCopied)}>
                        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                    </Button>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-2">
                    <DialogClose asChild><Button variant="outline">رجوع</Button></DialogClose>
                    <Button asChild>
                        <a href={IG_DM} target="_blank" rel="noopener noreferrer" onClick={() => onOpenChange(false)}>
                            <InstagramIcon /> افتح إنستغرام
                        </a>
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default function DesignCard({ t }) {
    const { money } = useCurrency();
    const previewUrl = `/preview/${t.templateId}`;
    const imgRef = useRef(null);
    const [loaded, setLoaded] = useState(false);
    const [choosing, setChoosing] = useState(false);

    // إذا الصورة محفوظة بالكاش، بتكون جاهزة قبل ما نسمع للـ onLoad
    useEffect(() => {
        if (imgRef.current?.complete) setLoaded(true);
    }, []);

    return (
        <article className="flex flex-col overflow-hidden rounded-card border border-line bg-surface">
            <a href={previewUrl} target="_blank" rel="noopener noreferrer"
                className={cn('group relative block aspect-[3/4] overflow-hidden bg-cream', !loaded && 'animate-pulse')}>
                <img
                    ref={imgRef}
                    src={t.templatePreviewImageUrl}
                    alt={t.templateName}
                    loading="lazy"
                    decoding="async"
                    onLoad={() => setLoaded(true)}
                    className={cn('size-full object-cover transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0')}
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-control bg-navy/80 px-2 py-1 text-small text-white opacity-0 transition-opacity group-hover:opacity-100">
                    <Eye className="size-4" aria-hidden="true" /> معاينة
                </span>
            </a>
            <div className="flex flex-1 flex-col p-4">
                <span className="text-small text-text-muted">{t.templateCategory}</span>
                <h3 className="m-0 text-body font-semibold text-text">{t.templateName}</h3>
                <p className="mb-4 mt-1 text-small text-text-muted">من <b className="font-semibold text-text">{money(t.templateBasePrice)}</b></p>
                <div className="mt-auto grid grid-cols-2 gap-2">
                    <Button asChild variant="outline" size="sm">
                        <a href={previewUrl} target="_blank" rel="noopener noreferrer">معاينة</a>
                    </Button>
                    <Button size="sm" onClick={() => setChoosing(true)}>اختار</Button>
                </div>
            </div>
            <ChooseDialog name={t.templateName} open={choosing} onOpenChange={setChoosing} />
        </article>
    );
}

// كرت فاضي وقت التحميل
export function DesignCardSkeleton() {
    return (
        <div className="overflow-hidden rounded-card border border-line bg-surface" aria-hidden="true">
            <div className="aspect-[3/4] animate-pulse bg-cream" />
            <div className="space-y-2 p-4">
                <div className="h-4 w-1/3 animate-pulse rounded bg-cream" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-cream" />
                <div className="grid grid-cols-2 gap-2 pt-2">
                    <div className="h-11 animate-pulse rounded-control bg-cream" />
                    <div className="h-11 animate-pulse rounded-control bg-cream" />
                </div>
            </div>
        </div>
    );
}
