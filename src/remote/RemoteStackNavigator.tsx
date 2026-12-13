import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import RemoteConnexionScreen from './screens/RemoteConnexionScreen';
import RemoteVueScreen from './screens/RemoteVueScreen';
import RemoteProjecteursScreen from './screens/RemoteProjecteursScreen';
import RemoteFocusScreen from './screens/RemoteFocusScreen';
import RemoteGroupesScreen from './screens/RemoteGroupesScreen';
import RemotePatchScreen from './screens/RemotePatchScreen';
import RemoteMemoiresScreen from './screens/RemoteMemoiresScreen';
import RemotePupitreScreen from './screens/RemotePupitreScreen';
import type { RemoteStackParamList } from './types';

const Stack = createStackNavigator<RemoteStackParamList>();

export function RemoteStackNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="RemoteConnexion"
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="RemoteConnexion" component={RemoteConnexionScreen} />
      <Stack.Screen name="RemoteVue" component={RemoteVueScreen} />
      <Stack.Screen name="RemoteProjecteurs" component={RemoteProjecteursScreen} />
      <Stack.Screen name="RemoteFocus" component={RemoteFocusScreen} />
      <Stack.Screen name="RemotePupitre" component={RemotePupitreScreen} />
      <Stack.Screen name="RemoteGroupes" component={RemoteGroupesScreen} />
      <Stack.Screen name="RemotePatch" component={RemotePatchScreen} />
      <Stack.Screen name="RemoteMemoires" component={RemoteMemoiresScreen} />
    </Stack.Navigator>
  );
}
