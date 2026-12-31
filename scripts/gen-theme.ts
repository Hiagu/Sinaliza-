// Gera src/styles/theme.css com os tokens de cor Material 3. Uso: npm run theme
import { writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// @material/material-color-utilities usa imports relativos sem extensao (pensados para bundlers).
// Este hook do Node tenta de novo com ".js" quando o caminho relativo nao e encontrado.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      if (/^\.\.?\//.test(specifier) && !specifier.endsWith('.js')) return nextResolve(`${specifier}.js`, context);
      throw err;
    }
  },
});

const { buildThemeCss } = await import('./theme-tokens.ts');
writeFileSync('src/styles/theme.css', buildThemeCss());
console.log('Tema gerado em src/styles/theme.css');
