import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { useRemote } from '../RemoteContext';
import { R } from '../copy';
import { rt } from '../theme';
import { RemoteBarrePlayback } from '../components/RemoteBarrePlayback';
import { RemoteDock } from '../components/RemoteDock';
import { BandeauSession, Bouton, RemoteHeader, RemoteSafe, Voyant } from '../components/RemoteChrome';
import type { RemoteStackParamList } from '../types';

export default function RemoteVueScreen() {
  const nav = useNavigation<StackNavigationProp<RemoteStackParamList>>();
  const { session, catalogue, reseau, osc, fermerSession } = useRemote();

  if (session.mode === 'idle') {
    return (
      <RemoteSafe>
        <RemoteHeader title={R.vue} />
        <View style={styles.pad}>
          <Text style={styles.warn}>{R.sessionFermee}</Text>
          <Bouton label={R.sousTitre} onPress={() => nav.replace('RemoteConnexion')} />
        </View>
      </RemoteSafe>
    );
  }

  return (
    <RemoteSafe>
      <RemoteHeader title={catalogue.nomConsole} subtitle={`${catalogue.modele} · ${session.host}`} />
      <ScrollView contentContainerStyle={styles.pad}>
        <BandeauSession mode={session.mode} perdu={osc.phase === 'perdu'} messagePerdu={osc.erreur} />
        {reseau.vpn ? <Text style={styles.warn}>{R.vpnAlerte}</Text> : null}
        <View style={styles.card}>
          <Voyant etat={reseau.internet} label={R.internet} />
          <Voyant etat={reseau.wifiLocal} label={R.wifiLocal} />
          <Voyant
            etat={
              session.mode === 'eos' && osc.phase === 'pret'
                ? 'ok'
                : osc.phase === 'perdu' || osc.phase === 'erreur'
                  ? 'perdu'
                  : 'veille'
            }
            label={R.voyantConsole}
          />
          <Voyant
            etat={session.mode === 'eos' && osc.phase === 'pret' ? 'ok' : 'veille'}
            label={R.voyantCommandes}
          />
          <Ligne
            k={R.etatLiaison}
            v={
              session.mode === 'eos'
                ? osc.phase === 'pret'
                  ? R.oscPingOk
                  : osc.erreur ?? R.oscPerdu
                : R.maquetteActive
            }
          />
          <Ligne
            k={R.etatAuth}
            v={
              session.mode === 'eos' && osc.phase === 'pret' ? R.commandesOsc : R.commandesInactives
            }
          />
          <Ligne k={R.socketWifi} v={reseau.wifiSocketLie ? R.voyantOk : R.socketDefaut} />
          {reseau.cellulaireTenu ? <Ligne k={R.cellulaireTenu} v={R.voyantOk} /> : null}
          <Ligne k={R.userOsc} v={osc.userOsc != null ? String(osc.userOsc) : '—'} />
          <Ligne k={R.version} v={catalogue.version ?? osc.versionEos ?? '—'} />
          <Ligne k={R.projecteurs} v={String(catalogue.projecteurs.length)} />
          <Ligne k={R.groupes} v={String(catalogue.groupes.length)} />
        </View>

        <Text style={styles.section}>{R.raccourcis}</Text>
        <View style={styles.grid}>
          <Bouton label={R.pupitre} onPress={() => nav.navigate('RemotePupitre')} />
          <Bouton label={R.projecteurs} onPress={() => nav.navigate('RemoteProjecteurs')} />
          <Bouton label={R.focus} onPress={() => nav.navigate('RemoteFocus', {})} />
          <Bouton label={R.groupes} onPress={() => nav.navigate('RemoteGroupes')} />
          <Bouton label={R.patch} onPress={() => nav.navigate('RemotePatch')} />
          <Bouton label={R.memoires} variant="ghost" onPress={() => nav.navigate('RemoteMemoires')} />
        </View>

        <Bouton
          label={R.fermer}
          variant="ghost"
          onPress={() => {
            fermerSession();
            nav.replace('RemoteConnexion');
          }}
        />
      </ScrollView>
      <RemoteBarrePlayback disabled={!(session.mode === 'eos' && osc.phase === 'pret')} />
      <RemoteDock />
    </RemoteSafe>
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
    backgroundColor: rt.card,
    borderRadius: rt.radius,
    borderWidth: 1,
    borderColor: rt.border,
    padding: 14,
    gap: 8,
  },
  section: { color: rt.text, fontSize: 16, fontWeight: '800' },
  grid: { gap: 8 },
  warn: { color: rt.warn, fontSize: 15, lineHeight: 22, fontWeight: '700' },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  k: { color: rt.secondary, fontSize: 14, flex: 1 },
  v: { color: rt.text, fontSize: 14, fontWeight: '700', flex: 1, textAlign: 'right' },
});
