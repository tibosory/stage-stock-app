import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { StackNavigationProp } from '@react-navigation/stack';
import { filtrerProjecteurs, typesDisponibles, type TriProjecteurs } from '../adapters/stub/filterProjecteurs';
import { useRemote } from '../RemoteContext';
import { R } from '../copy';
import { rt } from '../theme';
import { RemoteDock } from '../components/RemoteDock';
import { BandeauSession, RemoteHeader, RemoteSafe } from '../components/RemoteChrome';
import type { RemoteStackParamList } from '../types';

const TRIS: { id: TriProjecteurs; label: string }[] = [
  { id: 'canal', label: R.triCanal },
  { id: 'label', label: R.triLabel },
  { id: 'univers', label: R.triUniv },
];

export default function RemoteProjecteursScreen() {
  const nav = useNavigation<StackNavigationProp<RemoteStackParamList>>();
  const { catalogue, selectionId, setSelectionId, session, selectionVerrouillee } = useRemote();
  const [recherche, setRecherche] = useState('');
  const [type, setType] = useState<string | null>(null);
  const [tri, setTri] = useState<TriProjecteurs>('canal');

  const types = useMemo(() => typesDisponibles(catalogue.projecteurs), [catalogue.projecteurs]);
  const liste = useMemo(
    () => filtrerProjecteurs(catalogue.projecteurs, { recherche, type, tri }),
    [catalogue.projecteurs, recherche, type, tri]
  );

  return (
    <RemoteSafe>
      <RemoteHeader title={R.projecteurs} subtitle={`${liste.length} / ${catalogue.projecteurs.length}`} />
      <View style={styles.pad}>
        <BandeauSession mode={session.mode} />
        {selectionVerrouillee ? <Text style={styles.lock}>{R.selectionVerrouilleeListe}</Text> : null}
        <TextInput
          value={recherche}
          onChangeText={setRecherche}
          placeholder={R.recherche}
          placeholderTextColor={rt.muted}
          style={styles.search}
          accessibilityLabel={R.recherche}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label={R.tousTypes} active={!type} onPress={() => setType(null)} />
          {types.map(t => (
            <Chip key={t} label={t} active={type === t} onPress={() => setType(t)} />
          ))}
        </ScrollView>
        <View style={styles.chips}>
          {TRIS.map(t => (
            <Chip key={t.id} label={t.label} active={tri === t.id} onPress={() => setTri(t.id)} />
          ))}
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {liste.length === 0 ? <Text style={styles.empty}>{R.videListe}</Text> : null}
        {liste.map(p => {
          const on = selectionId === p.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => {
                if (selectionVerrouillee) return;
                setSelectionId(p.id);
                nav.navigate('RemoteFocus', { projecteurId: p.id });
              }}
              style={({ pressed }) => [
                styles.row,
                on && styles.rowOn,
                { opacity: pressed ? 0.88 : 1 },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`${p.canal} ${p.label} ${p.type}`}
              accessibilityState={{ selected: on }}
            >
              <View style={styles.canalBox}>
                <Text style={styles.canal}>{p.canal}</Text>
              </View>
              <View style={styles.rowBody}>
                <Text style={styles.label}>{p.label}</Text>
                <Text style={styles.meta}>
                  {p.type} · U{p.univers}/{p.adresse} · {p.mode}
                </Text>
              </View>
              {on ? <Text style={styles.sel}>{R.selectionne}</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
      <RemoteDock />
    </RemoteSafe>
  );
}

function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.chip, active && styles.chipOn]}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
    >
      <Text style={[styles.chipTxt, active && styles.chipTxtOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16, gap: 8, marginBottom: 8 },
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: rt.borderStrong,
    justifyContent: 'center',
  },
  chipOn: { borderColor: rt.accent, backgroundColor: rt.accentSoft },
  chipTxt: { color: rt.secondary, fontWeight: '700', fontSize: 13 },
  chipTxtOn: { color: rt.accent },
  list: { paddingHorizontal: 16, paddingBottom: 40, gap: 8 },
  empty: { color: rt.secondary, fontSize: 15, paddingVertical: 24 },
  lock: { color: rt.warn, fontSize: 14, fontWeight: '700', lineHeight: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    backgroundColor: rt.card,
    borderRadius: rt.radius,
    borderWidth: 1,
    borderColor: rt.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 10,
  },
  rowOn: { borderColor: rt.accent },
  canalBox: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: rt.raised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  canal: { color: rt.accent, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] },
  rowBody: { flex: 1 },
  label: { color: rt.text, fontSize: 16, fontWeight: '800' },
  meta: { color: rt.secondary, fontSize: 13, marginTop: 2 },
  sel: { color: rt.accent, fontSize: 11, fontWeight: '800' },
});
