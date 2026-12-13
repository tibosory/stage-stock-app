import React, { useEffect, useRef } from 'react';
import { Alert, Linking } from 'react-native';
import { completePairingFromScan } from '../lib/completePairingFromScan';
import { useConnection } from '../context/ConnectionContext';
import { useLanguage } from '../context/LanguageContext';

/**
 * Applique stagestock://pair?base=...&key=... (page /pair du serveur local).
 */
export function PairingDeepLinkSubscriber() {
  const { refresh } = useConnection();
  const { language } = useLanguage();
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    const run = async (url: string | null) => {
      if (!url || seen.current.has(url)) return;
      seen.current.add(url);
      const outcome = await completePairingFromScan(url, language);
      if (outcome.kind === 'not_pairing') {
        seen.current.delete(url);
        return;
      }
      await refresh();
      if (outcome.kind === 'success') {
        Alert.alert(
          language === 'en' ? 'Pairing' : 'Jumelage',
          language === 'en'
            ? `Server connected. Tunnel: ${outcome.tunnel}.`
            : `Serveur connecté. Tunnel : ${outcome.tunnel}.`
        );
        return;
      }
      seen.current.delete(url);
      Alert.alert(outcome.title, outcome.message);
    };

    const sub = Linking.addEventListener('url', ({ url }) => {
      void run(url);
    });

    void Linking.getInitialURL().then(initial => void run(initial));

    return () => sub.remove();
  }, [refresh, language]);

  return null;
}
