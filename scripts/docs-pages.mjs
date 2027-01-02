/** Turning FlintTrade's Markdown files into this site's pages. No files are read here. */

import path from 'node:path';

/** Pages from the repository's root. Everything under docs/ is published too. */
export const ROOT_PAGES = ['CHANGELOG.md', 'CODE_OF_CONDUCT.md', 'CONTRIBUTING.md', 'DISCLAIMER.md', 'ROADMAP.md', 'SECURITY.md'];

/** docs/learn/lessons/04-costs.md is /docs/learn/04-costs, and a README is its folder's own page. */
export function slugFor(sourcePath) {
  const slug = sourcePath
    .replace(/^docs\//, '')
    .replace(/^learn\/lessons\//, 'learn/')
    .replace(/\.md$/, '')
    .toLowerCase()
    .replaceAll('_', '-')
    .replace(/(^|\/)readme$/, '');
  return slug || 'index';
}

export const urlFor = (slug) => (slug === 'index' ? '/docs' : `/docs/${slug}`);

export function areaFor(slug) {
  if (/^guide(\/|$)/.test(slug)) return 'Guide';
  if (/^learn(\/|$)/.test(slug)) return 'Learn';
  return 'Docs';
}

/** The `key: value` lines between a page's two `---`. */
export function frontMatter(markdown) {
  const block = markdown.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  return Object.fromEntries(
    block.split('\n').map((line) => line.match(/^(\w+):\s*(.+)$/)).filter(Boolean)
      .map(([, key, value]) => [key, value.trim().replace(/^(["'])(.*)\1$/, '$2')]),
  );
}

export const withoutFrontMatter = (markdown) => markdown.replace(/^---\n[\s\S]*?\n---\n+/, '');

export function plainText(markdown) {
  return markdown
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/[*~]|(?<!\w)_|_(?!\w)/g, '')
    .trim();
}

/** The first paragraph of prose, for search engines and search results. */
export function descriptionFor(markdown) {
  const paragraph = markdown
    .replace(/^#\s.+$/m, '')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .find((part) => part && !/^(```|[|<#!])/.test(part));
  const text = plainText((paragraph ?? '').replace(/^>\s*/gm, '')).replace(/\s+/g, ' ');
  return text.length <= 180 ? text : `${text.slice(0, 179).replace(/\s+\S*$/, '')}…`;
}

export function headingsFor(markdown) {
  return [...markdown.matchAll(/^#{2,4}\s+(.+)$/gm)].map((match) => plainText(match[1]));
}

/**
 * Where a link in a FlintTrade file goes on this site: to a page here, to a
 * picture, or to the file on GitHub. Links with a scheme, a / or a # stay.
 *
 * @param kindOf 'tree' for a folder, 'blob' for a file, null for neither.
 */
export function siteLink(target, sourcePath, { pages, kindOf, githubUrl }) {
  if (/^(?:[a-z]+:|#|\/)/i.test(target)) return target;
  const [, file, anchor] = target.match(/^([^#]*)(#.*)?$/);
  const repoPath = path.posix.normalize(path.posix.join(path.posix.dirname(sourcePath), file)).replace(/\/$/, '');

  const page = pages.get(repoPath) ?? pages.get(`${repoPath}/README.md`);
  if (page) return urlFor(page) + (anchor ?? '');
  if (repoPath === 'docs/learn/lessons') return '/docs/learn#all-lessons';
  if (repoPath.startsWith('docs/screenshots/')) return `/flinttrade/screenshots/${path.posix.basename(repoPath)}`;

  const kind = repoPath.startsWith('..') ? null : kindOf(repoPath);
  if (kind === null) throw new Error(`${sourcePath} links to ${target}, which does not exist.`);
  return `${githubUrl(kind, repoPath)}${anchor ?? ''}`;
}

/** A page's Markdown with links that work on this site. */
export const withSiteLinks = (markdown, sourcePath, links) =>
  markdown.replace(/\]\(([^)\s]+)\)/g, (_, target) => `](${siteLink(target, sourcePath, links)})`);

/** The first table of a page, which the home page shows too. */
export function firstTable(markdown, sourcePath, links) {
  const lines = markdown.split('\n');
  const start = lines.findIndex((line, index) => line.startsWith('|') && /^\|[\s|:-]+\|$/.test(lines[index + 1] ?? ''));
  if (start === -1) throw new Error(`${sourcePath} has no table; the home page shows it.`);
  const cells = (line) => line.split('|').slice(1, -1).map((cell) => {
    const target = cell.match(/^\s*\[[^\]]+\]\(([^)]+)\)/)?.[1];
    return { text: plainText(cell), ...(target ? { href: siteLink(target, sourcePath, links) } : {}) };
  });
  const end = lines.findIndex((line, index) => index > start && !line.startsWith('|'));
  return {
    headings: cells(lines[start]).map(({ text }) => text),
    rows: lines.slice(start + 2, end === -1 ? undefined : end).map(cells),
  };
}
