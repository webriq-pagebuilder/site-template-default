// LEGACY: retired in December 2026 and not connected to anything. See legacy/README.md
// before reusing it.

/** This component displays content for the COLLECTIONS page */

import React, { useEffect } from "react";
import { useRouter } from "next/router";
import { groq } from "next-sanity";
import { PreviewSuspense } from "next-sanity/preview";
import { sanityClient, getClient } from "lib/sanity.client";
import { usePreviewRefresh } from "lib/sanity.preview";
import { collectionsQuery, globalSEOQuery } from "pages/api/query";
import PageNotFound from "pages/404";
import { filterDataToSingleItem } from "components/list";
import { SEO } from "components/SEO";
import { PreviewBanner } from "components/PreviewBanner";
import { PreviewNoContent } from "components/PreviewNoContent";
import { CollectionSections } from "components/page/store/collections";
import InlineEditorContextProvider from "context/InlineEditorContext";

import {
  CommonPageData,
  CommonSections,
  CollectionProduct,
  SeoTags,
} from "types";

interface CollectionPageBySlugProps {
  data: Data;
  preview: boolean;
  source: string;
  seo?: SeoTags[];
}
interface Data {
  collectionData: CollectionData;
}

export interface CollectionData extends CommonPageData {
  collectionInfoVariant?: {
    variant?: string;
  };
  commonSections?: CommonSections | null;
  products?: CollectionProduct[] | null;
  slug?: string | null;
  name?: string | null;
  hasNeverPublished?: boolean | null;
}

interface DocumentWithPreviewProps {
  data: Data;
  slug: string | string[];
}

function CollectionPageBySlug({
  data,
  preview,
  source,
}: CollectionPageBySlugProps) {
  const router = useRouter();
  const slug = router.query.slug;
  const showInlineEditor = source === "studio";

  useEffect(() => {
    if (typeof Ecwid !== "undefined") Ecwid.init();
  }, []);

  if (!data?.collectionData) {
    return <PageNotFound />;
  } else {
    if (preview) {
      return (
        <>
          <PreviewBanner />
          <PreviewSuspense fallback="Loading...">
            <InlineEditorContextProvider showInlineEditor={showInlineEditor}>
              <DocumentWithPreview {...{ data, slug }} />
            </InlineEditorContextProvider>
          </PreviewSuspense>
        </>
      );
    }

    return <Document {...{ data }} />;
  }
}

/**
 *
 * @param {data} Data from getStaticProps based on current slug value
 *
 * @returns Document with published data
 */
function Document({ data }: { data: Data }) {
  const publishedData = data?.collectionData; // latest published data in Sanity

  // General safeguard against empty data
  if (!publishedData) {
    return null;
  }

  if (publishedData?.hasNeverPublished) {
    return <PageNotFound />;
  }

  return data?.collectionData && <CollectionSections data={publishedData} />;
}

/**
 *
 * @param data Data from getStaticProps based on current slug value
 * @param slug Slug value from getStaticProps
 * @param source Source value supplied via `/api/preview` route
 *
 * @returns Document with preview data
 */
function DocumentWithPreview({
  data,
  slug,
}: DocumentWithPreviewProps) {
  usePreviewRefresh();

  const previewData: CollectionData = data?.collectionData;

  // General safeguard against empty data
  if (!previewData) {
    return null;
  }

  return (
    <>
      {/* if no sections, show no sections only in preview */}
      {(!previewData ||
        !previewData?.sections ||
        previewData?.sections?.length === 0) && <PreviewNoContent />}

      {/* Show Product page sections */}
      {data?.collectionData && <CollectionSections data={previewData} />}
    </>
  );
}

export async function getStaticProps({
  params,
  preview = false,
  previewData = {},
}: any): Promise<{ props: CollectionPageBySlugProps; revalidate: number }> {
  const client = getClient(preview);

  const [collections, globalSEO] = await Promise.all([
    client.fetch(collectionsQuery, {
      slug: params.slug,
    }),
    client.fetch(globalSEOQuery),
  ]);

  // pass collections data and preview to helper function
  const singleCollectionsData: CollectionData = filterDataToSingleItem(
    collections,
    preview
  );

  const data = {
    collectionData: singleCollectionsData || null,
  };

  // SEO tags
  const seo = SEO({
    data: {
      title: data?.collectionData?.name || "Stackshift | Collections page",
      type: data?.collectionData?._type || "mainCollection",
      route: `collections/${params?.slug}`,
      ...data?.collectionData?.seo,
    },
    defaultSeo: globalSEO,
  });

  return {
    props: {
      preview,
      source: (preview && previewData.source) || "",
      data,
      seo,
    },
    // If webhooks isn't setup then attempt to re-generate in 1 minute intervals
    revalidate: process.env.SANITY_REVALIDATE_SECRET ? undefined : 60,
  };
}

export async function getStaticPaths() {
  // When this is true (in preview environments) don't
  // prerender any static pages
  // (faster builds, but slower initial page load)
  if (process.env.SKIP_BUILD_STATIC_GENERATION) {
    return {
      paths: [],
      fallback: "blocking",
    };
  }

  const collections = await sanityClient.fetch(
    groq`*[_type == "mainCollection" && !(_id in path("drafts.**")) && defined(slug.current)][].slug.current`
  );

  return {
    paths: collections.map((slug) => ({ params: { slug } })),
    fallback: true,
  };
}

export default React.memo(CollectionPageBySlug);
