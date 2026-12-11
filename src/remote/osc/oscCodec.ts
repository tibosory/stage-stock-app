/** Codec OSC 1.0 (alignement 4 octets) — sans dépendance. */

export type OscValue = number | string | boolean | null;

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function pad4(length: number): number {
  return (4 - (length % 4)) % 4;
}

function writePaddedString(out: number[], s: string): void {
  const bytes = encoder.encode(s);
  for (let i = 0; i < bytes.length; i++) out.push(bytes[i]!);
  out.push(0);
  const extra = pad4(bytes.length + 1);
  for (let i = 0; i < extra; i++) out.push(0);
}

function readPaddedString(view: DataView, offset: number): { value: string; next: number } {
  const start = offset;
  const len = view.byteLength;
  while (offset < len && view.getUint8(offset) !== 0) offset++;
  const slice = new Uint8Array(view.buffer, view.byteOffset + start, offset - start);
  offset += 1 + pad4(offset - start + 1);
  return { value: decoder.decode(slice), next: offset };
}

function writeInt32(out: number[], n: number): void {
  const buf = new ArrayBuffer(4);
  new DataView(buf).setInt32(0, n, false);
  const b = new Uint8Array(buf);
  out.push(b[0]!, b[1]!, b[2]!, b[3]!);
}

function writeFloat32(out: number[], n: number): void {
  const buf = new ArrayBuffer(4);
  new DataView(buf).setFloat32(0, n, false);
  const b = new Uint8Array(buf);
  out.push(b[0]!, b[1]!, b[2]!, b[3]!);
}

function tagFor(v: OscValue): string {
  if (v === null) return 'N';
  if (v === true) return 'T';
  if (v === false) return 'F';
  if (typeof v === 'string') return 's';
  if (typeof v === 'number') {
    if (Number.isInteger(v) && v >= -2147483648 && v <= 2147483647) return 'i';
    return 'f';
  }
  return 's';
}

export function encodeOsc(address: string, args: OscValue[] = []): Uint8Array {
  const out: number[] = [];
  writePaddedString(out, address);
  const tags = ',' + args.map(tagFor).join('');
  writePaddedString(out, tags);
  for (const a of args) {
    const t = tagFor(a);
    if (t === 'i') writeInt32(out, a as number);
    else if (t === 'f') writeFloat32(out, a as number);
    else if (t === 's') writePaddedString(out, String(a));
  }
  return Uint8Array.from(out);
}

export function decodeOsc(bytes: Uint8Array): { address: string; args: OscValue[] } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const addr = readPaddedString(view, 0);
  const tagStr = readPaddedString(view, addr.next);
  let offset = tagStr.next;
  const tags = tagStr.value.startsWith(',') ? tagStr.value.slice(1) : tagStr.value;
  const args: OscValue[] = [];
  for (const t of tags) {
    if (t === 'i') {
      args.push(view.getInt32(offset, false));
      offset += 4;
    } else if (t === 'f') {
      args.push(view.getFloat32(offset, false));
      offset += 4;
    } else if (t === 's') {
      const s = readPaddedString(view, offset);
      args.push(s.value);
      offset = s.next;
    } else if (t === 'T') args.push(true);
    else if (t === 'F') args.push(false);
    else if (t === 'N' || t === 'I') args.push(null);
    else if (t === 't' || t === 'h' || t === 'd') {
      offset += 8;
    } else if (t === 'b') {
      const size = view.getInt32(offset, false);
      offset += 4 + size + pad4(size);
    }
  }
  return { address: addr.value, args };
}

export function adressesOscEgales(a: string, b: string): boolean {
  return a.replace(/\/+$/, '').toLowerCase() === b.replace(/\/+$/, '').toLowerCase();
}
