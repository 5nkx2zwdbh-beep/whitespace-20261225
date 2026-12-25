import { openSync, readSync, writeSync, closeSync } from 'node:fs';

const CHUNK = 262144;
const HEAD = 8;
const buf = Buffer.allocUnsafe(CHUNK + HEAD);
const fd = openSync(process.argv[2], 'r');

// state: 0 = line start, 1 = in word, 2 = pending space
let state = 0;

function writeAll(b, off, len) {
  const end = off + len;
  while (off < end) {
    try {
      off += writeSync(1, b, off, end - off);
    } catch (e) {
      if (e && e.code === 'EAGAIN') continue;
      throw e;
    }
  }
}

try {
  let n;
  while ((n = readSync(fd, buf, HEAD, CHUNK, null)) > 0) {
    const end = HEAD + n;
    let w = HEAD - 1;
    const outStart = w;
    for (let i = HEAD; i < end; i++) {
      const c = buf[i];
      if (c === 32 || c === 9) {
        if (state === 1) state = 2;
      } else if (c === 10) {
        buf[w++] = 10;
        state = 0;
      } else {
        if (state === 2) buf[w++] = 32;
        buf[w++] = c;
        state = 1;
      }
    }
    const outLen = w - outStart;
    if (outLen > 0) writeAll(buf, outStart, outLen);
  }
} finally {
  closeSync(fd);
}
