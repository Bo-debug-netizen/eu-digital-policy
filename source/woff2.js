// Packs a TrueType font as WOFF2 for the page (W3C WOFF2 with null transforms: every table is stored
// unchanged and the whole set is compressed with Brotli, built into Node). No dependencies.
// pack() unpacks its own result and compares every table byte for byte before returning it.
'use strict';
const zlib = require('zlib');
// the table tags WOFF2 encodes as a number (spec, section 5.1); any other tag is written out
const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT',
  'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC',
  'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar',
  'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];
const pad4 = n => (n + 3) & ~3;
const base128 = n => { const b = []; do { b.unshift(n & 0x7f); n = Math.floor(n / 128); } while (n); return b.map((x, i) => i < b.length - 1 ? x | 0x80 : x); };

function tablesOf(ttf) {
  const flavor = ttf.readUInt32BE(0), tables = [];
  if (flavor !== 0x00010000) throw new Error('woff2: not a TrueType font');
  for (let i = 0, n = ttf.readUInt16BE(4); i < n; i++) {
    const at = 12 + 16 * i, offset = ttf.readUInt32BE(at + 8), length = ttf.readUInt32BE(at + 12);
    tables.push({ tag: ttf.toString('latin1', at, at + 4), data: ttf.subarray(offset, offset + length) });
  }
  // in a WOFF2 directory, loca comes straight after glyf
  const loca = tables.findIndex(t => t.tag === 'loca');
  if (loca >= 0) { const [t] = tables.splice(loca, 1); tables.splice(tables.findIndex(x => x.tag === 'glyf') + 1, 0, t); }
  return { flavor, tables };
}

function encode(ttf) {
  const { flavor, tables } = tablesOf(ttf), dir = [];
  for (const t of tables) {
    const k = KNOWN.indexOf(t.tag);
    // transform version 3 for glyf and loca means "stored as they are"; for other tables, 0 does
    dir.push((k >= 0 ? k : 63) | (t.tag === 'glyf' || t.tag === 'loca' ? 3 << 6 : 0));
    if (k < 0) dir.push(...Buffer.from(t.tag, 'latin1'));
    dir.push(...base128(t.data.length));
  }
  const stream = Buffer.concat(tables.map(t => t.data));
  const packed = zlib.brotliCompressSync(stream, { params: { [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT,
    [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: stream.length } });
  const out = Buffer.alloc(pad4(48 + dir.length + packed.length));
  out.writeUInt32BE(0x774f4632, 0);                                    // 'wOF2'
  out.writeUInt32BE(flavor, 4);
  out.writeUInt32BE(out.length, 8);
  out.writeUInt16BE(tables.length, 12);
  out.writeUInt32BE(12 + 16 * tables.length + tables.reduce((a, t) => a + pad4(t.data.length), 0), 16);   // size of the unpacked font
  out.writeUInt32BE(packed.length, 20);
  out.writeUInt16BE(1, 24);                                            // version 1.0; no metadata or private block
  Buffer.from(dir).copy(out, 48);
  packed.copy(out, 48 + dir.length);
  return out;
}

function decode(woff2) {   // the tables, as a browser unpacks them
  if (woff2.readUInt32BE(0) !== 0x774f4632 || woff2.readUInt32BE(8) !== woff2.length) throw new Error('woff2: bad header');
  let at = 48;
  const readBase128 = () => { let v = 0; for (let i = 0; i < 5; i++) { const b = woff2[at++]; v = v * 128 + (b & 0x7f); if (!(b & 0x80)) return v; } throw new Error('woff2: bad number'); };
  const dir = [];
  for (let i = 0, n = woff2.readUInt16BE(12); i < n; i++) {
    const flags = woff2[at++];
    let tag = KNOWN[flags & 63];
    if ((flags & 63) === 63) { tag = woff2.toString('latin1', at, at + 4); at += 4; }
    const length = readBase128();
    if (((tag === 'glyf' || tag === 'loca') ? (flags >> 6) !== 3 : (flags >> 6) !== 0)) throw new Error('woff2: transformed table ' + tag);
    dir.push({ tag, length });
  }
  const stream = zlib.brotliDecompressSync(woff2.subarray(at, at + woff2.readUInt32BE(20)));
  let offset = 0;
  const tables = dir.map(d => { const t = { tag: d.tag, data: stream.subarray(offset, offset + d.length) }; offset += d.length; return t; });
  if (offset !== stream.length) throw new Error('woff2: table lengths do not add up');
  return tables;
}

function pack(ttf) {
  const woff2 = encode(ttf), back = decode(woff2), orig = tablesOf(ttf).tables;
  if (back.length !== orig.length || back.some((t, i) => t.tag !== orig[i].tag || !t.data.equals(orig[i].data))) throw new Error('woff2: a table did not come back unchanged');
  return woff2;
}

module.exports = { pack };
