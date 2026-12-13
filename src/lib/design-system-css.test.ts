import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// FlintTrade's terminal checks its own use of the shared design-system CSS.
// The site's half of that contract moved here with the site.
describe('design-system extraction contract', () => {
  it('has the site consume shared tokens, glass, and cinematic CSS from the FlintTrade checkout', () => {
    const siteCss = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8');

    expect(siteCss).toContain("@import '@flinttrade/design-system/tokens.css'");
    expect(siteCss).toContain("@import '@flinttrade/design-system/glass.css'");
    expect(siteCss).toContain("@import '@flinttrade/design-system/cinematic.css'");
    expect(siteCss).toContain("@source '../../.flinttrade/packages/core/design-system/src/**/*.{ts,tsx,css}'");
    expect(siteCss).toContain("@source '../../.flinttrade/packages/core/design-system/src/components/**/*.{ts,tsx}'");
  });
});
