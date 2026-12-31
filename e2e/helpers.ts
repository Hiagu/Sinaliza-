import { crc32, deflateSync } from 'node:zlib';
import { expect, type Page } from '@playwright/test';

/** Marca o tutorial como visto antes de abrir o app (so o teste do tutorial o ve). */
export async function skipTutorial(page: Page) {
  await page.addInitScript(() => localStorage.setItem('sinaliza:ajuda-vista', '1'));
}

/** Nada pode vazar para o lado: no celular isso vira rolagem horizontal acidental. */
export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'a página rola para o lado').toBeLessThanOrEqual(0);
}

/** Verifica se o elemento esta visivel de fato, sem nada por cima (ex.: botao fixo do rodape). */
export async function expectNotCovered(page: Page, selector: string) {
  const covered = await page.evaluate((sel) => {
    return [...document.querySelectorAll<HTMLElement>(sel)]
      .filter((el) => {
        // So conta o que deveria estar a vista: dentro da tela e dentro da area visivel
        // de quem rola (uma lista com rolagem propria esconde de proposito o que passa dela)
        const r = el.getBoundingClientRect();
        if (r.height === 0 || r.top < 0 || r.bottom > innerHeight) return false;
        for (let p = el.parentElement; p; p = p.parentElement) {
          if (!/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowY)) continue;
          const c = p.getBoundingClientRect();
          if (r.top < c.top - 1 || r.bottom > c.bottom + 1) return false;
        }
        return true;
      })
      .filter((el) => {
        const r = el.getBoundingClientRect();
        const y = Math.min(r.top + r.height / 2, innerHeight - 1);
        const hit = document.elementFromPoint(r.left + r.width / 2, y);
        return !hit || !el.contains(hit);
      })
      .map((el) => el.textContent?.trim().slice(0, 40));
  }, selector);
  expect(covered, 'itens escondidos atrás de outro elemento').toEqual([]);
}

/** PNG valido de 64x64 (cinza) gerado na hora, para simular uma foto tirada no celular. */
export function fakePhoto(name = 'foto.png') {
  const w = 64;
  const h = 64;
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([len, body, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // 8 bits
  ihdr[9] = 2; // RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 128)]);
  const raw = Buffer.concat(Array.from({ length: h }, () => row));
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  return { name, mimeType: 'image/png', buffer: png };
}
