// Offline supersampled mesh renderer. Run with Node 22+ and cwebp.
import { crc32, deflateSync } from 'node:zlib'
import { writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
const { sin, cos, PI, max, min, exp } = Math,
  tau = 2 * PI
const unit = (v) => v.map((x) => x / Math.hypot(...v)),
  cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
function center(t) {
  const r = 1.94 + 0.88 * cos(3 * t),
    a = 2 * t + 0.32
  return [cos(a) * r, sin(a) * r, 0.99 * sin(3 * t)]
}
const size = 1100,
  w = size * 3,
  pixels = new Uint8Array(w * w * 4),
  depth = new Float32Array(w * w).fill(-100)
function point(t, b) {
  const p = center(t),
    T = unit(center(t + 0.0001).map((x, i) => x - p[i])),
    U = unit(cross([0, 0, 1], T)),
    V = cross(T, U)
  const a = b + 1.5 * t + 0.3 * sin(3 * t),
    r = 0.79 + 0.055 * cos(b * 4)
  const n = U.map((x, i) => x * cos(a) + V[i] * sin(a))
  const [x, y, z] = p.map((x, i) => x + r * n[i])
  return [(x / 7.36 + 0.48) * w, (y / 7.36 + 0.525) * w, z, ...n, b, t]
}
const spot = (x, s) => exp((-x * x) / s / s)
function shade(index, z, nx, ny, nz, b, t) {
  // Reflected softboxes, warm bounce, and fine fluting around the tube
  const ridge = sin(b * 74),
    q = ny * nz * 2 + 0.32 * nx + 0.31 * sin(t * 4) + 0.06 * ridge
  const stripe = sin(q * 4 + 0.9 * nx + 0.55 * nz)
  let light = 0.47 + 0.32 * stripe + 0.16 * cos(9 * q) + 0.09 * sin(q * 16) + 0.12 * ridge
  light +=
    0.55 * spot(stripe - 0.82, 0.13) + 0.44 * spot(q + 0.28, 0.035) + 0.62 * spot(nz - 0.24, 0.06)
  light *= 0.84 + 0.16 * z - 0.09 * ny
  light += 0.11 + 0.18 * spot(ridge - 0.96, 0.11) - 0.14 * spot(ridge + 0.85, 0.2)
  const warm = spot(q - 0.12, 0.22) * 0.14
  const c = [light - 0.055 + warm, light - 0.01, light + 0.055 - warm]
  for (let i = 0; i < 3; i++) pixels[index * 4 + i] = max(9, min(255, 255 * c[i]))
  pixels[index * 4 + 3] = 255
}
function tri(A, B, C) {
  const [x, y] = A,
    dx = B[0] - x,
    dy = B[1] - y,
    ex = C[0] - x,
    ey = C[1] - y,
    d = dx * ey - dy * ex
  if (!d) return
  for (let j = max(0, Math.ceil(min(y, B[1], C[1]))); j <= min(w - 1, max(y, B[1], C[1])); j++) {
    for (let i = max(0, Math.ceil(min(x, B[0], C[0]))); i <= min(w - 1, max(x, B[0], C[0])); i++) {
      const u = ((i - x) * ey - (j - y) * ex) / d,
        v = ((j - y) * dx - (i - x) * dy) / d
      if (u < 0 || v < 0 || u + v > 1) continue
      const at = (k) => A[k] * (1 - u - v) + B[k] * u + C[k] * v
      const index = j * w + i,
        z = at(2)
      if (z > depth[index]) {
        depth[index] = z
        shade(index, z, at(3), at(4), at(5), at(6), at(7))
      }
    }
  }
}
let row
for (let i = 0; i <= 600; i++) {
  const next = Array.from({ length: 401 }, (_, j) => point((i * tau) / 600, (j * tau) / 400))
  if (row)
    for (let j = 0; j < 400; j++) {
      tri(row[j], row[j + 1], next[j])
      tri(next[j], next[j + 1], row[j + 1])
    }
  row = next
}
const num = (i) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(i)
  return b
}
const chunk = (tag, data) => {
  const buf = Buffer.concat([Buffer.from(tag), data])
  return Buffer.concat([num(data.length), buf, num(crc32(buf))])
}
const raw = Buffer.alloc(w * (4 * w + 1))
for (let i = 0; i < w; i++)
  raw.set(pixels.subarray(i * w * 4, (i + 1) * w * 4), 1 + i * (4 * w + 1))
const file = tmpdir() + '/pr-knot-' + process.pid + '.png'
writeFileSync(
  file,
  Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([num(w), num(w), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]),
)
execFileSync('cwebp', [
  '-quiet',
  '-resize',
  String(size),
  String(size),
  '-q',
  '90',
  file,
  '-o',
  'public/images/knot.webp',
])
