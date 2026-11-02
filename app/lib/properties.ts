import catalogue from "./catalogue.json";
import type { Property } from "./property-types";
import { propertyPath, discussionPath } from "./property-links";
export { propertyPath, discussionPath, formatPrice, formatArea } from "./property-links";

// The importer validates geometry, source hashes and fields before writing this file.
export const properties = catalogue as unknown as Property[];
export const property = properties[0];
export const getProperty = (slug: string) => properties.find(item => item.slug === slug);
export const propertyHref = propertyPath(property);
export const discussionHref = discussionPath(property);
export const districts = [...new Map(properties.map(item => [item.districtSlug, item.district.replace(" район", "")])).entries()];

export function filterProperties(query: { rooms?: string; budget?: string; district?: string }) {
  return properties.filter(item => (!query.rooms || String(item.rooms) === query.rooms)
    && (!query.budget || Number.isFinite(Number(query.budget)) && item.price <= Number(query.budget))
    && (!query.district || item.districtSlug === query.district));
}
