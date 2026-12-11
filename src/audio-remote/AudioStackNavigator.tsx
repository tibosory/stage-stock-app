import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import AudioAccueilScreen from './screens/AudioAccueilScreen';
import AudioConnexionScreen from './screens/AudioConnexionScreen';
import AudioDcaScreen from './screens/AudioDcaScreen';
import AudioEqScreen from './screens/AudioEqScreen';
import AudioMixScreen from './screens/AudioMixScreen';
import AudioMonitorScreen from './screens/AudioMonitorScreen';
import AudioScenesScreen from './screens/AudioScenesScreen';
import type { AudioStackParamList } from './types';

const Stack = createStackNavigator<AudioStackParamList>();

export function AudioStackNavigator() {
  return (
    <Stack.Navigator initialRouteName="AudioConnexion" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AudioConnexion" component={AudioConnexionScreen} />
      <Stack.Screen name="AudioAccueil" component={AudioAccueilScreen} />
      <Stack.Screen name="AudioMix" component={AudioMixScreen} />
      <Stack.Screen name="AudioMonitor" component={AudioMonitorScreen} />
      <Stack.Screen name="AudioDca" component={AudioDcaScreen} />
      <Stack.Screen name="AudioEq" component={AudioEqScreen} />
      <Stack.Screen name="AudioScenes" component={AudioScenesScreen} />
    </Stack.Navigator>
  );
}
