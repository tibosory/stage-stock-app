import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ARTNET_DMX, GEOMETRIE_LAN } from '../adapters/pt-rz120/constantes';
import { Bouton, VideoHeader, VideoSafe } from '../components/VideoChrome';
import { VideoDock } from '../components/VideoDock';
import { V } from '../copy';
import { useVideo } from '../VideoContext';
import { at } from '../theme';

const ARTNET_GEO: Record<string, number> = {
  '+00000': ARTNET_DMX.geometryOff,
  '+00001': ARTNET_DMX.geometryKeystone,
  '+00002': ARTNET_DMX.geometryCurved,
  '+00010': ARTNET_DMX.geometryCorner,
};

export default function VideoGeometrieScreen() {
  const v = useVideo();
  const live = v.mode === 'rz120';
  return (
    <VideoSafe>
      <VideoHeader title={V.geometrie} subtitle="LAN GMMI0 + Art-Net CH9 (mode 2)" />
      <Text style={styles.hint}>{V.bandeauOk}</Text>
      <View style={styles.pad}>
        {GEOMETRIE_LAN.map(g => (
          <Bouton
            key={g.code}
            label={g.label}
            variant="ghost"
            disabled={!live}
            onPress={() => {
              void v.commanderGeometrie(g.code);
              const dmx = ARTNET_GEO[g.code];
              if (dmx != null) void v.envoyerArtNet({ geometry: dmx });
            }}
          />
        ))}
      </View>
      <VideoDock />
    </VideoSafe>
  );
}

const styles = StyleSheet.create({
  pad: { flex: 1, padding: 16, gap: 8 },
  hint: { color: at.secondary, paddingHorizontal: 16, marginBottom: 8 },
});
