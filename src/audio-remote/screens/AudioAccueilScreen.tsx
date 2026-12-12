import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { AudioDock } from '../components/AudioDock';
import { AudioHeader, AudioSafe, BandeauSession, Bouton, Voyant } from '../components/AudioChrome';
import { A } from '../copy';
import { useAudio } from '../AudioContext';
import { at } from '../theme';
import type { AudioStackParamList } from '../types';

export default function AudioAccueilScreen() {
  const nav = useNavigation<StackNavigationProp<AudioStackParamList>>();
  const { session, reseau, osc, fermerSession } = useAudio();

  if (session.mode === 'idle') {
    return (
      <AudioSafe>
        <AudioHeader title={A.sousTitre} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{A.sessionFermee}</Text>
          <Bouton label={A.sousTitre} onPress={() => nav.replace('AudioConnexion')} />
        </View>
      </AudioSafe>
    );
  }

  const liaison =
    session.mode === 'dm7'
      ? osc.phase === 'pret'
        ? A.udpPret
        : osc.phase === 'ouvert'
          ? A.udpOuvert
          : osc.erreur ?? A.liaisonPerdue
      : A.maquetteActive;

  return (
    <AudioSafe>
      <AudioHeader title={session.label} subtitle={`Yamaha DM7 · ${session.host}:${session.port}`} />
      <ScrollView contentContainerStyle={styles.pad}>
        <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
        {reseau.vpn ? <Text style={styles.warn}>{A.vpnAlerte}</Text> : null}
        <View style={styles.card}>
          <Voyant etat={reseau.internet} label={A.internet} />
          <Voyant etat={reseau.wifiLocal} label={A.wifiLocal} />
          <Voyant
            etat={
              session.mode === 'dm7' && (osc.phase === 'ouvert' || osc.phase === 'pret')
                ? 'ok'
                : osc.phase === 'perdu' || osc.phase === 'erreur'
                  ? 'perdu'
                  : 'veille'
            }
            label={A.voyantConsole}
          />
          <Voyant
            etat={session.mode === 'dm7' && (osc.phase === 'ouvert' || osc.phase === 'pret') ? 'ok' : 'veille'}
            label={A.voyantCommandes}
          />
          <Ligne k={A.etatLiaison} v={liaison} />
          <Ligne k={A.socketWifi} v={reseau.wifiSocketLie ? A.voyantOk : A.socketDefaut} />
          {reseau.cellulaireTenu ? <Ligne k={A.cellulaireTenu} v={A.voyantOk} /> : null}
        </View>

        <Text style={styles.section}>Modes</Text>
        <View style={styles.grid}>
          <Bouton label={A.mix} onPress={() => nav.navigate('AudioMix')} />
          <Bouton label={A.monitor} onPress={() => nav.navigate('AudioMonitor')} />
          <Bouton label={A.dca} onPress={() => nav.navigate('AudioDca')} />
          <Bouton label={A.eq} variant="ghost" onPress={() => nav.navigate('AudioEq', { voie: 1 })} />
          <Bouton label={A.scenes} variant="ghost" onPress={() => nav.navigate('AudioScenes')} />
        </View>

        <Bouton
          label={A.fermer}
          variant="ghost"
          onPress={() => {
            fermerSession();
            nav.replace('AudioConnexion');
          }}
        />
      </ScrollView>
      <AudioDock />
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
  pad: { paddingHorizontal: 16, paddingBottom: 40, gap: 12 },
  card: {
    backgroundColor: at.card,
    borderRadius: at.radius,
    borderWidth: 1,
    borderColor: at.border,
    padding: 14,
    gap: 8,
  },
  section: { color: at.text, fontSize: 16, fontWeight: '800' },
  grid: { gap: 8 },
  warn: { color: at.warn, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  k: { color: at.secondary, fontSize: 14, flex: 1 },
  v: { color: at.text, fontSize: 14, fontWeight: '700', flex: 1, textAlign: 'right' },
});
