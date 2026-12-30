import { createClient } from "next-sanity";
import { config } from "./config";

// Server-only. This file is also imported by browser code, where Next.js leaves
// this undefined. Never rename it to NEXT_PUBLIC_*: that inlines the token in
// the public JavaScript.
const token = process.env.SANITY_API_READ_TOKEN;

// Published content only. In the browser it has no token, so it can only read
// public datasets: use `fetchSiteData` there instead.
export const sanityClient = createClient({
  ...config,
  token,
  perspective: "published",
});

export const client = sanityClient;

// Drafts overlaid on published content, including referenced sections.
// Only works on the server.
export const previewClient = createClient({
  ...config,
  token,
  useCdn: false,
  perspective: "previewDrafts",
});

// Helper function for easily switching between normal client and preview client
export const getClient = (preview) => (preview ? previewClient : sanityClient);

export function overlayDrafts(docs) {
  const documents = docs || [];
  const overlayed = documents.reduce((map, doc) => {
    if (!doc._id) {
      throw new Error("Ensure that `_id` is included in query projection");
    }

    const isDraft = doc._id.startsWith("drafts.");
    const id = isDraft ? doc._id.slice(7) : doc._id;
    return isDraft || !map.has(id) ? map.set(id, doc) : map;
  }, new Map());

  return Array.from(overlayed.values());
}
