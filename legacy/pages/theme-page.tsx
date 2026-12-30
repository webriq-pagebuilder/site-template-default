// LEGACY: retired in December 2026 and not connected to anything. See legacy/README.md
// before reusing it.

import React from "react";
import Head from "next/head";
import { PreviewSuspense } from "next-sanity/preview";
import { getClient } from "lib/sanity.client";
import { usePreviewRefresh } from "lib/sanity.preview";
import { themePageQuery } from "pages/api/query";
import { PageSections } from "components/page";
import { PreviewNoContent } from "components/PreviewNoContent";
import { filterDataToSingleItem } from "components/list";
import { PreviewBanner } from "components/PreviewBanner";
import { CommonPageData } from "types";
import { ThemeSettings } from "components/ThemeSettings";
import { defaultThemeConfig } from "components/theme-settings/defaultThemeConfig";

import PageNotFound from "pages/404";

interface ThemePageProps {
  data: Data;
  preview: boolean;
  source?: string;
  theme?: any;
}

interface Data {
  themePageData: ThemePageData | null;
}

export interface ThemePageData extends CommonPageData {
  collections: any;
  slug: string | string[];
  title: string;
  hasNeverPublished?: boolean | null;
  id?: string;
}

interface DocumentWithPreviewProps {
  data: Data;
}

function ThemePage ({ data, preview, source, theme }: ThemePageProps) {
  const showThemeSetting = source === "theme";

  if (!preview || !showThemeSetting || !data?.themePageData) {
    return <PageNotFound />; 
  }

  return (
    <>
      <PreviewBanner />
      {showThemeSetting && (
        <ThemeSettings preview={preview} themeSettings={theme} />
      )}
      <PreviewSuspense fallback="Loading...">
        <DocumentWithPreview {...{ data }} />
      </PreviewSuspense>
    </>
  );
} 

/**
 *
 * @param data Data from getStaticProps based on current slug value
 *
 * @returns Document with preview data
 */
function DocumentWithPreview({ data }: DocumentWithPreviewProps) {
  usePreviewRefresh();

  const previewData: ThemePageData = data?.themePageData;

  // General safeguard against empty data
  if (!previewData) {
    return null;
  }

  return (
    <>
      <Head>
        <title>StackShift Studio | Theme Page</title>
      </Head>

      {/* if no sections, show no sections only in preview */}
      {(!previewData ||
        !previewData?.sections ||
        previewData?.sections?.length === 0) && <PreviewNoContent />}

      {/*  Show page sections */}
      {data?.themePageData && <PageSections data={previewData} />}
    </>
  );
}

export async function getStaticProps({
  preview = false,
  previewData = {},
}: any): Promise<{ props: ThemePageProps }> {
  const client = getClient(preview);

  const themeQuery = preview
    ? "*[_type=='themeSettings'][0]"
    : "*[_type=='themeSettings' && !(_id in path('drafts.**'))][0]";
  
  const [themePage, themeConfig] = await Promise.all([
    client.fetch(themePageQuery),
    client.fetch(themeQuery),
  ]);

  const theme = themeConfig ?? defaultThemeConfig;

  // pass page data and preview to helper function
  const themePageData: ThemePageData = filterDataToSingleItem(themePage, preview);

  const data = { themePageData };

  if (!themePageData) {
    return {
      props: {
        preview,
        data: { themePageData: null },
      },
    };
  }

  return {
    props: {
      theme,
      preview,
      source: (preview && previewData.source) || "",
      data,
    },
  };
}

export default React.memo(ThemePage);
