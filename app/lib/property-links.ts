export const propertyPath = (item: { slug: string }) => `/kvartiry/${item.slug}`;
export const discussionPath = (item: { slug: string }) => `/podbor?property=${encodeURIComponent(item.slug)}`;
export const formatPrice = (price: number) => new Intl.NumberFormat("ru-RU").format(price) + " ₽";
export const formatArea = (area: number) => new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 }).format(area) + " м²";
