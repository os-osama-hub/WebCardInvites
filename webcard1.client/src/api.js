// بيقرأ رسالة الخطأ من السيرفر بأي شكل كانت
async function readError(res) {
    if (res.status === 429) return 'طلبات كثير، استنى دقيقة وجرّب';
    const text = await res.text();
    try {
        const j = JSON.parse(text);
        if (typeof j === 'string') return j;
        if (j.errors) {
            const first = Object.values(j.errors)[0];
            if (Array.isArray(first) && first.length) return first[0];
        }
        if (j.title) return j.title;
    } catch {
        /* مش JSON */
    }
    return text || 'صار خطأ، جرّب مرة ثانية';
}

async function request(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) {
        const err = new Error(await readError(res));
        err.status = res.status;
        throw err;
    }
    return res;
}

const postJson = (body) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
});

const putJson = (body) => ({
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
});

const postForm = (fields) => {
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.append(k, v));
    return { method: 'POST', body: fd };
};

export const api = {
    // ===== الموقع العام =====
    templates: () => request('/api/templates').then((r) => r.json()),
    template: (id) => request(`/api/templates/${id}`).then((r) => r.json()),
    pricing: () => request('/api/pricing').then((r) => r.json()),
    publicSettings: () => request('/api/settings').then((r) => r.json()),
    currencies: () => request('/api/currencies').then((r) => r.json()),
    categories: () => request('/api/categories').then((r) => r.json()),
    homeDesigns: () => request('/api/home-designs').then((r) => r.json()),
    templateOg: (id) => request(`/api/templates/${id}/og`).then((r) => r.json()),
    livePreview: (id, body) => request(`/api/templates/${id}/preview`, postJson(body)).then((r) => r.text()),

    // ===== الطلب =====
    slugAvailable: (slug) =>
        request(`/api/orders/slug-available?slug=${encodeURIComponent(slug)}`).then((r) => r.json()),
    createOrder: (body) => request('/api/orders', postJson(body)).then((r) => r.json()),
    // فورم الطلب العام (/request)
    createRequest: (body) => request('/api/orders/request', postJson(body)).then((r) => r.json()),
    upload: (file, kind) =>
        request('/api/uploads', postForm({ UploadFile: file, UploadKind: kind })).then((r) => r.json()),
    order: (token) => request(`/api/orders/${token}`).then((r) => r.json()),
    uploadProof: (token, file, transfer) =>
        request(`/api/orders/${token}/payment-proof`, postForm({
            PaymentProofFile: file,
            ...(transfer ? { PaymentSenderName: transfer.senderName, PaymentMtcn: transfer.mtcn } : {}),
        })).then((r) => r.json()),

    // ===== قائمة الحضور والتهاني (للزبون) =====
    manageRsvps: (token) => request(`/api/orders/${token}/rsvps`).then((r) => r.json()),
    deleteRsvp: (token, id) => request(`/api/orders/${token}/rsvps/${id}`, { method: 'DELETE' }),
    manageWishes: (token) => request(`/api/orders/${token}/wishes`).then((r) => r.json()),
    toggleWish: (token, id) =>
        request(`/api/orders/${token}/wishes/${id}/toggle`, { method: 'PATCH' }).then((r) => r.json()),
    deleteWish: (token, id) => request(`/api/orders/${token}/wishes/${id}`, { method: 'DELETE' }),
    wishSettings: (token) => request(`/api/orders/${token}/wishes/settings`).then((r) => r.json()),
    saveWishSettings: (token, hidden) =>
        request(`/api/orders/${token}/wishes/settings`, putJson({ invitationWishesHidden: hidden })).then((r) => r.json()),

    // ===== الأدمن =====
    admin: {
        status: () => request('/api/admin/auth/status').then((r) => r.json()),
        me: () => request('/api/admin/auth/me').then((r) => r.json()),
        login: (body) => request('/api/admin/auth/login', postJson(body)).then((r) => r.json()),
        setup: (body) => request('/api/admin/auth/setup', postJson(body)).then((r) => r.json()),
        logout: () => request('/api/admin/auth/logout', { method: 'POST' }),

        settings: () => request('/api/admin/settings').then((r) => r.json()),
        updateSetting: (key, value) =>
            request(`/api/admin/settings/${encodeURIComponent(key)}`, putJson({ siteSettingValue: value })).then((r) => r.json()),

        currencies: () => request('/api/admin/currencies').then((r) => r.json()),
        updateCurrency: (code, body) =>
            request(`/api/admin/currencies/${encodeURIComponent(code)}`, putJson(body)).then((r) => r.json()),

        orders: (status) =>
            request(`/api/admin/orders${status ? `?status=${status}` : ''}`).then((r) => r.json()),
        orderCounts: () => request('/api/admin/orders/counts').then((r) => r.json()),
        order: (id) => request(`/api/admin/orders/${id}`).then((r) => r.json()),
        updateOrder: (id, body) => request(`/api/admin/orders/${id}`, putJson(body)).then((r) => r.json()),
        previewOrderEdit: (id, body) =>
            request(`/api/admin/orders/${id}/preview-edit`, postJson(body)).then((r) => r.text()),
        // الدعوة الجاهزة (zip) لطلب معيّن: رفع/استبدال وحذف
        uploadCustom: (id, zip) =>
            request(`/api/admin/orders/${id}/custom`, postForm({ CustomZip: zip })).then((r) => r.json()),
        deleteCustom: (id) => request(`/api/admin/orders/${id}/custom`, { method: 'DELETE' }).then((r) => r.json()),
        approve: (id) => request(`/api/admin/orders/${id}/approve`, { method: 'POST' }).then((r) => r.json()),
        homeDesigns: () => request('/api/admin/home-designs').then((r) => r.json()),
        saveHomeDesigns: (hero, featured) =>
            request('/api/admin/home-designs', putJson({ hero, featured })).then((r) => r.json()),
        suspend: (id) => request(`/api/admin/orders/${id}/suspend`, { method: 'POST' }).then((r) => r.json()),
        resume: (id) => request(`/api/admin/orders/${id}/resume`, { method: 'POST' }).then((r) => r.json()),
        deleteOrder: (id, confirm) =>
            request(`/api/admin/orders/${id}?confirm=${encodeURIComponent(confirm)}`, { method: 'DELETE' }),
        reject: (id, note) =>
            request(`/api/admin/orders/${id}/reject`, postJson({ adminRejectNote: note })).then((r) => r.json()),

        templates: () => request('/api/admin/templates').then((r) => r.json()),
        uploadTemplate: (fields) => request('/api/admin/templates', postForm(fields)).then((r) => r.json()),
        updateTemplate: (id, body) => request(`/api/admin/templates/${id}`, putJson(body)).then((r) => r.json()),
        // الأقسام
        categories: () => request('/api/admin/categories').then((r) => r.json()),
        createCategory: (name) =>
            request('/api/admin/categories', postJson({ categoryName: name })).then((r) => r.json()),
        renameCategory: (id, name) =>
            request(`/api/admin/categories/${id}`, putJson({ categoryName: name })).then((r) => r.json()),
        toggleCategory: (id) =>
            request(`/api/admin/categories/${id}/toggle`, { method: 'PATCH' }).then((r) => r.json()),
        moveCategory: (id, dir) =>
            request(`/api/admin/categories/${id}/move?dir=${dir}`, { method: 'PATCH' }).then((r) => r.json()),
        deleteCategory: (id) => request(`/api/admin/categories/${id}`, { method: 'DELETE' }),

        toggleTemplate: (id) => request(`/api/admin/templates/${id}/toggle`, { method: 'PATCH' }).then((r) => r.json()),
        // استبدال ملف التصميم و/أو الغلاف (بس الملفات اللي انختارت)
        replaceTemplateFiles: (id, { zip, cover }) => {
            const fields = {};
            if (zip) fields.TemplateZip = zip;
            if (cover) fields.TemplateCoverImage = cover;
            return request(`/api/admin/templates/${id}/files`, postForm(fields)).then((r) => r.json());
        },

        pushKey: () => request('/api/admin/push/public-key').then((r) => r.json()),
        pushSubscribe: (body) => request('/api/admin/push/subscribe', postJson(body)),
        pushTest: () => request('/api/admin/push/test', { method: 'POST' }).then((r) => r.json()),
    },
};

// 12 ← 12 د.أ (للأدمن: دايماً بالدينار)
export const formatPrice = (n) => `${Number(n).toLocaleString('ar-JO-u-nu-latn')} د.أ`;
export const toArabicNumber = (n) => Number(n).toLocaleString('ar-JO-u-nu-latn');

// 0787761501 ← 962787761501 (لروابط wa.me)
export function waNumber(n) {
    let d = String(n || '').replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('07') && d.length === 10) d = '962' + d.slice(1);
    return d;
}