// Dibuja el icono (dos ojos sobre negro) como PNG, sin dependencias.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

for (const size of [180, 512]) {
  const w = size * 0.22, h = size * 0.3, r = size * 0.08;
  const eyes = [size * 0.34, size * 0.66];
  const inEye = (x, y) =>
    eyes.some((cx) => {
      const dx = Math.max(Math.abs(x - cx) - (w / 2 - r), 0);
      const dy = Math.max(Math.abs(y - size / 2) - (h / 2 - r), 0);
      return dx * dx + dy * dy <= r * r;
    });
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (inEye(x, y)) raw.set([86, 196, 255], y * (size * 3 + 1) + 1 + x * 3);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2, 0, 0, 0], 8);
  writeFileSync(`public/icon-${size}.png`, Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]));
}
