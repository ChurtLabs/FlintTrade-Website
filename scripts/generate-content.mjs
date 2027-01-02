/**
 * Write the site's docs pages, search index and llms files from the FlintTrade
 * checkout in .flinttrade/. Every Markdown file under docs/ becomes a page, so
 * a new one needs no change here.
 */

import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  ROOT_PAGES, areaFor, descriptionFor, firstTable, frontMatter, headingsFor, plainText, slugFor, urlFor, withSiteLinks, withoutFrontMatter,
} from './docs-pages.mjs';
import { flinttradeCommit, flinttradeRoot, siteRoot } from './flinttrade-source.mjs';

const contentRoot = path.join(siteRoot, 'content/docs');
const generatedRoot = path.join(siteRoot, 'src/generated');
const publicRoot = path.join(siteRoot, 'public');

const repository = JSON.parse(readFileSync(path.join(siteRoot, 'package.json'), 'utf8')).repository.replace(/-Website$/, '');
const commit = flinttradeCommit();
const read = (file) => readFileSync(path.join(flinttradeRoot, file), 'utf8').replaceAll('\r\n', '\n');
const kindOf = (file) => {
  const found = statSync(path.join(flinttradeRoot, file), { throwIfNoEntry: false });
  return found ? (found.isDirectory() ? 'tree' : 'blob') : null;
};
function write(file, content) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, content);
}
const writeJson = (file, value) => write(file, `${JSON.stringify(value, null, 2)}\n`);

const sources = [
  ...readdirSync(path.join(flinttradeRoot, 'docs'), { recursive: true })
    .map((file) => `docs/${file.split(path.sep).join('/')}`)
    .filter((file) => file.endsWith('.md'))
    .sort(),
  ...ROOT_PAGES.filter((file) => kindOf(file) === 'blob'),
];
const pages = new Map(sources.map((file) => [file, slugFor(file)]));
const links = { pages, kindOf, githubUrl: (kind, file) => `${repository}/${kind}/${commit}/${file}` };

for (const made of [contentRoot, generatedRoot, path.join(publicRoot, 'flinttrade')]) rmSync(made, { recursive: true, force: true });

const lessons = sources.filter((file) => file.startsWith('docs/learn/lessons/')).map((file) => {
  const { title, minutes } = frontMatter(read(file));
  if (!title || !minutes) throw new Error(`${file} needs a title and minutes.`);
  return { title, minutes: Number(minutes), url: urlFor(pages.get(file)) };
});

const docs = sources.map((sourcePath) => {
  const raw = read(sourcePath);
  const slug = pages.get(sourcePath);
  let content = withoutFrontMatter(raw);
  if (slug === 'learn') {
    const list = lessons.map(({ title, minutes, url }, index) => `${index + 1}. [${title}](${url}), ${minutes} minutes`);
    content = `${content.trimEnd()}\n\n## All lessons\n\n${list.join('\n')}\n`;
  }
  const title = frontMatter(raw).title ?? plainText(content.match(/^#\s+(.+)$/m)?.[1] ?? slug);
  const description = descriptionFor(content);

  // A page that has pages below it goes into their folder, which puts it at the top of them.
  const isFolder = [...pages.values()].some((other) => other.startsWith(`${slug}/`));
  const body = withSiteLinks(content.replace(/^#\s+.+\n+/m, ''), sourcePath, links);
  write(
    path.join(contentRoot, `${isFolder ? `${slug}/index` : slug}.md`),
    `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\n---\n${body.trim()}\n`,
  );
  return { slug, title, description, area: areaFor(slug), sourcePath, url: urlFor(slug), headings: headingsFor(content), content };
});

const meta = (folder, value) => writeJson(path.join(contentRoot, folder, 'meta.json'), value);
meta('', {
  title: 'FlintTrade Docs',
  pages: [
    'index', 'guide', 'learn',
    ...['install', 'remote', 'disclaimer'].filter((slug) => docs.some((doc) => doc.slug === slug)),
    '---For developers---', '...',
  ],
});
meta('guide', { title: 'Guide', pages: ['first-day', 'brokers', 'static-ip', 'going-live', 'problems', '...'] });
meta('guide/brokers', { title: 'Brokers' });
meta('learn', { title: 'Learn', pages: ['words', '...'] });

// The `name` and `description` lines of every crate.
const crates = ['crates', 'apps/desk'].flatMap((folder) => readdirSync(path.join(flinttradeRoot, folder))
  .filter((name) => kindOf(`${folder}/${name}/Cargo.toml`) === 'blob')
  .map((name) => {
    const manifest = read(`${folder}/${name}/Cargo.toml`);
    const line = (key) => manifest.match(new RegExp(`^${key} = "(.*)"$`, 'm'))?.[1];
    return { name: line('name'), path: `${folder}/${name}`, description: line('description') ?? '' };
  }));

const version = read('VERSION').trim().replace(/^v/, '');
writeJson(path.join(generatedRoot, 'version.json'), { version });
writeJson(path.join(generatedRoot, 'docs-index.json'), { version, docs, crates });
writeJson(path.join(generatedRoot, 'guide.json'), {
  status: firstTable(read('docs/guide/README.md'), 'docs/guide/README.md', links),
  brokers: firstTable(read('docs/guide/brokers/README.md'), 'docs/guide/brokers/README.md', links),
  lessons,
});

cpSync(path.join(flinttradeRoot, 'docs/assets/logo.svg'), path.join(publicRoot, 'flinttrade/logo.svg'));
cpSync(path.join(flinttradeRoot, 'docs/screenshots'), path.join(publicRoot, 'flinttrade/screenshots'), { recursive: true });

const index = ['# FlintTrade', '', `Version: ${version}`, '', ...docs.map(({ title, url, description }) => `- [${title}](${url}): ${description}`)];
write(path.join(publicRoot, 'llms.txt'), `${index.join('\n')}\n`);
write(
  path.join(publicRoot, 'llms-full.txt'),
  `${index.join('\n')}\n${docs.map(({ title, sourcePath, content }) => `\n## ${title}\n\nSource: ${sourcePath}\n\n${content.trim()}\n`).join('')}`,
);
console.log(`[generate-content] ${docs.length} pages from FlintTrade ${commit.slice(0, 9)}`);
