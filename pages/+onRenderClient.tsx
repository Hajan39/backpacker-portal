import React from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';

export default function onRenderClient(pageContext: { Page: React.ComponentType; pageProps: unknown; isHydration: boolean }) {
    const { Page, pageProps, isHydration } = pageContext;
    const container = document.getElementById('root');
    if (!container) return;
    const page = <Page {...(pageProps as Record<string, unknown>)} />;
    if (isHydration) {
        hydrateRoot(container, page);
    } else {
        createRoot(container).render(page);
    }
}


