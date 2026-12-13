import React, { useCallback, useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Vibration,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { useLanguage } from '../context/LanguageContext';
import { setPairingInProgress } from '../lib/pairingSessionGuard';

type Props = {
  visible: boolean;
  onClose: () => void;
  /** Appelé dès le scan : le parent ferme ce Modal puis monte le VPN. */
  onScan: (raw: string) => void;
};

/** Overlay hors Modal — un Modal RN empêche la boîte VPN Android. */
export function PairingVpnWaitOverlay({ visible, label }: { visible: boolean; label: string }) {
  if (!visible) return null;
  return (
    <View style={styles.waitRoot} pointerEvents="auto">
      <ActivityIndicator color={Colors.green} size="large" />
      <Text style={[styles.hint, { marginTop: 20 }]}>{label}</Text>
    </View>
  );
}

export function PairingQrScannerModal({ visible, onClose, onScan }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  const reset = useCallback(() => {
    setScanned(false);
    setPairingInProgress(false);
  }, []);

  const handleClose = useCallback(() => {
    reset();
    onClose();
  }, [onClose, reset]);

  useEffect(() => {
    if (visible) {
      setScanned(false);
      setPairingInProgress(true);
    } else {
      setPairingInProgress(false);
    }
    return () => setPairingInProgress(false);
  }, [visible]);

  const handleBarcode = useCallback(
    (result: BarcodeScanningResult) => {
      if (scanned) return;
      setScanned(true);
      Vibration.vibrate(80);
      onScan(result.data);
    },
    [onScan, scanned]
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={handleClose}>
      <View style={styles.root}>
        {!permission?.granted ? (
          <View style={[styles.center, { paddingTop: insets.top }]}>
            <Text style={styles.hint}>{t('scanner.cameraPermission')}</Text>
            <TouchableOpacity style={styles.btnPrimary} onPress={() => void requestPermission()}>
              <Text style={styles.btnPrimaryText}>{t('scanner.allowCamera')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleClose} style={{ marginTop: 16 }}>
              <Text style={styles.link}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <CameraView
              style={StyleSheet.absoluteFillObject}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleBarcode}
            />
            <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
              <TouchableOpacity onPress={handleClose} hitSlop={12}>
                <Text style={styles.link}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <Text style={styles.title}>{t('onboarding.scanPairingQr')}</Text>
              <View style={{ width: 56 }} />
            </View>
            <View style={styles.overlay}>
              <View style={styles.frame} />
              <Text style={styles.scanHint}>{t('onboarding.scanPairingHint')}</Text>
            </View>
          </>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  waitRoot: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    zIndex: 50,
  },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, backgroundColor: Colors.bg },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    zIndex: 2,
  },
  title: { color: Colors.white, fontSize: 16, fontWeight: '800' },
  link: { color: Colors.white, fontSize: 15, fontWeight: '600' },
  overlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  frame: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderColor: Colors.green,
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  scanHint: {
    marginTop: 20,
    color: Colors.white,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 20,
  },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    backgroundColor: 'rgba(0,0,0,0.75)',
  },
  error: { color: '#fca5a5', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  hint: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', marginBottom: 16 },
  btnPrimary: {
    backgroundColor: Colors.green,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    minWidth: 200,
    alignItems: 'center',
  },
  btnPrimaryText: { color: Colors.white, fontWeight: '800', fontSize: 15 },
});
