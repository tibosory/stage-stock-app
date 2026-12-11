import React from 'react';
import { StyleSheet, View } from 'react-native';
import { RemoteHomeFab } from './components/RemoteChrome';
import { RemoteProvider } from './RemoteContext';
import { RemoteStackNavigator } from './RemoteStackNavigator';
import { rt } from './theme';

/**
 * Espace CatTrack Remote — chargé à la demande depuis App.tsx (getComponent).
 * Le Provider est détruit à la sortie : plus de session, plus de file, plus d’écoute NetInfo des écrans.
 */
export function WorkspaceRemote() {
  return (
    <RemoteProvider>
      <View style={styles.shell} pointerEvents="box-none">
        <RemoteHomeFab />
        <RemoteStackNavigator />
      </View>
    </RemoteProvider>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: rt.bg },
});
