import { ChevronDown } from 'lucide-react';
import { useCurrency } from '../currency';
import { Button } from './ui/button';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from './ui/dropdown-menu';

// علم صغير (صور، لأنه ويندوز ما بيعرض إيموجي الأعلام)
export function Flag({ code, size = 22 }) {
    if (!code || code === 'XX') return <span className="flag flag-globe" aria-hidden="true">🌍</span>;
    return (
        <img className="flag rounded-[3px]" src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
            width={size} height={Math.round(size * 0.72)} alt="" loading="lazy" />
    );
}

// اختيار الدولة/العملة (قائمة shadcn)
export default function CountryPicker() {
    const { countries, currencies, country, currency, setCountry } = useCurrency();
    if (!countries.length) return null;

    const symbolOf = (c) => currencies.find((x) => x.currencyCode === c.countryCurrencyCode)?.currencySymbolAr ?? '';

    return (
        <DropdownMenu dir="rtl" modal={false}>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" aria-label="اختار دولتك" className="gap-1.5 rounded-full ps-2.5">
                    <Flag code={country?.countryCode} size={20} />
                    {/* الاسم كامل على الكمبيوتر، والرمز على الموبايل */}
                    <span className="hidden sm:inline">{currency.currencyNameAr || currency.currencySymbolAr}</span>
                    <span className="sm:hidden" dir="ltr">{currency.currencyCode}</span>
                    <ChevronDown className="!size-4 text-muted" aria-hidden="true" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-[250px]">
                <DropdownMenuLabel>من وين بتطلب؟</DropdownMenuLabel>
                {countries.map((c) => (
                    <DropdownMenuItem key={c.countryCode} selected={c.countryCode === country?.countryCode}
                        onSelect={() => setCountry(c.countryCode)}>
                        <Flag code={c.countryCode} />
                        <span>{c.countryNameAr}</span>
                        {c.countryCode !== country?.countryCode && (
                            <small className="ms-auto text-[13px] text-muted">{symbolOf(c)}</small>
                        )}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
