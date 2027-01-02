// Tokens de cor Material 3 (spec 2025 / Expressive) gerados com a biblioteca oficial do Google.
// Carregado por scripts/gen-theme.ts via Vite (a biblioteca usa imports sem extensao).
import {
  argbFromHex,
  Blend,
  DynamicScheme,
  Hct,
  hexFromArgb,
  MaterialDynamicColors,
  SchemeFidelity,
  TonalPalette,
} from '@material/material-color-utilities';

/** Anil do Sinaliza (cor-semente). Fidelity preserva o croma da marca. */
const SEED = '#34489e';

/** Fundos creme: os papeis neutros saem desta paleta, nos tons padrao do Material 3. */
const CREAM = { hue: 90, chroma: 12 };

// papel: [tom no claro, tom no escuro]
const SURFACES: Record<string, [number, number]> = {
  surface: [98, 6], surfaceDim: [87, 6], surfaceBright: [98, 24], surfaceVariant: [90, 30],
  surfaceContainerLowest: [100, 4], surfaceContainerLow: [96, 10], surfaceContainer: [94, 12],
  surfaceContainerHigh: [92, 17], surfaceContainerHighest: [90, 22],
  onSurface: [10, 90], onSurfaceVariant: [30, 80], outline: [50, 60], outlineVariant: [80, 30],
  inverseSurface: [20, 90], inverseOnSurface: [95, 20],
};

/** Cores-base das categorias; sao harmonizadas com a semente para conviver no mesmo tema. */
const CATEGORIES: Record<string, string> = {
  buraco: '#c0392b',
  iluminacao: '#e0a100',
  lixo: '#3d8b37',
  acessibilidade: '#1a73e8',
  dengue: '#8e44ad',
  outro: '#6b7280',
};

const ROLES = [
  'primary', 'onPrimary', 'primaryContainer', 'onPrimaryContainer',
  'secondary', 'onSecondary', 'secondaryContainer', 'onSecondaryContainer',
  'tertiary', 'onTertiary', 'tertiaryContainer', 'onTertiaryContainer',
  'error', 'onError', 'errorContainer', 'onErrorContainer',
  'surface', 'onSurface', 'surfaceVariant', 'onSurfaceVariant',
  'surfaceDim', 'surfaceBright',
  'surfaceContainerLowest', 'surfaceContainerLow', 'surfaceContainer', 'surfaceContainerHigh', 'surfaceContainerHighest',
  'outline', 'outlineVariant', 'inverseSurface', 'inverseOnSurface', 'inversePrimary', 'scrim', 'shadow',
] as const;

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
const colors = new MaterialDynamicColors();

function scheme(isDark: boolean): DynamicScheme {
  return new SchemeFidelity(Hct.fromInt(argbFromHex(SEED)), isDark, 0, '2025', 'phone');
}

function block(isDark: boolean): string {
  const s = scheme(isDark);
  const cream = TonalPalette.fromHueAndChroma(CREAM.hue, CREAM.chroma);
  const lines: string[] = [];
  for (const role of ROLES) {
    const dc = (colors as unknown as Record<string, () => { getArgb(s: DynamicScheme): number }>)[role]();
    const tones = SURFACES[role];
    // No claro, o botao principal usa exatamente o anil escolhido
    const argb = role === 'primary' && !isDark ? argbFromHex(SEED) : tones ? cream.tone(tones[isDark ? 1 : 0]) : dc.getArgb(s);
    lines.push(`  --md-sys-color-${kebab(role)}: ${hexFromArgb(argb)};`);
  }
  // Cores personalizadas (convencao M3 de "custom colors"): cor, on, container, on-container
  const seed = argbFromHex(SEED);
  for (const [id, hex] of Object.entries(CATEGORIES)) {
    const harmonized = id === 'outro' ? argbFromHex(hex) : Blend.harmonize(argbFromHex(hex), seed);
    const p = TonalPalette.fromInt(harmonized);
    const [c, on, cont, onCont] = isDark ? [80, 20, 30, 90] : [40, 100, 90, 10];
    lines.push(`  --md-cat-${id}: ${hexFromArgb(p.tone(c))};`);
    lines.push(`  --md-cat-${id}-on: ${hexFromArgb(p.tone(on))};`);
    lines.push(`  --md-cat-${id}-container: ${hexFromArgb(p.tone(cont))};`);
    lines.push(`  --md-cat-${id}-on-container: ${hexFromArgb(p.tone(onCont))};`);
  }
  return lines.join('\n');
}

export function buildThemeCss(): string {
  return `/* Gerado por scripts/gen-theme.ts — nao edite a mao. Semente ${SEED}, SchemeFidelity, spec 2025. */
:root {
  color-scheme: light;
${block(false)}
}

@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
${block(true).replace(/^/gm, '  ')}
  }
}
`;
}
