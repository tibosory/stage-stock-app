import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { estIpv4 } from '../ip';
import { useRemote } from '../RemoteContext';
import { R } from '../copy';
import { rt } from '../theme';
import { BandeauSession, Bouton, RemoteHeader, RemoteSafe, Voyant } from '../components/RemoteChrome';
import type { RemoteStackParamList } from '../types';

export default function RemoteConnexionScreen() {
  const nav = useNavigation<StackNavigationProp<RemoteStackParamList>>();
  const {
    ouvrirMaquette,
    connecterEos,
    annulerConnexion,
    memoriserConsole,
    consolesAutorisees,
    reseau,
    osc,
    nativeTcp,
    catalogue,
    session,
  } = useRemote();
  const [host, setHost] = useState('192.168.10.10');
  const [port, setPort] = useState('3037');
  const occupé = osc.phase === 'connexion' || osc.phase === 'ping' || osc.phase === 'patch';

  const snap = reseau;
  const transportLabel =
    snap.typeTransport === 'wifi'
      ? R.transportWifi
      : snap.typeTransport === 'cellulaire'
        ? R.transportCell
        : snap.typeTransport === 'ethernet'
          ? R.transportEth
          : snap.typeTransport === 'aucun'
            ? R.transportAucun
            : R.voyantInconnu;

  const ouvrir = useCallback(() => {
    if (!estIpv4(host)) {
      Alert.alert(R.titre, R.ipInvalide);
      return;
    }
    ouvrirMaquette(host.trim());
    nav.replace('RemoteVue');
  }, [host, nav, ouvrirMaquette]);

  const connecter = useCallback(async () => {
    if (!estIpv4(host)) {
      Alert.alert(R.titre, R.ipInvalide);
      return;
    }
    const p = Number(port) || 3037;
    try {
      await connecterEos(host.trim(), p);
      nav.replace('RemoteVue');
    } catch {
      /* erreur déjà dans osc.erreur */
    }
  }, [connecterEos, host, nav, port]);

  return (
    <RemoteSafe>
      <RemoteHeader title={R.sousTitre} subtitle={R.facultatif} />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <BandeauSession
          mode={session.mode}
          perdu={osc.phase === 'perdu'}
          messagePerdu={osc.erreur}
        />
        <Text style={styles.hint}>{R.connexionDeuxChemins}</Text>
        {snap.vpn ? <Text style={styles.warn}>{R.vpnAlerte}</Text> : null}
        <Text style={styles.hint}>{R.wifiSansInternet}</Text>
        <Text style={styles.hint}>{R.dualExperimental}</Text>

        <View style={styles.card}>
          <Voyant etat={snap.internet} label={R.internet} />
          <Voyant etat={snap.wifiLocal} label={`${R.wifiLocal} · ${transportLabel}`} />
          <Voyant
            etat={
              occupé || osc.phase === 'pret' ? 'ok' : osc.phase === 'perdu' || osc.phase === 'erreur' ? 'perdu' : 'veille'
            }
            label={R.voyantConsole}
          />
          <Voyant etat="veille" label={R.voyantCommandes} />
          <Ligne k={R.ipTerminal} v={snap.ipTerminal ?? R.ipInconnue} />
          <Ligne k="SSID" v={snap.ssid ?? R.pasDeSsid} />
          <Ligne
            k={R.socketWifi}
            v={snap.wifiSocketLie ? R.voyantOk : R.socketDefaut}
          />
        </View>

        <Text style={styles.section}>{R.ipConsole}</Text>
        <TextInput
          value={host}
          onChangeText={setHost}
          placeholder="192.168.x.x"
          placeholderTextColor={rt.muted}
          keyboardType="decimal-pad"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
          accessibilityLabel={R.saisirIp}
        />
        <Text style={styles.hint}>{R.portHint}</Text>
        <TextInput
          value={port}
          onChangeText={setPort}
          keyboardType="number-pad"
          style={styles.input}
          accessibilityLabel={R.port}
        />
        <Text style={styles.hint}>{R.rechercherPlusTard}</Text>
        {!nativeTcp ? <Text style={styles.hint}>{R.nativeAbsente}</Text> : null}

        <View style={styles.actions}>
          <Bouton
            label={occupé ? R.connexionEnCours : R.connecterOsc}
            onPress={() => void connecter()}
            disabled={occupé}
          />
          {occupé ? <Bouton label={R.annulerConnexion} variant="ghost" onPress={annulerConnexion} /> : null}
          <Bouton label={R.ouvrirMaquette} variant="ghost" onPress={ouvrir} disabled={occupé} />
          <Bouton
            label={R.mémoriser}
            variant="ghost"
            disabled={occupé}
            onPress={() => {
              if (!estIpv4(host)) {
                Alert.alert(R.titre, R.ipInvalide);
                return;
              }
              memoriserConsole({ host: host.trim(), label: host.trim() });
            }}
          />
        </View>

        <View style={styles.card}>
          <Ligne k={R.consoleDetectee} v={R.aucuneRecherche} />
          <Ligne k={R.modele} v={session.mode === 'eos' ? catalogue.modele : '—'} />
          <Ligne k={R.version} v={osc.versionEos ?? '—'} />
          <Ligne
            k={R.etatLiaison}
            v={
              occupé
                ? osc.phase === 'patch'
                  ? `${R.lecturePatch} ${osc.patchFaits}/${osc.patchTotal || '…'}`
                  : R.connexionEnCours
                : osc.phase === 'erreur' || osc.phase === 'perdu'
                  ? osc.erreur ?? R.oscAbsente
                  : R.oscAbsente
            }
          />
          <Ligne k={R.etatAuth} v={R.commandesInactives} />
          <Ligne k={R.userOsc} v={osc.userOsc != null ? String(osc.userOsc) : '—'} />
          <Text style={styles.note}>{R.pasAuthentifie}</Text>
          {osc.erreur ? <Text style={styles.err}>{osc.erreur}</Text> : null}
        </View>

        <Text style={styles.section}>{R.memorisees}</Text>
        {consolesAutorisees.length === 0 ? (
          <Text style={styles.hint}>{R.aucuneMemoire}</Text>
        ) : (
          consolesAutorisees.map(c => (
            <Bouton
              key={c.host}
              label={c.label}
              variant="ghost"
              onPress={() => {
                setHost(c.host);
                ouvrirMaquette(c.host, c.label);
                nav.replace('RemoteVue');
              }}
            />
          ))
        )}
      </ScrollView>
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
  scroll: { paddingHorizontal: 16, paddingBottom: 40, gap: 10 },
  card: {
    backgroundColor: rt.card,
    borderRadius: rt.radius,
    borderWidth: 1,
    borderColor: rt.border,
    padding: 14,
    gap: 8,
  },
  section: {
    color: rt.text,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 8,
  },
  input: {
    minHeight: rt.touch,
    backgroundColor: rt.input,
    borderWidth: 1,
    borderColor: rt.borderStrong,
    borderRadius: rt.radiusSm,
    color: rt.text,
    fontSize: 18,
    fontVariant: ['tabular-nums'],
    paddingHorizontal: 14,
  },
  hint: { color: rt.secondary, fontSize: 13, lineHeight: 18 },
  warn: { color: rt.warn, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  note: { color: rt.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
  err: { color: rt.danger, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  actions: { gap: 8 },
  ligne: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, minHeight: 28 },
  k: { color: rt.secondary, fontSize: 14, flex: 1 },
  v: { color: rt.text, fontSize: 14, fontWeight: '700', flex: 1, textAlign: 'right' },
});
