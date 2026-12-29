import React, { useEffect, useState } from "react";
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import { setProjectTheme } from "utils/theme";
import { fetchSiteData } from "lib/site-data";
import { defaultThemeConfig } from "components/theme-settings/defaultThemeConfig";
import { StackShiftUIProvider } from "@stackshift-ui/system";
import { Image, Link } from "components/ui";
import { Components } from "components/list";
import Head from "next/head";

// global styles
import "vanilla-cookieconsent/dist/cookieconsent.css";
import "../styles/globals.css";

const Cookies = Components.cookies;

function App({ Component, pageProps }: AppProps) {
  const { seo = [], seoSchema = {}, preview, theme } = pageProps;

  const [themeConfig, setThemeConfig] = useState(theme);
  const [componentData, setComponentData] = React.useState(pageProps);

  const cookiesExcludedRoutes = [
    "/home",
    "/",
    "/studio/[[...index]]",
    "/success",
    "/no-preview",
  ];

  const router = useRouter();

  // patch: cleanup `secret=<secret>&slug=<slug>` when on preview mode
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      preview &&
      location.search?.includes("secret=") &&
      location.search?.includes("slug=")
    ) {
      router.push(`${window.location.pathname}`);
    }
  }, [preview, router]);

  // Load the saved theme. The theme editor was retired in December 2026, so the
  // site no longer watches for changes. `/api/site-data` is cached, so a new
  // theme can take a few minutes to reach visitors.
  useEffect(() => {
    fetchSiteData("theme", { preview })
      .then(setThemeConfig)
      .catch((error) => console.error(error));
  }, [preview]);

  // fetch cookies component
  useEffect(() => {
    try {
      fetchSiteData("cookies", { preview }).then((cookies) => {
        if (cookies) {
          if (!cookiesExcludedRoutes?.includes(router?.route)) {
            // Set cookies at the top level of data
            const data = {
              ...pageProps.data,
              cookies,
            };
            setComponentData({ ...pageProps, data });
          }
        }
      });
    } catch (error) {
      console.log(error);
    }
  }, []);

  return (
    <>
      <Head>
        <style>:root{setProjectTheme(themeConfig ?? defaultThemeConfig)}</style>
        {seo?.map((tags) => {
          if (tags?.key === "page-title") {
            return <title key={tags?.key}>{tags?.title}</title>;
          } else if (tags?.href) {
            return <link {...tags} key={tags?.key} />;
          } else if (tags) {
            return <meta {...tags} key={tags?.key} />;
          }
        })}
        {seoSchema && (
          <script
            key={seoSchema?.key}
            type="application/ld+json"
            dangerouslySetInnerHTML={seoSchema?.innerHTML}
          />
        )}
      </Head>
      <StackShiftUIProvider components={{ Image, Link }}>
        <Component {...pageProps} />
        {/* Render Cookies globally except on whitelisted routes */}
        {componentData?.data?.cookies?.[0] &&
          !cookiesExcludedRoutes.includes(router.route) && (
            <Cookies data={componentData?.data?.cookies?.[0]} />
          )}
      </StackShiftUIProvider>
    </>
  );
}

export default App;
