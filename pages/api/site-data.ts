import type { NextApiRequest, NextApiResponse } from "next";
import { groq } from "next-sanity";
import { getClient } from "lib/sanity.client";
import { getGlobalCookies } from "./query";

// This endpoint is public. Only add fixed queries that return content already
// shown on the site: never accept a query or a document type from the request.
const queries = {
  theme: groq`*[_type == "themeSettings"][0]`,
  themes: groq`*[_type == "themeSettings"]`,
  cookies: getGlobalCookies,
  products: groq`*[_type == "mainProduct" && ecwidProductId in $ids]`,
  socialAccount: groq`*[_type == "socialAccounts"][0].accounts[userId == $id][0]{
    userId,
    userName,
    profileName,
    profilePictureUrl,
    platform
  }`,
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { type, id = "", ids = "" } = req.query;

  if (typeof type !== "string" || !Object.hasOwn(queries, type)) {
    return res.status(400).json({ error: "Unknown type" });
  }

  // Set by Next.js from the signed cookie that /api/preview issues
  const preview = !!req.preview;
  let client = getClient(preview);

  // The theme editor compares the draft with the published document
  if (preview && type === "themes") {
    client = client.withConfig({ perspective: "raw" });
  }

  try {
    const data = await client.fetch(queries[type], {
      id: String(id),
      // Match the Ecwid ID whether it is stored as a string or a number
      ids: String(ids)
        .split(",")
        .filter(Boolean)
        .flatMap((value) => [value, Number(value)]),
    });

    res.setHeader(
      "Cache-Control",
      preview || req.query.preview
        ? "private, no-store"
        : "public, s-maxage=60, stale-while-revalidate=300"
    );
    return res.status(200).json(data ?? null);
  } catch (error) {
    console.error(`[ERROR] Failed to load site data "${type}"`, error);
    return res.status(500).json({ error: "Failed to load site data" });
  }
}
