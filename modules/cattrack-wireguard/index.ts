import { NativeModule, requireNativeModule } from 'expo';

declare class CattrackWireguardModule extends NativeModule {
  prepare(): Promise<string>;
  up(configText: string): Promise<void>;
  down(): Promise<void>;
  isUp(): boolean;
}

export default requireNativeModule<CattrackWireguardModule>('CattrackWireguard');
