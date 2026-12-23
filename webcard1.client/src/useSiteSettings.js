import { useEffect, useState } from 'react';
import { api } from './api';

let cache = null;
let pending = null;

export function useSiteSettings() {
    const [settings, setSettings] = useState(cache ?? {});

    useEffect(() => {
        if (cache) return;
        if (!pending) {
            pending = api.publicSettings()
                .then((d) => { cache = d; return d; })
                .catch(() => { cache = {}; return {}; });
        }
        pending.then(setSettings);
    }, []);

    return settings;
}