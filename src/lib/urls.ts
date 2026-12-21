export const href = (part = '') => import.meta.env.BASE_URL.replace(/\/?$/, '/') + part.replace(/^\//, '');
export const absolute = (part = '') => new URL(href(part), import.meta.env.SITE).href;
