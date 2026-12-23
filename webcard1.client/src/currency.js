import { useEffect, useSyncExternalStore } from 'react';
import { api } from './api';

const COUNTRY_KEY = 'wc_country';
const CACHE_KEY = 'wc_currency_cache';

const JOD = {
    currencyCode: 'JOD', currencyNameAr: 'دينار أردني', currencySymbolAr: 'د.أ',
    currencyRatePerJod: 1, currencyRoundStep: 1,
};

function readLocal(key, fallback) {
    try {
        const v = localStorage.getItem(key);
        return v ? JSON.parse(v) : fallback;
    } catch {
        return fallback;
    }
}

function writeLocal(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
}

// آخر نسخة محفوظة، عشان الأسعار تطلع بعملته فوراً بدون ما تقلب
const cached = readLocal(CACHE_KEY, null);

let state = {
    loaded: false,
    countries: cached?.countries ?? [],
    currencies: cached?.currencies ?? [],
    countryCode: readLocal(COUNTRY_KEY, 'JO'),
};

const listeners = new Set();
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
const getState = () => state;

function setState(patch) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
}

let loading = null;
function load() {
    if (loading) return loading;
    loading = api.currencies()
        .then((d) => {
            writeLocal(CACHE_KEY, d);
            setState({ loaded: true, countries: d.countries, currencies: d.currencies });
        })
        .catch(() => { loading = null; });
    return loading;
}

export function setCountry(code) {
    writeLocal(COUNTRY_KEY, code);
    setState({ countryCode: code });
}

// من دينار لعملة ثانية، مع التقريب لفوق
export function convertJod(jod, cur) {
    if (!cur || cur.currencyCode === 'JOD') return Number(jod);
    const step = Number(cur.currencyRoundStep) || 1;
    const raw = Number(jod) * Number(cur.currencyRatePerJod);
    const v = Math.ceil(raw / step - 1e-9) * step;
    return Math.round(v * 100) / 100;
}

export function formatMoney(amount, cur) {
    const c = cur ?? JOD;
    return `${Number(amount).toLocaleString('ar-JO-u-nu-latn', { maximumFractionDigits: 2 })} ${c.currencySymbolAr}`;
}

export function useCurrency() {
    const s = useSyncExternalStore(subscribe, getState);

    useEffect(() => { load(); }, []);

    const country =
        s.countries.find((c) => c.countryCode === s.countryCode) ??
        s.countries.find((c) => c.countryCode === 'JO') ??
        null;

    const currency =
        s.currencies.find((c) => c.currencyCode === country?.countryCurrencyCode) ??
        s.currencies.find((c) => c.currencyCode === 'JOD') ??
        JOD;

    return {
        loaded: s.loaded,
        countries: s.countries,
        currencies: s.currencies,
        country,
        currency,
        paysByCliq: country ? country.countryPaysByCliq : true,
        setCountry,
        convert: (jod) => convertJod(jod, currency),
        money: (jod) => formatMoney(convertJod(jod, currency), currency),
    };
}