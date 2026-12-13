import React from 'react';
import { StyleSheet, View } from 'react-native';
import { VideoHomeFab } from './components/VideoChrome';
import { VideoProvider } from './VideoContext';
import { VideoStackNavigator } from './VideoStackNavigator';
import { at } from './theme';

export function WorkspaceVideoRemote() {
  return (
    <VideoProvider>
      <View style={styles.shell} pointerEvents="box-none">
        <VideoHomeFab />
        <VideoStackNavigator />
      </View>
    </VideoProvider>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, backgroundColor: at.bg },
});
