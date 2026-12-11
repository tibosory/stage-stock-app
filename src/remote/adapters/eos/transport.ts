export type ByteTransport = {
  connect(host: string, port: number, timeoutMs: number): Promise<void>;
  send(bytes: Uint8Array): Promise<void>;
  onData(cb: (bytes: Uint8Array) => void): () => void;
  onClose(cb: (raison?: string) => void): () => void;
  disconnect(): void;
};

export class TransportIndisponibleError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'TransportIndisponibleError';
  }
}
