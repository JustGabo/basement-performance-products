import "server-only";

/** Shopify variant GID for the hidden “custom line” product (customer service quotes). */
export function getCustomLineVariantId(): string | null {
  const raw = process.env.SHOPIFY_CUSTOM_LINE_VARIANT_ID?.trim() ?? "";
  if (!raw.startsWith("gid://shopify/ProductVariant/")) {
    return null;
  }
  return raw;
}