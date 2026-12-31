import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8');
const [lightCss, darkCss] = css.split('@media (prefers-color-scheme: dark)');

function tokens(block: string): Record<string, string> {
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS: [string, string][] = [
  ['md-sys-color-on-primary', 'md-sys-color-primary'],
  ['md-sys-color-on-primary-container', 'md-sys-color-primary-container'],
  ['md-sys-color-on-secondary-container', 'md-sys-color-secondary-container'],
  ['md-sys-color-on-surface', 'md-sys-color-surface'],
  ['md-sys-color-on-surface-variant', 'md-sys-color-surface'],
  ['md-sys-color-on-surface-variant', 'md-sys-color-surface-container-high'],
  ['md-sys-color-on-error-container', 'md-sys-color-error-container'],
  ['md-sys-color-inverse-on-surface', 'md-sys-color-inverse-surface'],
  ...['buraco', 'iluminacao', 'lixo', 'acessibilidade', 'dengue', 'outro'].flatMap((c): [string, string][] => [
    [`md-cat-${c}-on`, `md-cat-${c}`],
    [`md-cat-${c}-on-container`, `md-cat-${c}-container`],
  ]),
];

describe.each([
  ['claro', tokens(lightCss)],
  ['escuro', tokens(darkCss)],
])('tema %s', (_name, t) => {
  it.each(PAIRS)('%s sobre %s tem contraste AA (>= 4.5:1)', (fg, bg) => {
    expect(t[fg], fg).toBeDefined();
    expect(t[bg], bg).toBeDefined();
    expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
  });
});
