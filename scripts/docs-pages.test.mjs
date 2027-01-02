import { describe, expect, it } from 'vitest';

import { descriptionFor, firstTable, frontMatter, siteLink, slugFor } from './docs-pages.mjs';

const links = {
  pages: new Map([['docs/API.md', 'api'], ['docs/guide/README.md', 'guide'], ['DISCLAIMER.md', 'disclaimer']]),
  kindOf: (file) => ({ 'crates/core': 'tree', 'Cargo.toml': 'blob' })[file] ?? null,
  githubUrl: (kind, file) => `https://github.example/${kind}/${file}`,
};

it('names each page after its file', () => {
  expect(slugFor('docs/README.md')).toBe('index');
  expect(slugFor('docs/guide/brokers/README.md')).toBe('guide/brokers');
  expect(slugFor('docs/learn/lessons/04-costs.md')).toBe('learn/04-costs');
  expect(slugFor('docs/ORDER_SAFETY.md')).toBe('order-safety');
  expect(slugFor('DISCLAIMER.md')).toBe('disclaimer');
});

describe('links', () => {
  const from = (target) => siteLink(target, 'docs/guide/first-day.md', links);

  it('stay on the site when the page is here', () => {
    expect(from('../API.md#errors')).toBe('/docs/api#errors');
    expect(from('README.md')).toBe('/docs/guide');
    expect(from('../guide/')).toBe('/docs/guide');
    expect(from('../../DISCLAIMER.md')).toBe('/docs/disclaimer');
    expect(from('../screenshots/desk.png')).toBe('/flinttrade/screenshots/desk.png');
  });

  it('go to GitHub for the rest of the repository', () => {
    expect(from('../../crates/core')).toBe('https://github.example/tree/crates/core');
    expect(from('../../Cargo.toml')).toBe('https://github.example/blob/Cargo.toml');
  });

  it('are left alone when they are complete', () => {
    for (const target of ['https://a.example/b', 'mailto:a@b.example', '#here', '/docs/x']) expect(from(target)).toBe(target);
  });

  it('stop the build when they lead nowhere', () => {
    expect(() => from('gone.md')).toThrow('gone.md');
    expect(() => from('../../../outside')).toThrow('does not exist');
  });
});

it('describes a page by its first paragraph, cut between words', () => {
  expect(descriptionFor('# Title\n\n![x](y.png)\n\nRead `this_name` and [that](x.md).\n\nMore.')).toBe('Read this_name and that.');
  const long = descriptionFor(`# T\n\n${'word '.repeat(60)}`);
  expect(long).toMatch(/^(word )+word…$/);
  expect(long.length).toBeLessThanOrEqual(180);
});

it('reads front matter and the first table', () => {
  expect(frontMatter('---\ntitle: "A: b"\nminutes: 5\n---\n# X')).toEqual({ title: 'A: b', minutes: '5' });
  expect(firstTable('x\n\n| What | Today |\n|---|---|\n| [API](../API.md) | *Works* |\n\ny', 'docs/guide/README.md', links)).toEqual({
    headings: ['What', 'Today'],
    rows: [[{ text: 'API', href: '/docs/api' }, { text: 'Works' }]],
  });
});
