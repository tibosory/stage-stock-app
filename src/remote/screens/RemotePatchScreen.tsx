import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { filtrerProjecteurs } from '../adapters/stub/filterProjecteurs';
import { RemoteDock } from '../components/RemoteDock';
import { BandeauSession, RemoteHeader, RemoteSafe } from '../components/RemoteChrome';
import { R } from '../copy';
import { useRemote } from '../RemoteContext';
import { rt } from '../theme';

export default function RemotePatchScreen() {
  const { catalogue, session } = useRemote();
  const [recherche, setRecherche] = useState('');
  const liste = useMemo(
    () => filtrerProjecteurs(catalogue.projecteurs, { recherche, type: null, tri: 'univers' }),
    [catalogue.projecteurs, recherche]
  );

  return (
    <RemoteSafe>
      <RemoteHeader title={R.patch} subtitle={R.patchHint} />
      <View style={styles.pad}>
        <BandeauSession mode={session.mode} />
        <TextInput
          value={recherche}
          onChangeText={setRecherche}
          placeholder={R.recherche}
          placeholderTextColor={rt.muted}
          style={styles.search}
          accessibilityLabel={R.recherche}
        />
        <View style={styles.head}>
          <Text style={[styles.h, styles.c]}>{R.circuit}</Text>
          <Text style={[styles.h, styles.n]}>{R.projecteurs}</Text>
          <Text style={[styles.h, styles.u]}>U / {R.adresse}</Text>
          <Text style={[styles.h, styles.m]}>{R.mode}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {liste.map(p => (
          <View key={p.id} style={styles.row}>
            <Text style={[styles.cell, styles.c]}>{p.canal}</Text>
            <Text style={[styles.cell, styles.n]} numberOfLines={1}>
              {p.label}
            </Text>
            <Text style={[styles.cell, styles.u]}>
              {p.univers}/{p.adresse}
            </Text>
            <Text style={[styles.cell, styles.m]} numberOfLines={1}>
              {p.mode}
            </Text>
          </View>
        ))}
      </ScrollView>
      <RemoteDock />
    </RemoteSafe>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, gap: 8 },
  search: {
    minHeight: rt.touch,
    backgroundColor: rt.input,
    borderWidth: 1,
    borderColor: rt.borderStrong,
    borderRadius: rt.radiusSm,
    color: rt.text,
    fontSize: 16,
    paddingHorizontal: 14,
  },
  head: { flexDirection: 'row', gap: 8, paddingVertical: 6 },
  h: { color: rt.muted, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  list: { paddingHorizontal: 16, paddingBottom: 40 },
  row: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 44,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: rt.border,
  },
  cell: { color: rt.text, fontSize: 14, fontVariant: ['tabular-nums'] },
  c: { width: 48 },
  n: { flex: 1 },
  u: { width: 72 },
  m: { width: 88 },
});
