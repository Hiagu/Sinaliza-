import { expect, test } from '@playwright/test';
import { expectNoHorizontalScroll, fakePhoto, skipTutorial } from './helpers';

test.describe('painel do gestor', () => {
  test.beforeEach(async ({ page }) => {
    await skipTutorial(page);
    await page.goto('/gestor');
    await page.getByRole('button', { name: 'Entrar na demonstração' }).click();
    await expect(page.getByRole('region', { name: 'Resumo' })).toBeVisible();
  });

  test('mostra o resumo e a fila com o cálculo da prioridade', async ({ page }) => {
    for (const label of ['Recebidos', 'Em andamento', 'Resolvidos', 'Contestados']) {
      await expect(page.getByRole('region', { name: 'Resumo' }).getByText(label)).toBeVisible();
    }
    const queue = page.getByRole('list', { name: 'Fila de prioridade' });
    await expect(queue.getByText(/^Prioridade \d+ =/).first()).toBeVisible();
    await expectNoHorizontalScroll(page);
  });

  test('troca entre mapa de calor e prioridade', async ({ page }) => {
    const mode = page.getByRole('radiogroup', { name: 'Modo do mapa' });
    await mode.getByRole('radio', { name: 'Prioridade' }).click();
    await expect(mode.getByRole('radio', { name: 'Prioridade' })).toHaveAttribute('aria-checked', 'true');
    await mode.getByRole('radio', { name: 'Mapa de calor' }).click();
    await expect(mode.getByRole('radio', { name: 'Mapa de calor' })).toHaveAttribute('aria-checked', 'true');
  });

  test('passa um relato para "Em andamento"', async ({ page }) => {
    const queue = page.getByRole('list', { name: 'Fila de prioridade' });
    await expect(queue.getByRole('button', { name: 'Em andamento' }).first()).toBeVisible();
    const before = await queue.getByRole('button', { name: 'Em andamento' }).count();
    await queue.getByRole('button', { name: 'Em andamento' }).first().click();
    await expect(queue.getByRole('button', { name: 'Em andamento' })).toHaveCount(before - 1);
  });

  test('resolve um relato com a foto do conserto', async ({ page }) => {
    const queue = page.getByRole('list', { name: 'Fila de prioridade' });
    await queue.getByRole('button', { name: 'Resolver' }).first().click();
    const sheet = page.getByRole('dialog', { name: 'Marcar como resolvido' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'Adicione a foto para confirmar' })).toBeDisabled();
    await sheet.locator('input[type=file]').last().setInputFiles(fakePhoto('conserto.png'));
    const confirm = sheet.getByRole('button', { name: 'Confirmar resolução' });
    await expect(confirm).toBeEnabled();
    await confirm.click();
    await expect(sheet).toBeHidden();
  });

  test('abas: gráficos, bairros e histórico', async ({ page }) => {
    const tabs = page.getByRole('tablist', { name: 'Seções do painel' });

    await tabs.getByRole('tab', { name: /Gráficos/ }).click();
    await expect(page.getByRole('region', { name: 'Números do período' })).toBeVisible();
    await expectNoHorizontalScroll(page);

    await tabs.getByRole('tab', { name: /Bairros/ }).click();
    await page.getByLabel('Pesquisar bairro').fill('cri');
    await expect(page.getByRole('cell', { name: /Crioli/ })).toBeVisible();
    await expect(page.getByRole('cell', { name: /Germano/ })).toBeHidden();
    await expectNoHorizontalScroll(page);

    await tabs.getByRole('tab', { name: /Histórico/ }).click();
    await page.getByRole('radio', { name: 'Resolvidas' }).click();
    await page.getByLabel('Pesquisar rua, bairro, tipo ou protocolo').fill('Buraco');
    await expectNoHorizontalScroll(page);
  });

  test('"Atualizar" e sair', async ({ page }) => {
    await page.getByRole('button', { name: /Atualizar/ }).first().click();
    await expect(page.getByText('Informações atualizadas.')).toBeVisible();
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page.getByRole('heading', { name: 'Painel do gestor' })).toBeVisible();
  });
});
