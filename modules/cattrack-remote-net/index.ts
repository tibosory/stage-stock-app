import { NativeModule, requireNativeModule } from 'expo';

declare class CattrackRemoteNetModule extends NativeModule<{
  onData: (event: { data: string }) => void;
  onClosed: () => void;
  onError: (event: { message: string }) => void;
}> {
  connect(host: string, port: number, timeoutMs: number): Promise<void>;
  disconnect(): void;
  sendBase64(data: string): Promise<void>;
}

export default requireNativeModule<CattrackRemoteNetModule>('CattrackRemoteNet');
