import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { ReactNode } from 'react';

export default function Root({ children }: { children: ReactNode }) {
  const { bodyAttributes, bodyNodes, htmlAttributes, headNodes } = useServerDocumentContext();
  const baseUrl = process.env.EXPO_PUBLIC_BASE_URL || '';

  return (
    <html lang="vi" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <title>Mây Cafe and tea</title>
        <meta name="description" content="Đặt món và quản lý bàn nhanh tại Mây Cafe and tea" />
        <meta name="theme-color" content="#DCE8C9" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Mây Cafe" />
        <link rel="manifest" href={`${baseUrl}/manifest.json`} />
        <link rel="apple-touch-icon" sizes="180x180" href={`${baseUrl}/apple-touch-icon.png`} />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}

const responsiveBackground = `
html, body, #root {
  height: 100%;
  height: 100dvh;
}
html, body {
  overscroll-behavior-y: none;
  -webkit-tap-highlight-color: transparent;
}
@media (max-width: 767px) {
  [role="tablist"] {
    height: auto !important;
    min-height: 64px;
    padding-top: 6px !important;
    padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px)) !important;
    box-sizing: border-box;
  }
}
body {
  background-color: #DCE8C9;
  background-image:
    radial-gradient(circle at 12% 18%, rgba(219, 78, 130, 0.16) 0, rgba(219, 78, 130, 0.16) 7px, transparent 8px),
    radial-gradient(circle at 86% 24%, rgba(77, 126, 48, 0.16) 0, rgba(77, 126, 48, 0.16) 6px, transparent 7px),
    radial-gradient(circle at 28% 76%, rgba(77, 126, 48, 0.13) 0, rgba(77, 126, 48, 0.13) 7px, transparent 8px),
    radial-gradient(circle at 74% 82%, rgba(219, 78, 130, 0.14) 0, rgba(219, 78, 130, 0.14) 6px, transparent 7px);
  background-size: 140px 140px;
}`;
