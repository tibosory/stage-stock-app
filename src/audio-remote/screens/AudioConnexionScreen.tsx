import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { PORT_OSC_DM7 } from '../adapters/yamaha-dm7/adresses';
import { AudioHeader, AudioSafe, BandeauSession, Bouton, Voyant } from '../components/AudioChrome';
import { A } from '../copy';
import { estIpv4 } from '../lib/ip';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioConnexionScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { ouvrirMaquette, connecterDm7, annulerConnexion, memoriser, consoles, reseau, osc, nativeUdp, session } =
    useAudio();
  const [host, setHost] = useState('192.168.10.20');
  const [port, setPort] = useState(String(PORT_OSC_DM7));
  const occupé = osc.phase === 'connexion';

  const snap = reseau;
  const transportLabel =
    snap.typeTransport === 'wifi'
      ? A.transportWifi
      : snap.typeTransport === 'cellulaire'
        ? A.transportCell
        : snap.typeTransport === 'ethernet'
          ? A.transportEth
          : snap.typeTransport === 'aucun'
            ? A.transportAucun
            : A.voyantInconnu;

  const ouvrir = useCallback(() => {
    if (!estIpv4(host)) {
      Alert.alert(A.titre, A.ipInvalide);
      return;
    }
    ouvrirMaquette(host.trim());
    nav.replace('AudioAccueil');
  }, [host, nav, ouvrirMaquette]);

  const connecter = useCallback(async () => {
    if (!estIpv4(host)) {
      Alert.alert(A.titre, A.ipInvalide);
      return;
    }
    const p = Number(port) || PORT_OSC_DM7;
    try {
      await connecterDm7(host.trim(), p);
      nav.replace('AudioAccueil');
    } catch {
      /* osc.erreur */
    }
  }, [connecterDm7, host, nav, port]);

  return (
    <AudioSafe>
      <AudioHeader title={A.sousTitre} subtitle={A.facultatif} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
        <Text style={styles.hint}>{A.connexionDeuxChemins}</Text>
        {snap.vpn ? <Text style={styles.warn}>{A.vpnAlerte}</Text> : null}
        <Text style={styles.hint}>{A.wifiSansInternet}</Text>
        <Text style={styles.hint}>{A.vlanHint}</Text>
        <Text style={styles.hint}>{A.dualExperimental}</Text>

        <View style={styles.card}>
          <Voyant etat={snap.internet} label={A.internet} />
          <Voyant etat={snap.wifiLocal} label={`${A.wifiLocal} · ${transportLabel}`} />
          <Voyant
            etat={
              occupé || osc.phase === 'ouvert' || osc.phase === 'pret'
                ? 'ok'
                : osc.phase === 'perdu' || osc.phase === 'erreur'
                  ? 'perdu'
                  : 'veille'
            }
            label={A.voyantConsole}
          />
          <Ligne k={A.ipTerminal} v={snap.ipTerminal ?? A.ipInconnue} />
          <Ligne k="SSID" v={snap.ssid ?? A.pasDeSsid} />
          <Ligne k={A.socketWifi} v={snap.wifiSocketLie ? A.voyantOk : A.socketDefaut} />
        </View>

        <Text style={styles.section}>{A.ipConsole}</Text>
        <TextInput
          value={host}
          onChangeText={setHost}
          placeholder="192.168.x.x"
          placeholderTextColor={at.muted}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
          accessibilityLabel={A.saisirIp}
        />
        <Text style={styles.hint}>{A.portHint}</Text>
        <TextInput
          value={port}
          onChangeText={setPort}
          keyboardType="number-pad"
          style={styles.input}
          accessibilityLabel={A.port}
        />
        {!nativeUdp ? <Text style={styles.hint}>{A.nativeAbsente}</Text> : null}
        {osc.erreur ? <Text style={styles.warn}>{osc.erreur}</Text> : null}

        <View style={styles.actions}>
          <Bouton label={occupé ? A.connexionEnCours : A.connecterOsc} onPress={() => void connecter()} disabled={occupé} />
          {occupé ? <Bouton label={A.annulerConnexion} variant="ghost" onPress={annulerConnexion} /> : null}
          <Bouton label={A.ouvrirMaquette} variant="ghost" onPress={ouvrir} disabled={occupé} />
          <Bouton
            label={A.mémoriser}
            variant="ghost"
            disabled={occupé}
            onPress={() => {
              if (!estIpv4(host)) {
                Alert.alert(A.titre, A.ipInvalide);
                return;
              }
              memoriser({ host: host.trim(), label: host.trim() });
            }}
          />
        </View>

        {consoles.length ? (
          <View style={styles.card}>
            {consoles.map(c => (
              <Bouton
                key={c.host}
                label={c.label}
                variant="ghost"
                onPress={() => {
                  setHost(c.host);
                }}
              />
            ))}
          </View>
        ) : null}

        <View style={styles.card}>
          <Ligne k={A.consoleDetectee} v={A.aucuneRecherche} />
          <Ligne k={A.modele} v={session.mode === 'dm7' ? 'Yamaha DM7' : '—'} />
        </View>
      </ScrollView>
    </AudioSafe>
  );
}

function Ligne({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.ligne}>
      <Text style={styles.k}>{k}</Text>
      <Text style={styles.v}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  card: {
    backgroundColor: at.card,
    borderRadius: at.radius,
    borderWidth: 1,
    borderColor: at.border,
    padding: 14,
    gap: 8,
  },
  section: { color: at.text, fontSize: 16, fontWeight: '800' },
  hint: { color: at.muted, fontSize: 13, lineHeight: 18 },
  warn: { color: at.warn, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  input: {
    backgroundColor: at.input,
    borderWidth: 1,
    borderColor: at.borderStrong,
    borderRadius: at.radiusSm,
    color: at.text,
    fontSize: 18,
    fontWeight: '700',
    paddingHorizontal: 12,
    minHeight: at.touch,
  },
  actions: { gap: 8 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  k: { color: at.secondary, fontSize: 14, flex: 1 },
  v: { color: at.text, fontSize: 14, fontWeight: '700', flex: 1, textAlign: 'right' },
});
