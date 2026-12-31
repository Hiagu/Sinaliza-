import { expect, test, type Page } from '@playwright/test';
import { skipTutorial } from './helpers';

/**
 * Auditoria visual: abre cada tela em varios tamanhos e procura problemas de uso:
 * rolagem para o lado, botoes cortados ou pequenos demais para o dedo e botoes
 * cobertos por outro elemento. Gera tambem um print de cada tela em test-results/telas.
 */
const SIZES = {
  'celular-320': { width: 320, height: 568 },
  'celular-360': { width: 360, height: 640 },
  'celular-390': { width: 390, height: 844 },
  'celular-deitado': { width: 667, height: 375 },
  tablet: { width: 768, height: 1024 },
  computador: { width: 1280, height: 800 },
} as const;

/** Lista, em linguagem simples, os problemas de layout da tela atual. */
async function layoutProblems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const problems: string[] = [];
    const vw = document.documentElement.clientWidth;
    const extra = document.documentElement.scrollWidth - vw;
    if (extra > 0) problems.push(`a página rola ${extra}px para o lado`);

    // Com uma janela aberta, so os controles dela importam
    const dialogs = [...document.querySelectorAll<HTMLElement>('[role=dialog]')];
    const root: ParentNode = dialogs.at(-1) ?? document;
    const controls = root.querySelectorAll<HTMLElement>('button, a[href], input:not([type=file]), select, textarea, [role=tab]');

    for (const el of controls) {
      // O mapa tem posicionamento proprio (pinos podem ficar na borda)
      if (el.closest('.leaflet-container') || el.classList.contains('sr-only')) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || getComputedStyle(el).visibility === 'hidden') continue;
      const name = (el.getAttribute('aria-label') || el.textContent || (el as HTMLInputElement).placeholder || el.tagName).trim().slice(0, 40);

      // Dentro de uma faixa que rola de lado (chips, abas, tabela) pode passar da borda
      let scroller: HTMLElement | null = el.parentElement;
      while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowX)) scroller = scroller.parentElement;
      const slides = !!scroller && scroller.scrollWidth > scroller.clientWidth;
      if (!slides && (r.right > vw + 1 || r.left < -1)) problems.push(`"${name}" cortado na lateral`);

      // Area de toque: conta a extensao invisivel ::after usada nos chips e botoes pequenos
      const after = getComputedStyle(el, '::after');
      const grow = after.content !== 'none' && after.position === 'absolute';
      const h = grow ? Math.max(r.height, parseFloat(after.height) || 0) : r.height;
      const inlineLink = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
      if (!inlineLink && h < 44) problems.push(`"${name}" tem só ${Math.round(h)}px de altura para o dedo`);

      // Texto maior que o proprio botao
      if (el.tagName === 'BUTTON' && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible')
        problems.push(`"${name}" com texto cortado`);

      // Coberto por outro elemento (so o que esta inteiro na tela e na area visivel de quem rola)
      if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > vw) continue;
      let clipped = false;
      for (let p = el.parentElement; p; p = p.parentElement) {
        const s = getComputedStyle(p);
        if (!/(auto|scroll|hidden)/.test(s.overflow + s.overflowX + s.overflowY)) continue;
        const c = p.getBoundingClientRect();
        if (r.top < c.top - 1 || r.bottom > c.bottom + 1 || r.left < c.left - 1 || r.right > c.right + 1) clipped = true;
      }
      if (clipped) continue;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      // Conteudo que passa por baixo do cabecalho/rodape fixo ao rolar e esperado
      const underBar = hit?.closest('footer, header, .sticky') && !el.closest('footer, header, .sticky');
      if (hit && !el.contains(hit) && !hit.contains(el) && !underBar) problems.push(`"${name}" coberto por outro elemento`);
    }
    // Texto que nao cabe: ajuda do campo, opcao escolhida e botoes "vazando"
    const ruler = document.createElement('canvas').getContext('2d')!;
    for (const el of root.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input[placeholder], select')) {
      const s = getComputedStyle(el);
      ruler.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
      const text = el instanceof HTMLSelectElement ? (el.selectedOptions[0]?.text ?? '') : el.placeholder;
      const room = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
      if (el.clientWidth && ruler.measureText(text).width > room + 1) problems.push(`texto "${text}" não cabe no campo`);
    }
    for (const el of root.querySelectorAll<HTMLElement>('button, a[href]')) {
      // So botoes com texto: os de icone tem area de toque invisivel maior que eles de proposito
      if (el.textContent?.trim() && !el.closest('.leaflet-container') && el.offsetWidth && el.scrollWidth > el.clientWidth + 1)
        problems.push(`texto de "${el.textContent?.trim().slice(0, 40)}" sai do botão`);
    }

    // Botoes de uma janela precisam estar a vista sem rolar
    const dialog = dialogs.at(-1);
    if (dialog?.getAttribute('aria-describedby')) {
      const box = dialog.getBoundingClientRect();
      for (const b of dialog.lastElementChild!.querySelectorAll('button')) {
        const r = b.getBoundingClientRect();
        if (r.bottom > box.bottom + 1 || r.bottom > innerHeight) problems.push(`botão "${b.textContent?.trim() || b.ariaLabel}" da janela fica fora da vista`);
      }
    }

    // Cada tela nova comeca no topo (as abas do painel rolam na mesma tela)
    if (!document.querySelector('[role=tablist]') && !dialog && scrollY > 4) problems.push(`a tela abriu rolada ${Math.round(scrollY)}px para baixo`);
    return [...new Set(problems)];
  });
}

