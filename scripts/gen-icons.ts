// Gera os icones PNG da PWA sem dependencias externas (zlib nativo do Node).
// Executado direto pelo Node 24 (remocao de tipos nativa): npm run icons
// Desenha um pino de mapa branco sobre fundo azul.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

type Rgb = [number, number, number];

const BG: Rgb = [11, 87, 208];
const FG: Rgb = [255, 255, 255];

function crc32(buf: Buffer): number {
  let c: number;
  let crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

// Retorna cobertura (0..1) do pino no ponto normalizado (x,y em 0..1)
function pin(x: number, y: number): number {
  const cx = 0.5, cy = 0.42, r = 0.22;
  const d = Math.hypot(x - cx, y - cy);
  const inner = 0.085;
  if (d < inner) return 0; // furo central
  if (d <= r) return 1;
  // ponta do pino: triangulo de (cx-r*0.86, cy+r*0.5) ate (cx, 0.8)
  if (y > cy && y < 0.8) {
    const t = (y - cy) / (0.8 - cy);
    const half = r * (1 - t) * 0.95;
    if (Math.abs(x - cx) <= half) return 1;
  }
  return 0;
}

function makePng(size: number, padding = 0): Buffer {
  const ss = 3; // supersampling
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let cov = 0;
      for (let sy = 0; sy < ss; sy++)
        for (let sx = 0; sx < ss; sx++) {
          let x = (px + (sx + 0.5) / ss) / size;
          let y = (py + (sy + 0.5) / ss) / size;
          x = (x - padding) / (1 - 2 * padding);
          y = (y - padding) / (1 - 2 * padding);
          cov += pin(x, y);
        }
      cov /= ss * ss;
      const o = py * (size * 4 + 1) + 1 + px * 4;
      for (let i = 0; i < 3; i++) raw[o + i] = Math.round(BG[i] * (1 - cov) + FG[i] * cov);
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

writeFileSync('public/pwa-192.png', makePng(192, 0.08));
writeFileSync('public/pwa-512.png', makePng(512, 0.1));
writeFileSync('public/apple-touch-icon.png', makePng(180, 0.08));
console.log('Icones gerados em public/');
