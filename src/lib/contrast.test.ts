import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');

function theme(selector: string): Record<string, string> {
  const block = css.match(new RegExp(`^${selector} \\{\\n([\\s\\S]*?)\\n\\}`, 'm'))![1]!;
  return Object.fromEntries([...block.matchAll(/(--[\w-]+): (#[0-9a-f]{6});/g)].map(([, name, value]) => [name, value]));
}

/** WCAG 2.1 relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const value = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(one: string, other: string): number {
  const [light, dark] = [luminance(one), luminance(other)].sort((a, b) => b - a);
  return (light! + 0.05) / (dark! + 0.05);
}

const light = theme(':root');
describe.each([['light', light], ['dark', { ...light, ...theme('html\\.dark') }]])('the %s colours', (_, colours) => {
  const text = ['muted', 'text-secondary', 'accent', 'hero-copy', 'hero-disclaimer', 'slogan-1', 'slogan-2', 'slogan-3', 'slogan-4', 'slogan-5'];

  it.each(text)('make %s readable on the page and on a card', (name) => {
    for (const surface of ['background', 'surface-card']) {
      expect(contrast(colours[`--site-${name}`]!, colours[`--site-${surface}`]!), surface).toBeGreaterThanOrEqual(4.5);
    }
  });
});
