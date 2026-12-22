import { createFromSource } from 'fumadocs-core/search/server';

import { source } from '@/lib/source';

// Written to /search-index.json at build time. The search dialog downloads it
// once and searches in the browser, so search needs no server.
export const revalidate = false;

export const { staticGET: GET } = createFromSource(source, {
  language: 'english',
});
