import generated from '@/generated/docs-index.json';

export interface DocEntry {
  slug: string;
  title: string;
  description: string;
  area: string;
  sourcePath: string;
  url: string;
  headings: string[];
  content: string;
}

export interface CrateEntry {
  name: string;
  path: string;
  description: string;
}

export const docsIndex = generated as { version: string; docs: DocEntry[]; crates: CrateEntry[] };

export interface SearchResult {
  slug: string;
  title: string;
  description: string;
  sourcePath: string;
  url: string;
  highlights: string[];
}

function normalise(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9./_-]+/g, ' ').trim();
}

/**
 * Every page's text, ready to search. Built once when the module loads: the
 * free Cloudflare plan gives a request 10 ms of processor time, and normalising
 * all pages alone takes longer than that.
 */
const searchable = docsIndex.docs.map((entry) => ({
  entry,
  fields: [
    [12, normalise(entry.title)],
    [7, normalise(entry.description)],
    [5, normalise(entry.headings.join(' '))],
    [4, normalise(entry.sourcePath)],
    [1, normalise(entry.content)],
  ] as const,
}));

/** The eight pages that hold most of the words asked for, titles counting most. */
export function searchDocs(query: string): SearchResult[] {
  const words = normalise(query).split(' ').filter(Boolean);
  return searchable
    .map(({ entry, fields }) => ({
      entry,
      score: words.reduce((sum, word) => sum + fields.reduce((part, [weight, text]) => part + (text.includes(word) ? weight : 0), 0), 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.entry.title.localeCompare(b.entry.title))
    .slice(0, 8)
    .map(({ entry: { slug, title, description, sourcePath, url, content } }) => ({
      slug, title, description, sourcePath, url, highlights: highlights(content, words),
    }));
}

function highlights(content: string, words: string[]): string[] {
  const found: string[] = [];
  for (const line of content.split('\n')) {
    const text = normalise(line);
    if (words.some((word) => text.includes(word)) && found.push(line.trim().slice(0, 220)) === 3) break;
  }
  return found;
}

export function getDoc(slug: string): DocEntry | undefined {
  const wanted = slug.replace(/^\/?docs\//, '').replace(/^\/+|\/+$/g, '') || 'index';
  return docsIndex.docs.find((entry) => entry.slug === wanted);
}

/** Which part of FlintTrade a path belongs to, and how to check a change there. */
export function explainPath(path: string): string {
  const clean = path.replace(/^\.?\/+/, '').replace(/\/+$/, '');
  const inside = (folder: string) => clean === folder || clean.startsWith(`${folder}/`);
  const crate = docsIndex.crates.find((entry) => inside(entry.path));
  const about = crate ? `${clean} is part of ${crate.name}: ${crate.description}.` : '';

  if (inside('apps/desk')) {
    return [about || `${clean} is part of the desk, the app people use.`, 'The desk has a Cargo workspace of its own. Run `cargo test --locked` inside apps/desk.'].join(' ');
  }
  if (crate) return `${about} Run \`cargo test -p ${crate.name}\`.`;
  if (inside('docs')) return `${clean} is documentation. This site publishes docs/ from FlintTrade's main branch.`;
  if (inside('.github')) return `${clean} sets up GitHub: workflows and templates.`;
  return `${clean} is not in a crate. Start with docs/DEVELOPER_GUIDE.md.`;
}
