import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { PORT_LAN_PANASONIC } from '../adapters/pt-rz120/constantes';
import { Bouton, VideoHeader, VideoSafe } from '../components/VideoChrome';
import { V } from '../copy';
import { estIpv4 } from '../lib/ip';
import { useVideo } from '../VideoContext';
import { at } from '../theme';
import type { VideoStackParamList } from '../types';

export default function VideoConnexionScreen() {
  const nav = useNavigation<StackNavigationProp<VideoStackParamList>>();
  const { native, connecter, ouvrirMaquette, erreur } = useVideo();
  const [ip, setIp] = useState('');
  const [port, setPort] = useState(String(PORT_LAN_PANASONIC));
  const [pass, setPass] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <VideoSafe>
      <VideoHeader title={V.titre} subtitle={V.sousTitre} />
      <ScrollView contentContainerStyle={styles.pad}>
        <Text style={styles.warn}>{V.pasRz1230}</Text>
        <Text style={styles.lab}>{V.ip}</Text>
        <TextInput
          style={styles.inp}
          value={ip}
          onChangeText={setIp}
          keyboardType="numeric"
          placeholder="192.168.0.10"
          placeholderTextColor={at.secondary}
        />
        <Text style={styles.lab}>{V.portLan}</Text>
        <Text style={styles.hint}>{V.portLanHint}</Text>
        <TextInput style={styles.inp} value={port} onChangeText={setPort} keyboardType="numeric" />
        <Text style={styles.lab}>Mot de passe admin web (si NTCONTROL 1)</Text>
        <TextInput style={styles.inp} value={pass} onChangeText={setPass} secureTextEntry />
        {erreur ? <Text style={styles.err}>{erreur}</Text> : null}
        <Bouton
          label={busy ? '…' : V.connecter}
          disabled={busy || !native}
          onPress={async () => {
            if (!estIpv4(ip)) return;
            setBusy(true);
            try {
              const ok = await connecter(ip.trim(), Number(port) || PORT_LAN_PANASONIC, pass);
              if (ok) nav.replace('VideoCommande');
            } catch {
              /* erreur dans le contexte */
            } finally {
              setBusy(false);
            }
          }}
        />
        {!native ? <Text style={styles.err}>{V.natifAbsent}</Text> : null}
        <Bouton
          label={V.maquette}
          variant="ghost"
          onPress={() => {
            ouvrirMaquette();
            nav.replace('VideoCommande');
          }}
        />
      </ScrollView>
    </VideoSafe>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, gap: 10 },
  lab: { color: at.secondary, fontWeight: '700' },
  hint: { color: at.secondary, fontSize: 12 },
  warn: { color: at.accent, fontWeight: '700' },
  err: { color: at.danger, fontWeight: '700' },
  inp: {
    borderWidth: 1,
    borderColor: at.border,
    borderRadius: 6,
    color: at.text,
    paddingHorizontal: 12,
    minHeight: 48,
  },
});
