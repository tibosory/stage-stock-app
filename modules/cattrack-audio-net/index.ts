import { NativeModule, requireNativeModule } from 'expo';

declare class CattrackAudioNetModule extends NativeModule<{
  onPacket: (event: { data: string; host?: string; port?: number }) => void;
  onClosed: () => void;
  onError: (event: { message: string }) => void;
  onWifiLost: () => void;
}> {
  bind(): Promise<void>;
  close(): void;
  sendBase64(host: string, port: number, data: string): Promise<void>;
  setOrientation(mode: string): void;
  holdDualNetworks(): void;
  releaseDualNetworks(): void;
  describeNetworks(): {
    wifiHeld: boolean;
    cellularHeld: boolean;
    vpn: boolean;
    boundSocketToWifi: boolean;
  };
}

export default requireNativeModule<CattrackAudioNetModule>('CattrackAudioNet');
