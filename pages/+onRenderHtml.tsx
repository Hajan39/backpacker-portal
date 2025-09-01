import React from 'react';
import { renderToString } from 'react-dom/server';
import { escapeInject, dangerouslySkipEscape } from 'vike/server';

export default function onRenderHtml(pageContext: { Page: React.ComponentType; pageProps: unknown; documentProps?: { title?: string; description?: string } }) {
  const { Page, pageProps } = pageContext;
  const pageHtml = renderToString(<Page {...(pageProps as Record<string, unknown>)} />);

  const title = pageContext.documentProps?.title || 'Backpacker Portal';
  const desc = pageContext.documentProps?.description || 'Connect with fellow travelers worldwide.';

  const documentHtml = escapeInject`<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${title}</title>
      <meta name="description" content="${desc}" />
    </head>
    <body>
      <div id="root">${dangerouslySkipEscape(pageHtml)}</div>
    </body>
  </html>`;

  return {
    documentHtml,
  };
}


