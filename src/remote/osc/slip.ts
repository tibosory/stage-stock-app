/** OSC 1.1 sur TCP : encapsulation SLIP (RFC 1055). */

export const SLIP_END = 0xc0;
export const SLIP_ESC = 0xdb;
export const SLIP_ESC_END = 0xdc;
export const SLIP_ESC_ESC = 0xdd;

export function slipEncode(packet: Uint8Array): Uint8Array {
  const out: number[] = [SLIP_END];
  for (let i = 0; i < packet.length; i++) {
    const b = packet[i]!;
    if (b === SLIP_END) {
      out.push(SLIP_ESC, SLIP_ESC_END);
    } else if (b === SLIP_ESC) {
      out.push(SLIP_ESC, SLIP_ESC_ESC);
    } else {
      out.push(b);
    }
  }
  out.push(SLIP_END);
  return Uint8Array.from(out);
}

/** Décodeur de flux : plusieurs paquets, octets coupés n’importe où. */
export class SlipDecoder {
  private buf: number[] = [];
  private esc = false;

  pousser(chunk: Uint8Array): Uint8Array[] {
    const packets: Uint8Array[] = [];
    for (let i = 0; i < chunk.length; i++) {
      const b = chunk[i]!;
      if (this.esc) {
        if (b === SLIP_ESC_END) this.buf.push(SLIP_END);
        else if (b === SLIP_ESC_ESC) this.buf.push(SLIP_ESC);
        else this.buf.push(b);
        this.esc = false;
        continue;
      }
      if (b === SLIP_ESC) {
        this.esc = true;
        continue;
      }
      if (b === SLIP_END) {
        if (this.buf.length > 0) {
          packets.push(Uint8Array.from(this.buf));
          this.buf = [];
        }
        continue;
      }
      this.buf.push(b);
    }
    return packets;
  }

  reset(): void {
    this.buf = [];
    this.esc = false;
  }
}
