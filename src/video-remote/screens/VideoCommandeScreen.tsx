import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PRESETS_IMAGE, SOURCES_LAN } from '../adapters/pt-rz120/constantes';
import { Bouton, VideoHeader, VideoSafe } from '../components/VideoChrome';
import { VideoDock } from '../components/VideoDock';
import { V } from '../copy';
import { useVideo } from '../VideoContext';
import { at } from '../theme';

function libPuissance(p: string) {
  if (p === 'marche') return V.marche;
  if (p === 'veille') return V.veille;
  if (p === 'preparation') return V.preparation;
  return V.inconnu;
}

export default function VideoCommandeScreen() {
  const v = useVideo();
  const live = v.mode === 'rz120';
  return (
    <VideoSafe>
      <VideoHeader
        title={V.commande}
        subtitle={v.modeleConfirme ?? (v.mode === 'maquette' ? V.bandeauMaquette : v.host)}
      />
      <Text style={styles.etat}>
        {libPuissance(v.puissance)} · {v.volet === 'ferme' ? V.voletFerme : v.volet === 'ouvert' ? V.voletOuvert : V.inconnu}
      </Text>
      {v.mode === 'maquette' ? <Text style={styles.warn}>{V.bandeauMaquette}</Text> : <Text style={styles.hint}>{V.bandeauOk}</Text>}
      <ScrollView contentContainerStyle={styles.pad}>
        <View style={styles.row}>
          <Bouton label={V.puissanceOn} disabled={!live} onPress={() => void v.commanderPuissance(true)} />
          <Bouton label={V.puissanceOff} variant="danger" disabled={!live} onPress={() => void v.commanderPuissance(false)} />
        </View>
        <View style={styles.row}>
          <Bouton label={V.ouvrirVolet} disabled={!live} onPress={() => void v.commanderVolet(false)} />
          <Bouton label={V.fermerVolet} variant="danger" disabled={!live} onPress={() => void v.commanderVolet(true)} />
        </View>
        <Text style={styles.lab}>{V.source}{v.source ? ` · ${v.source}` : ''}</Text>
        <View style={styles.wrap}>
          {SOURCES_LAN.map(s => (
            <Bouton key={s.code} label={s.label} variant="ghost" disabled={!live} onPress={() => void v.commanderSource(s.code)} />
          ))}
        </View>
        <Text style={styles.lab}>{V.preset}</Text>
        <View style={styles.wrap}>
          {PRESETS_IMAGE.map(s => (
            <Bouton key={s.code} label={s.label} variant="ghost" disabled={!live} onPress={() => void v.commanderPreset(s.code)} />
          ))}
        </View>
        <Bouton label="Actualiser l’état" variant="ghost" disabled={!live} onPress={() => void v.rafraichirEtat()} />
      </ScrollView>
      <VideoDock />
    </VideoSafe>
  );
}

const styles = StyleSheet.create({
  pad: { padding: 16, gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  wrap: { gap: 8 },
  lab: { color: at.secondary, fontWeight: '800', marginTop: 8 },
  etat: { color: at.text, fontWeight: '800', paddingHorizontal: 16 },
  hint: { color: at.secondary, paddingHorizontal: 16, marginBottom: 4 },
  warn: { color: at.accent, paddingHorizontal: 16, fontWeight: '700' },
});
