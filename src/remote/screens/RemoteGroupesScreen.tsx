import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { RemoteDock } from '../components/RemoteDock';
import { BandeauSession, RemoteHeader, RemoteSafe } from '../components/RemoteChrome';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';
import type { RemoteStackParamList } from '../types';

export default function RemoteGroupesScreen() {
  const nav = useNavigation<StackNavigationProp<RemoteStackParamList>>();
  const { catalogue, setSelectionId, session, commanderGroupe, selectionVerrouillee } = useRemote();

  return (
    <RemoteSafe>
      <RemoteHeader title={R.groupes} subtitle={`${catalogue.groupes.length}`} />
      <ScrollView contentContainerStyle={styles.list}>
        <BandeauSession mode={session.mode} />
        {selectionVerrouillee ? <Text style={styles.empty}>{R.selectionVerrouilleeListe}</Text> : null}
        {catalogue.groupes.length === 0 ? <Text style={styles.empty}>{R.groupeVide}</Text> : null}
        {catalogue.groupes.map(g => {
          const premier = catalogue.projecteurs.find(p => p.canal === g.canaux[0]);
          return (
            <Pressable
              key={g.id}
              onPress={() => {
                if (selectionVerrouillee) return;
                commanderGroupe(g.id);
                if (!premier) return;
                setSelectionId(premier.id);
                nav.navigate('RemoteFocus', { projecteurId: premier.id });
              }}
              style={({ pressed }) => [styles.card, { opacity: pressed ? 0.88 : 1 }]}
              accessibilityRole="button"
              accessibilityLabel={`${g.numero} ${g.label}`}
            >
              <Text style={styles.num}>{g.numero}</Text>
              <View style={styles.body}>
                <Text style={styles.label}>{g.label}</Text>
                <Text style={styles.meta}>
                  {R.canaux} {g.canaux.join(', ')}
                </Text>
              </View>
              <Text style={styles.cta}>{R.regler}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <RemoteDock />
    </RemoteSafe>
  );
}

const styles = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 8 },
  empty: { color: rt.secondary, fontSize: 15 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    backgroundColor: rt.card,
    borderRadius: rt.radius,
    borderWidth: 1,
    borderColor: rt.border,
    paddingHorizontal: 12,
    gap: 12,
  },
  num: { color: rt.accent, fontSize: 22, fontWeight: '800', width: 36, fontVariant: ['tabular-nums'] },
  body: { flex: 1 },
  label: { color: rt.text, fontSize: 16, fontWeight: '800' },
  meta: { color: rt.secondary, fontSize: 13, marginTop: 2 },
  cta: { color: rt.accent, fontWeight: '800', fontSize: 13 },
});
