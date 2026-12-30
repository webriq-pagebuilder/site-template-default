// LEGACY: retired in December 2026 and not connected to anything. See legacy/README.md
// before reusing it.

import React from "react";
import { PreviewSuspense } from "next-sanity/preview";
import { getClient } from "lib/sanity.client";
import { usePreviewRefresh } from "lib/sanity.preview";
import { cartPageQuery, globalSEOQuery } from "pages/api/query";
import { CartSections } from "components/page/store/cart";
import { PreviewNoContent } from "components/PreviewNoContent";
import { filterDataToSingleItem } from "components/list";
import { SEO } from "components/SEO";
import { PreviewBanner } from "components/PreviewBanner";
import InlineEditorContextProvider from "context/InlineEditorContext";
import { CommonPageData, SeoTags } from "types";

interface CartPageProps {
  data: Data;
  preview: boolean;
  source?: string;
  seo?: SeoTags[];
}

interface Data {
  cartData: CartData;
}
export interface CartData extends CommonPageData {
  cartSectionVariant?: {
    variant: string;
    _type: string;
  };
  id?: string;
}

interface DocumentWithPreviewProps {
  data: Data;
}

function CartPage({ data, preview, source }: CartPageProps) {
  const showInlineEditor = source === "studio";

  if (!data?.cartData) {
    return <PageNotFound />
  } else {
    if (preview) {
      return (
        <>
          <PreviewBanner />
          <PreviewSuspense fallback="Loading">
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
  const publishedData = data?.cartData;

  // General safeguard against empty data
  if (!publishedData) {
    return null;
  }

  return data?.cartData && <CartSections data={publishedData} />;
}

/**
 *
 * @param data Data from getStaticProps based on current slug value
 *
 * @returns Document with preview data
 */
function DocumentWithPreview({ data }: DocumentWithPreviewProps) {
  usePreviewRefresh();

  const previewData: CartData = data?.cartData;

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
      {data?.cartData && <CartSections data={previewData} />}
    </>
  );
}

export async function getStaticProps({
  preview = false,
  previewData = {},
}: any): Promise<{ props: CartPageProps }> {
  const client = getClient(preview);

  const [cartPage, globalSEO] = await Promise.all([
    client.fetch(cartPageQuery),
    client.fetch(globalSEOQuery),
  ]);

  // pass page data and preview to helper function
  const cartData: CartData = filterDataToSingleItem(cartPage, preview);

  const data = { cartData: cartData || null };

  // SEO tags
  const seo = SEO({
    data: {
      title: "Cart",
      type: data?.cartData?._type || "cartPage",
      route: "cart",
      ...data?.cartData,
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
  };
}

export default React.memo(CartPage);
