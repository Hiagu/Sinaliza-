import { expect, test, type Page } from '@playwright/test';
import { expectNoHorizontalScroll, expectNotCovered, fakePhoto, skipTutorial } from './helpers';

/** Vai do mapa ate o passo "Onde fica?" escolhendo "Buraco na rua" e pulando as fotos. */
async function goToLocationStep(page: Page) {
  await page.goto('/reportar');
  await page.getByRole('button', { name: /Buraco na rua/ }).click();
  await expect(page.getByText('Passo 2 de 4')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar sem foto' }).click();
  await expect(page.getByText('Passo 3 de 4')).toBeVisible();
}

test.describe('primeira visita', () => {
  test('mostra o boas-vindas e percorre o guia até o fim', async ({ page }) => {
    await page.goto('/');
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Bem-vindo ao Sinaliza' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Ver como usar' }).click();
    await expect(dialog.getByText('Passo 1 de 8')).toBeVisible();
    for (let i = 2; i <= 8; i++) {
      await dialog.getByRole('button', { name: 'Próximo' }).click();
      await expect(dialog.getByText(`Passo ${i} de 8`)).toBeVisible();
    }
    await dialog.getByRole('button', { name: 'Começar' }).click();
    await expect(dialog).toBeHidden();

    // Nao aparece de novo
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Bem-vindo ao Sinaliza' })).toBeHidden();
  });

  test('"Pular" fecha o guia', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Pular' }).click();
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});

test.describe('mapa público', () => {
  test.beforeEach(async ({ page }) => {
    await skipTutorial(page);
    await page.goto('/');
    await expect(page.getByRole('region', { name: 'Mapa de relatos' })).toBeVisible();
  });

  test('cabe na tela sem rolar para o lado', async ({ page }) => {
    await expectNoHorizontalScroll(page);
  });

  test('filtro de situação: resolvidos mostram o ícone de feito e o aviso dos 30 dias', async ({ page }) => {
    const group = page.getByRole('radiogroup', { name: 'Situação dos relatos' });
    await group.getByRole('radio', { name: 'Resolvidos' }).click();
    await expect(group.getByRole('radio', { name: 'Resolvidos' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByText(/Resolvidos ficam no mapa por 30 dias/)).toBeVisible();
    await expect(page.locator('.snz-pin.is-resolved').first()).toBeAttached();

    await group.getByRole('radio', { name: 'Abertos' }).click();
    await expect(page.getByText(/Resolvidos ficam no mapa por 30 dias/)).toBeHidden();
  });

  test('o texto dos botões de situação não pula ao trocar a seleção', async ({ page }) => {
    const todos = page.getByRole('radio', { name: 'Todos' });
    const textX = () => todos.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el.lastChild!);
      return range.getBoundingClientRect().left;
    });
    const before = await textX();
    await todos.click();
    await expect(todos).toHaveAttribute('aria-checked', 'true');
    expect(Math.abs((await textX()) - before)).toBeLessThan(1);
  });

  test('escolher bairro: a busca fica no topo e filtra a lista', async ({ page }) => {
    await page.getByRole('button', { name: 'Bairro', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Escolha o bairro' });
    await expect(sheet).toBeVisible();

    // Rola a lista ate o fim: o campo de busca continua visivel
    await sheet.evaluate((el) => el.scrollTo(0, el.scrollHeight));
    await expect(sheet.getByLabel('Pesquisar bairro')).toBeInViewport();

    await sheet.getByLabel('Pesquisar bairro').fill('cen');
    await expect(sheet.getByRole('button', { name: 'Centro' })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Anajás' })).toBeHidden();
    await sheet.getByRole('button', { name: 'Centro' }).click();
    await expect(sheet).toBeHidden();
    await expect(page.getByRole('button', { name: 'Centro', exact: true })).toHaveAttribute('aria-pressed', 'true');
  });

  test('chip de tipo liga e desliga', async ({ page }) => {
    const chip = page.getByRole('button', { name: 'Luz apagada', exact: true });
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    await chip.click();
    await expect(chip).toHaveAttribute('aria-pressed', 'false');
  });

  test('"Atualizar" busca os relatos de novo', async ({ page }) => {
    await page.getByRole('button', { name: 'Atualizar relatos' }).click();
    await expect(page.getByText(/atualizad/i)).toBeVisible();
  });

  test('tocar num relato abre os detalhes e permite apoiar com confirmação', async ({ page }) => {
    await page.getByRole('radio', { name: 'Abertos' }).click();
    // Aproxima para separar os grupos e toca no primeiro relato solto
    const pin = page.getByRole('button', { name: / — (Recebido|Em andamento)$/ }).first();
    await pin.click();
    const sheet = page.getByRole('dialog', { name: 'Relato no mapa' });
    await expect(sheet).toBeVisible();

    await sheet.getByRole('button', { name: 'Também vi isso' }).click();
    const confirm = page.getByRole('dialog', { name: 'Você também viu este problema?' });
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Sim, também vi' }).click();
    await expect(page.getByText('Obrigado! Seu apoio foi registrado.')).toBeVisible();
  });

  test('busca de protocolo: avisa formato errado e protocolo que não existe', async ({ page }) => {
    const field = page.getByLabel('Acompanhar protocolo');
    await field.fill('123');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByRole('alert')).toHaveText(/Protocolo inválido/);

    await field.fill('SNZ-7K3M-Q9PA');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByText('Protocolo não encontrado')).toBeVisible();
  });
});

