import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ARTNET_DMX } from '../adapters/pt-rz120/constantes';
import { Bouton, VideoHeader, VideoSafe } from '../components/VideoChrome';
import { VideoDock } from '../components/VideoDock';
import { V } from '../copy';
import { dmxLens } from '../adapters/pt-rz120/artnet';
import { useVideo } from '../VideoContext';
import { at } from '../theme';

export default function VideoOptiqueScreen() {
  const v = useVideo();
  const live = v.mode === 'rz120';
  const axe = async (a: 'H' | 'V' | 'F' | 'Z', sens: '+' | '-') => {
    await v.commanderOptiqueLan(a, sens);
    const ch =
      a === 'H' ? 'lensH' : a === 'V' ? 'lensV' : a === 'F' ? 'lensFocus' : 'lensZoom';
    await v.envoyerArtNet({ [ch]: dmxLens(sens, 'fin') });
    await v.envoyerArtNet({ [ch]: ARTNET_DMX.lensStop });
  };
  return (
    <VideoSafe>
      <VideoHeader title={V.optique} subtitle={V.artNet} />
      <Text style={styles.hint}>{V.bandeauOk}</Text>
      <View style={styles.pad}>
        {(['H', 'V', 'F', 'Z'] as const).map(a => (
          <View key={a} style={styles.row}>
            <Text style={styles.lab}>
              {a === 'H' ? V.lensH : a === 'V' ? V.lensV : a === 'F' ? V.focus : V.zoom}
            </Text>
            <Bouton label="−" disabled={!live} onPress={() => void axe(a, '-')} />
            <Bouton label="+" disabled={!live} onPress={() => void axe(a, '+')} />
          </View>
        ))}
        <Bouton
          label={V.lensHome}
          disabled={!live}
          onPress={() => {
            void v.commanderOptiqueLan('HOME');
            void v.envoyerArtNet({ lensPosition: ARTNET_DMX.lensHome });
          }}
        />
      </View>
      <VideoDock />
    </VideoSafe>
  );
}

const styles = StyleSheet.create({
  pad: { flex: 1, padding: 16, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lab: { color: at.text, fontWeight: '800', width: 110 },
  hint: { color: at.secondary, paddingHorizontal: 16 },
});
