/**
 * Genera los iconos PNG de la PWA sin dependencias externas.
 * Dibuja una bolsa de la compra sobre un fondo verde y escribe PNG a mano.
 */
import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const OUT = resolve(import.meta.dirname, '..', 'public', 'icons')

// ---------- PNG ----------
const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBuf, data])
  const out = Buffer.alloc(8 + data.length + 4)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), 8 + data.length)
  return out
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bits por canal
  ihdr[9] = 6 // RGBA
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

// ---------- Dibujo ----------
const clamp01 = (v) => Math.min(1, Math.max(0, v))
const mix = (a, b, t) => a + (b - a) * t

function sdRoundRect(px, py, cx, cy, halfW, halfH, radius) {
  const qx = Math.abs(px - cx) - halfW + radius
  const qy = Math.abs(py - cy) - halfH + radius
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius
}

/** Color de la escena en coordenadas normalizadas [0,1]. */
function shade(x, y) {
  // Fondo con degradado vertical.
  const t = clamp01(y)
  const r = Math.round(mix(0x18, 0x0a, t))
  const g = Math.round(mix(0x9a, 0x5c, t))
  const b = Math.round(mix(0x5e, 0x3a, t))

  // Bolsa (cuerpo + asa), en blanco.
  const body = sdRoundRect(x, y, 0.5, 0.575, 0.2, 0.175, 0.045) < 0
  const dx = x - 0.5
  const dy = y - 0.405
  const dist = Math.hypot(dx, dy)
  const handle = y <= 0.408 && Math.abs(dist - 0.135) <= 0.027

  if (body || handle) return [255, 255, 255]
  return [r, g, b]
}

function render(size, { maskable = false } = {}) {
  const SS = 4 // supermuestreo para bordes suaves
  const pixels = Buffer.alloc(size * size * 4)
  const glyph = maskable ? 0.8 : 0.94

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (px + (sx + 0.5) / SS) / size
          const v = (py + (sy + 0.5) / SS) / size
          // Escala el símbolo alrededor del centro para el icono maskable.
          const x = (u - 0.5) / glyph + 0.5
          const y = (v - 0.5) / glyph + 0.5
          const [cr, cg, cb] = shade(x, y)
          r += cr
          g += cg
          b += cb
        }
      }
      const n = SS * SS
      const o = (py * size + px) * 4
      pixels[o] = Math.round(r / n)
      pixels[o + 1] = Math.round(g / n)
      pixels[o + 2] = Math.round(b / n)
      pixels[o + 3] = 255
    }
  }
  return encodePng(size, size, pixels)
}

mkdirSync(OUT, { recursive: true })

const files = [
  ['icon-180.png', 180, { maskable: false }],
  ['icon-192.png', 192, { maskable: false }],
  ['icon-512.png', 512, { maskable: false }],
  ['icon-maskable-512.png', 512, { maskable: true }]
]

for (const [name, size, opts] of files) {
  writeFileSync(resolve(OUT, name), render(size, opts))
  console.log(`  public/icons/${name}`)
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#189a5e"/>
      <stop offset="1" stop-color="#0a5c3a"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#g)"/>
  <rect x="19" y="26" width="26" height="22" rx="5" fill="#fff"/>
  <path d="M25 26v-3a7 7 0 0 1 14 0v3" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
</svg>
`
writeFileSync(resolve(import.meta.dirname, '..', 'public', 'favicon.svg'), favicon)
console.log('  public/favicon.svg')
