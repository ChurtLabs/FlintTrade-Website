import { expect, it } from 'vitest';

import { explainPath, getDoc, searchDocs } from './docs';

it('finds a page by its address, and none by a wrong one', () => {
  expect(getDoc('/docs/guide/')?.sourcePath).toBe('docs/guide/README.md');
  expect(getDoc('')?.slug).toBe('index');
  expect(getDoc('no-such-page')).toBeUndefined();
  expect(searchDocs('qqqzzz')).toEqual([]);
});

it('names the crate a path belongs to and its test', () => {
  expect(explainPath('crates/core/src/lib.rs')).toContain('cargo test -p flinttrade-core`');
  expect(explainPath('./crates/engine')).toContain('flinttrade-engine');
  expect(explainPath('apps/desk/core/src/lib.rs')).toMatch(/flinttrade-desk-core.*inside apps\/desk/);
  expect(explainPath('VERSION')).toContain('not in a crate');
});
