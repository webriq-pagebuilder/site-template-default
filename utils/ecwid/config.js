// LEGACY: retired in December 2026 and not connected to anything. See legacy/README.md
// before reusing it.

export const baseUrl = "https://app.ecwid.com/api/v3";

export const secret = process.env.ECWID_STORE_SECRET_TOKEN;

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;

export const storeId = process.env.NEXT_PUBLIC_ECWID_STORE_ID;

export const requestHeaders = {
  Accept: "application/json",
  "Content-Type": "application/json",
  Authorization: `Bearer ${process.env.ECWID_STORE_SECRET_TOKEN}`,
};