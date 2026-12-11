import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AudioHomeFab } from './components/AudioChrome';
import { AudioProvider } from './AudioContext';
import { AudioStackNavigator } from './AudioStackNavigator';
import { at } from './theme';

/**
 * Espace CatTrack Audio Remote — chargé à la demande (getComponent).
 * Le Provider est détruit à la sortie : plus de DatagramSocket, plus de requestNetwork audio.
 */
export function WorkspaceAudioRemote() {
  return (
    <AudioProvider>
      <View style={styles.shell} pointerEvents="box-none">
        <AudioHomeFab />
        <AudioStackNavigator />
      </View>
    </AudioProvider>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: at.bg },
});
