import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import VideoConnexionScreen from './screens/VideoConnexionScreen';
import VideoCommandeScreen from './screens/VideoCommandeScreen';
import VideoOptiqueScreen from './screens/VideoOptiqueScreen';
import VideoGeometrieScreen from './screens/VideoGeometrieScreen';
import type { VideoStackParamList } from './types';

const Stack = createStackNavigator<VideoStackParamList>();

export function VideoStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="VideoConnexion">
      <Stack.Screen name="VideoConnexion" component={VideoConnexionScreen} />
      <Stack.Screen name="VideoCommande" component={VideoCommandeScreen} />
      <Stack.Screen name="VideoOptique" component={VideoOptiqueScreen} />
      <Stack.Screen name="VideoGeometrie" component={VideoGeometrieScreen} />
    </Stack.Navigator>
  );
}
