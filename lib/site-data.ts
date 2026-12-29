// "themes" and "products" were only for the retired theme editor and store.
// `/api/site-data` no longer answers them. See legacy/README.md
type SiteDataType = "theme" | "themes" | "cookies" | "products" | "socialAccount";

/**
 * Reads site content from the browser through `/api/site-data`, which holds the
 * Sanity token. Works for private datasets as well as public ones.
 */
export async function fetchSiteData<T = any>(
  type: SiteDataType,
  {
    preview = false,
    ...params
  }: { preview?: boolean; id?: string; ids?: string; v?: string } = {}
): Promise<T> {
  // `preview` only keeps draft requests off the CDN-cached URL. Access to
  // drafts is decided on the server, from the preview cookie.
  const search = new URLSearchParams({
    type,
    ...params,
    ...(preview && { preview: "1" }),
  });
  const response = await fetch(`/api/site-data?${search}`);

  if (!response.ok) {
    throw new Error(`Failed to load ${type}: ${response.status}`);
  }

  return response.json();
}
