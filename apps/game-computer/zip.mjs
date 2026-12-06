/**
 * The zip, written and read with node alone, so the computer build is cut on
 * any machine that has the repository installed.
 *
 * Two kinds of entry go in. The game's page and its README are deflated. The
 * comic's pages are stored: a WebP does not deflate, and a stored entry is the
 * file's own bytes, so a page leaves the zip exactly as it went in.
 *
 * An entry read from a zip keeps its compressed bytes, and written again it is
 * those bytes. The zip with the comic is built that way from the committed
 * zip of the game alone, so it never depends on the zlib of the machine that
 * builds it, and the same parts always give the same file (November 21, 2026).
 *
 * No zip64 and no data descriptors: the whole comic is about 125 MB in under
 * 500 entries, far inside the format's 4 GB and 65,535.
 *
 * NEVER DIE GUY
 */

import zlib from 'node:zlib';

const STORE = 0;
const DEFLATE = 8;

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

/** CRC-32 of a buffer: zlib's own where node has it (22.2 and up), the table otherwise. */
export function crc32(buf) {
  if (typeof zlib.crc32 === 'function') return zlib.crc32(buf) >>> 0;
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A UTC date as the zip's DOS time and date fields. */
export function dosStamp(date) {
  const time = (date.getUTCHours() << 11) | (date.getUTCMinutes() << 5) | (date.getUTCSeconds() >> 1);
  const day = ((date.getUTCFullYear() - 1980) << 9) | ((date.getUTCMonth() + 1) << 5) | date.getUTCDate();
  return { time, day };
}

/**
 * One entry, ready to write: `{ name, data }` deflated, or stored as it is
 * with `store`. The body is what the zip holds; `size` and `crc` are the
 * file's own.
 */
export function entry(name, data, { store = false } = {}) {
  const body = store ? data : zlib.deflateRawSync(data, { level: 9 });
  return { name, method: store ? STORE : DEFLATE, crc: crc32(data), size: data.length, body };
}

/** The file an entry holds. */
export function contents(e) {
  const data = e.method === STORE ? e.body : zlib.inflateRawSync(e.body);
  if (data.length !== e.size) throw new Error(`${e.name}: ${data.length} bytes, the zip says ${e.size}`);
  if (crc32(data) !== e.crc) throw new Error(`${e.name}: the checksum in the zip does not match the file`);
  return data;
}

/**
 * A zip of the given entries, every one stamped with the one moment, so the
 * same content zips to the same bytes. An entry is `{ name, data }` (deflated
 * here), or one from entry() or readZip() (written as it is). `stamp` is a
 * Date or the `{ time, day }` of another zip's entries. Local headers, a
 * central directory, the end record. Entries are 0644 on a Unix host, so an
 * unzip on macOS or Linux leaves readable files.
 */
export function writeZip(entries, stamp) {
  const { time, day } = stamp instanceof Date ? dosStamp(stamp) : stamp;
  if (entries.length > 0xffff) throw new Error(`${entries.length} entries is over what a zip without zip64 holds`);
  const names = new Set();
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const given of entries) {
    const e = given.body ? given : entry(given.name, given.data);
    if (names.has(e.name)) throw new Error(`the zip would hold ${e.name} twice`);
    names.add(e.name);
    const nameBuf = Buffer.from(e.name, 'utf8');
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);              // version needed: 2.0
    local.writeUInt16LE(0, 6);               // flags
    local.writeUInt16LE(e.method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(e.crc, 14);
    local.writeUInt32LE(e.body.length, 18);
    local.writeUInt32LE(e.size, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);              // extra length
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(0x031e, 4);        // made by: Unix, 3.0
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(e.method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(e.crc, 16);
    central.writeUInt32LE(e.body.length, 20);
    central.writeUInt32LE(e.size, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);            // extra length
    central.writeUInt16LE(0, 32);            // comment length
    central.writeUInt16LE(0, 34);            // disk
    central.writeUInt16LE(0, 36);            // internal attributes
    central.writeUInt32LE((0o100644 << 16) >>> 0, 38); // external: a regular file, 0644
    central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, e.body);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + e.body.length;
  }
  const directory = Buffer.concat(centrals);
  if (offset + directory.length > 0xffffffff) throw new Error('the zip is over 4 GB, which needs zip64');
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, directory, end]);
}

/**
 * The entries of a zip this module wrote, in order, each with its compressed
 * body and the stamp it carries. Reads the central directory; refuses a zip
 * with a comment, zip64 or a method other than stored or deflated.
 */
export function readZip(buf) {
  const endAt = buf.length - 22;
  if (endAt < 0 || buf.readUInt32LE(endAt) !== 0x06054b50) throw new Error('not a zip this build wrote: no end record at its foot');
  const count = buf.readUInt16LE(endAt + 10);
  let at = buf.readUInt32LE(endAt + 16);
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error(`the zip's directory is broken at entry ${i}`);
    const method = buf.readUInt16LE(at + 10);
    if (method !== STORE && method !== DEFLATE) throw new Error(`entry ${i} uses method ${method}`);
    const time = buf.readUInt16LE(at + 12);
    const day = buf.readUInt16LE(at + 14);
    const crc = buf.readUInt32LE(at + 16);
    const packed = buf.readUInt32LE(at + 20);
    const size = buf.readUInt32LE(at + 24);
    const nameLength = buf.readUInt16LE(at + 28);
    const skip = buf.readUInt16LE(at + 30) + buf.readUInt16LE(at + 32);
    const local = buf.readUInt32LE(at + 42);
    const name = buf.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    if (buf.readUInt32LE(local) !== 0x04034b50) throw new Error(`${name} has no local header`);
    const bodyAt = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    entries.push({ name, method, crc, size, body: buf.subarray(bodyAt, bodyAt + packed), time, day });
    at += 46 + nameLength + skip;
  }
  return entries;
}
