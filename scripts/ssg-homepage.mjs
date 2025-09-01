import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function main() {
    const serverEntryUrl = pathToFileURL(join(__dirname, '../dist/server/entry.mjs')).href;
    const { renderPage } = await import(serverEntryUrl);

    const pageContextInit = { urlOriginal: '/' };
    const pageContext = await renderPage(pageContextInit);

    if (!pageContext.httpResponse) {
        throw new Error('No httpResponse from renderPage for /');
    }

    const { body } = pageContext.httpResponse;
    if (typeof body !== 'string') {
        throw new Error('Expected body to be a string');
    }

    const outPath = join(__dirname, '../dist/client/index.html');
    writeFileSync(outPath, body);
    console.log('✅ Wrote prerendered homepage to', outPath);
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});