test.describe('fazer um relato', () => {
  test.beforeEach(async ({ page }) => skipTutorial(page));

  test('caminho completo: tipo, foto, local pela busca de rua, envio e acompanhamento', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Reportar problema' }).click();
    await expect(page.getByText('Passo 1 de 4')).toBeVisible();
    await page.getByRole('button', { name: /Buraco na rua/ }).click();

    // Foto de longe pela galeria
    await page.locator('input[type=file]:not([capture])').first().setInputFiles(fakePhoto());
    await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Continuar', exact: true }).click();

    // Local pela busca de rua
    await expect(page.getByText('Passo 3 de 4')).toBeVisible();
    await page.getByLabel('Pesquise a rua').fill('Rua');
    const list = page.getByRole('list', { name: 'Ruas encontradas' });
    await expect(list).toBeVisible();
    await list.getByRole('button').first().click();
    await expect(page.getByText('Está certo?')).toBeVisible();
    await page.getByRole('button', { name: 'Sim, o local está certo' }).click();

    // Se ja existe um relato parecido perto, segue com um novo
    const other = page.getByRole('button', { name: 'É outro problema, continuar meu relato' });
    await expect(page.getByText('Passo 4 de 4').or(other)).toBeVisible();
    if (await other.isVisible()) await other.click();

    await expect(page.getByText('Passo 4 de 4')).toBeVisible();
    await page.getByLabel('Conte o que está acontecendo (se quiser)').fill('Buraco grande perto da escola');
    await page.getByRole('button', { name: 'Enviar relato' }).click();

    await expect(page.getByText('Seu protocolo')).toBeVisible();
    const protocol = (await page.locator('.font-mono').first().textContent())!.trim();
    expect(protocol.length).toBeGreaterThan(4);

    // Acompanhar pelo protocolo
    await page.goto(`/protocolo/${protocol}`);
    await expect(page.getByRole('heading', { name: 'Acompanhar relato' })).toBeVisible();
    await expect(page.getByText('Buraco grande perto da escola')).toBeVisible();
    await expect(page.getByText('Você fez este relato. Outras pessoas podem apoiar.')).toBeVisible();
  });

  test('ruas sugeridas aparecem logo abaixo da busca, sem nada por cima', async ({ page }) => {
    await goToLocationStep(page);
    const field = page.getByLabel('Pesquise a rua');
    await field.click();
    await field.fill('Rua');
    await expect(page.getByRole('list', { name: 'Ruas encontradas' })).toBeVisible();
    await expectNotCovered(page, '[aria-label="Ruas encontradas"] li');
    await expectNoHorizontalScroll(page);
  });

  test('o mapa não passa por cima do botão do rodapé', async ({ page }) => {
    await goToLocationStep(page);
    await expect(page.getByText('Está certo?')).toBeVisible();
    await expectNotCovered(page, 'footer button');
  });

  test('usa o GPS quando a pessoa permite', async ({ page }) => {
    await goToLocationStep(page);
    await expect(page.getByText('Está certo?')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sim, o local está certo' })).toBeEnabled();
  });

  test('sem internet, o relato é guardado para enviar depois', async ({ page, context }) => {
    await goToLocationStep(page);
    await expect(page.getByText('Está certo?')).toBeVisible();
    await page.getByRole('button', { name: 'Sim, o local está certo' }).click();
    const other = page.getByRole('button', { name: 'É outro problema, continuar meu relato' });
    await expect(page.getByText('Passo 4 de 4').or(other)).toBeVisible();
    if (await other.isVisible()) await other.click();

    await context.setOffline(true);
    await expect(page.getByRole('button', { name: 'Guardar e enviar depois' })).toBeVisible();
    await context.setOffline(false);
    await expect(page.getByRole('button', { name: 'Enviar relato' })).toBeVisible();
  });

  test('voltar no passo 1 retorna ao mapa', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Reportar problema' }).click();
    await page.getByRole('button', { name: 'Voltar ao mapa' }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});

test.describe('páginas de apoio', () => {
  test.beforeEach(async ({ page }) => skipTutorial(page));

  for (const [path, heading] of [
    ['/ajuda', 'Como usar'],
    ['/privacidade', 'Privacidade'],
  ] as const) {
    test(`${heading} abre, cabe na tela e volta ao mapa`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
      await expectNoHorizontalScroll(page);
      await page.getByRole('link', { name: 'Voltar ao mapa' }).click();
      await expect(page).toHaveURL(/\/$/);
    });
  }
});
