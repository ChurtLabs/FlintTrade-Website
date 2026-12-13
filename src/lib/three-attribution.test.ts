import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const expectedThreeLicence = `The MIT License

Copyright © 2010-2026 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
`;

describe('Three.js bundled-library attribution', () => {
  it('ships the exact Three.js MIT licence and names it in this repository\'s NOTICE', () => {
    // The site ships three.js, so its attribution lives here, not in FlintTrade.
    const siteRoot = process.cwd();
    const licencePath = resolve(siteRoot, 'public', 'licenses', 'three-LICENSE');
    const noticePath = resolve(siteRoot, 'NOTICE');

    expect(existsSync(licencePath)).toBe(true);
    if (!existsSync(licencePath)) return;
    expect(readFileSync(licencePath, 'utf8')).toBe(expectedThreeLicence);

    // The NOTICE names the revision the site actually depends on (0.187.0 is r187).
    const manifest = JSON.parse(readFileSync(resolve(siteRoot, 'package.json'), 'utf8')) as {
      dependencies: Record<string, string>;
    };
    const revision = /^0\.(\d+)\.\d+$/.exec(manifest.dependencies.three)?.[1];
    expect(revision).toBeDefined();

    const notice = readFileSync(noticePath, 'utf8');
    expect(notice).toContain(`- Three.js r${revision} (MIT) — Copyright © 2010-2026 three.js authors`);
    expect(notice).toContain('`public/licenses/three-LICENSE`');
  });
});
