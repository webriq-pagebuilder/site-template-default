// LEGACY: retired in December 2026 and not connected to anything. See legacy/README.md
// before reusing it.

import React, { useEffect } from "react";
import { PreviewSuspense } from "next-sanity/preview";
import { getClient } from "lib/sanity.client";
import { usePreviewRefresh } from "lib/sanity.preview";
import { searchPageQuery, globalSEOQuery } from "pages/api/query";
import { SearchPageSections } from "components/page/store/search";
import { PreviewNoContent } from "components/PreviewNoContent";
import PageNotFound from "pages/404";
import { filterDataToSingleItem } from "components/list";
import { SEO } from "components/SEO";
import { PreviewBanner } from "components/PreviewBanner";
import InlineEditorContextProvider from "context/InlineEditorContext";
import { CommonPageData, SeoTags } from "types";

interface SeachPageProps {
  data: Data;
  preview: boolean;
  source?: string;
  seo?: SeoTags[];
}

interface Data {
  searchData: SearchData;
}

export interface SearchData extends CommonPageData {
  collections: any;
  slug: string | string[] | null;
}

interface DocumentWithPreviewProps {
  data: Data;
}

function SearchPage({ data, preview, source }: SeachPageProps) {
  const showInlineEditor = source === "studio";
  useEffect(() => {
    if (typeof Ecwid !== "undefined") {
      window.Ecwid.init();
    }
  }, []);
  
  if (!data?.searchData) {
    return <PageNotFound />
  } else {
    if (preview) {
      return (
        <>
          <PreviewBanner />
          <PreviewSuspense fallback="Loading...">
            <InlineEditorContextProvider showInlineEditor={showInlineEditor}>
              <DocumentWithPreview {...{ data }} />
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
  const publishedData = data?.searchData;

  // General safeguard against empty data
  if (!publishedData) {
    return null;
  }

  return data?.searchData && <SearchPageSections data={publishedData} />;
}

/**
 *
 * @param data Data from getStaticProps based on current slug value
 *
 * @returns Document with preview data
 */
function DocumentWithPreview({ data }: DocumentWithPreviewProps) {
  usePreviewRefresh();

  const previewData = data?.searchData;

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

      {/*  Show page sections */}
      {data?.searchData && <SearchPageSections data={previewData} />}
    </>
  );
}

export async function getStaticProps({
  preview = false,
  previewData = {},
}: any): Promise<{ props: SeachPageProps }> {
  const client = getClient(preview);

  const [searchPage, globalSEO] = await Promise.all([
    client.fetch(searchPageQuery),
    client.fetch(globalSEOQuery),
  ]);

  // pass page data and preview to helper function
  const searchData: SearchData = filterDataToSingleItem(searchPage, preview);

  const data = { searchData };

  const seo = SEO({
    data: {
      title: "Search",
      type: data?.searchData?._type,
      route: "search",
      ...data?.searchData,
    },
    defaultSeo: globalSEO,
  });

  if (!searchData) {
    return {
      props: {
        preview,
        data: { searchData: null },
        seo,
      },
    };
  }

  return {
    props: {
      preview,
      source: (preview && previewData.source) || "",
      data,
      seo,
    },
  };
}

export default React.memo(SearchPage);