async function audit(page: Page, size: string, screen: string) {
  // Espera animacoes de entrada (folha, janela) terminarem
  await page.waitForTimeout(600);
  await page.screenshot({ path: `test-results/telas/${size}-${screen}.png` });
  const found = await layoutProblems(page);
  expect.soft(found, `${screen} em ${size}`).toEqual([]);
}

for (const [size, viewport] of Object.entries(SIZES)) {
  test.describe(size, () => {
    test.use({ viewport, hasTouch: size !== 'computador', isMobile: size.startsWith('celular') });

    test('telas do cidadão', async ({ page }) => {
      await page.goto('/');
      await expect(page.getByRole('dialog')).toBeVisible();
      await audit(page, size, '01-boas-vindas');
      await page.getByRole('button', { name: 'Ver como usar' }).click();
      await audit(page, size, '02-tutorial');
      await page.getByRole('button', { name: 'Pular' }).click();
      await audit(page, size, '03-mapa');

      await page.getByRole('button', { name: 'Bairro', exact: true }).click();
      await audit(page, size, '04-bairros');
      await page.keyboard.press('Escape');

      await page.getByRole('radio', { name: 'Todos' }).click();
      await audit(page, size, '05-mapa-todos');

      await page.getByRole('button', { name: 'Reportar problema' }).click();
      await expect(page.getByText('Passo 1 de 4')).toBeVisible();
      await audit(page, size, '06-tipo');
      await page.getByRole('button', { name: /Buraco na rua/ }).click();
      await expect(page.getByText('Passo 2 de 4')).toBeVisible();
      await audit(page, size, '07-fotos');
      await page.getByRole('button', { name: 'Continuar sem foto' }).click();
      await expect(page.getByText('Está certo?')).toBeVisible();
      await audit(page, size, '08-local');
      await page.getByRole('button', { name: 'Sim, o local está certo' }).click();
      const other = page.getByRole('button', { name: 'É outro problema, continuar meu relato' });
      await expect(page.getByText('Passo 4 de 4').or(other)).toBeVisible();
      if (await other.isVisible()) {
        await audit(page, size, '09-parecido');
        await other.click();
      }
      await expect(page.getByText('Passo 4 de 4')).toBeVisible();
      await audit(page, size, '10-descricao');
      await page.getByRole('button', { name: 'Enviar relato' }).click();
      await expect(page.getByText('Seu protocolo')).toBeVisible();
      await audit(page, size, '11-confirmacao');
      const protocol = (await page.locator('.font-mono').first().textContent())!.trim();

      await page.goto(`/protocolo/${protocol}`);
      await expect(page.getByRole('heading', { name: 'Acompanhar relato' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Andamento', exact: true })).toBeVisible();
      await audit(page, size, '12-acompanhar');
      await page.goto('/ajuda');
      await audit(page, size, '13-ajuda');
      await page.goto('/privacidade');
      await audit(page, size, '14-privacidade');
    });

    test('telas do gestor', async ({ page }) => {
      await skipTutorial(page);
      await page.goto('/gestor');
      await audit(page, size, '20-login');
      await page.getByRole('button', { name: 'Entrar na demonstração' }).click();
      await expect(page.getByRole('list', { name: 'Fila de prioridade' })).toBeVisible();
      await audit(page, size, '21-painel');
      await page.getByRole('button', { name: 'Resolver' }).first().click();
      await audit(page, size, '22-resolver');
      await page.keyboard.press('Escape');
      const tabs = page.getByRole('tablist', { name: 'Seções do painel' });
      for (const [name, screen] of [
        [/Gráficos/, '23-graficos'],
        [/Bairros/, '24-bairros'],
        [/Histórico/, '25-historico'],
      ] as const) {
        await tabs.getByRole('tab', { name }).click();
        await audit(page, size, screen);
      }
    });
  });
}
