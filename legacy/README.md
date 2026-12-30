# Legacy code

Retired in December 2026 and kept for reference only. Nothing here is a page or an API route, and no live code should import it.

| Feature | What is retired | Where the code is |
| --- | --- | --- |
| E-commerce (Ecwid, C-Studio, `sanity-plugin-schema-commerce`) | Cart, wishlist, search, product and collection pages, `/api/ecwid/*`, store sections, the store navigation (variant E) | `legacy/pages/`, `components/ecwid/`, `components/page/store/`, `context/EcwidContext.tsx`, `utils/ecwid/`, and the store folders in `components/sections/` |
| Theme settings editor | The `/theme-page` page, the editor and its Studio document | `legacy/pages/theme-page.tsx`, `components/ThemeSettings.tsx`, `components/theme-settings/`, `schemas/documents/themePage.ts` |
| Visual tests (Chromatic/Storybook) | The `STORYBOOK_*` environment variables | Removed |

**Still in use:** sites load their saved colors and fonts from the `themeSettings` document, with defaults in `components/theme-settings/defaultThemeConfig.ts`. Only the editor is retired.

**Don't move an API file back into `pages/api` as it is.** They need a security review first.

## Updating an existing site

1. Check that the site isn't selling anything. Its cart, wishlist, search, product and collection pages will show the 404 page, and store sections will disappear.
2. Look for pages that use a store section or navigation variant E, and replace them first.
3. Apply the same changes as this repo, keeping the site's own sections.
4. Remove the `ECWID_*`, `NEXT_PUBLIC_ECWID_*` and `STORYBOOK_*` variables from hosting, then revoke the store's secret token in Ecwid.

Store documents already in Sanity are not deleted. They no longer appear in Studio.
