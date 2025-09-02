import React from 'react';
import { renderToString } from 'react-dom/server';
import { escapeInject, dangerouslySkipEscape } from 'vike/server';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

export default function onRenderHtml(pageContext: any) {
  const { Page, pageProps } = pageContext;
  const pageHtml = renderToString(<Page {...(pageProps as Record<string, unknown>)} />);

  const title = pageContext.documentProps?.title || 'Backpacker Portal';
  const desc = pageContext.documentProps?.description || 'Connect with fellow travelers worldwide.';

  // Inline CSS z předem vygenerovaného Tailwind souboru (build:ssg-css)
  const ssgCssPath = resolve(process.cwd(), 'dist/ssg.css');
  const ssgCss = existsSync(ssgCssPath) ? readFileSync(ssgCssPath, 'utf-8') : '';

  const documentHtml = escapeInject`<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${title}</title>
      <meta name="description" content="${desc}" />
      ${dangerouslySkipEscape(ssgCss ? `<style>${ssgCss}</style>` : '')}
    </head>
    <body>
      <div id="root">${dangerouslySkipEscape(pageHtml)}</div>
    </body>
  </html>`;

  return {
    documentHtml,
  };
}


