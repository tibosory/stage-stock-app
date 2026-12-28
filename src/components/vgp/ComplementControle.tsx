import React from 'react';
import { Alert, Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../theme/colors';
import { Input } from '../UI';
import { effacerPiece, preparerPiece } from '../../lib/regieEcheances';
import {
  AnomalieControle,
  GRAVITE_LABELS,
  GraviteAnomalie,
  MAX_ANOMALIES,
  MAX_PHOTOS,
  PieceControle,
  PieceEnAttente,
  nomPhoto,
} from '../../lib/regieEcheances.utils';
import type { EcheancesRegie } from './useEcheancesRegie';

function Bouton({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <TouchableOpacity style={[s.btn, danger && { borderColor: Colors.red }]} onPress={onPress} accessibilityRole="button">
      <Text style={[s.btnText, danger && { color: Colors.red }]}>{label}</Text>
    </TouchableOpacity>
  );
}

export function PiecesEnAttente({ pieces, regie, editOk }: { pieces: PieceEnAttente[]; regie: EcheancesRegie; editOk: boolean }) {
  return (
    <>
      {pieces.map((p) => (
        <View key={p.pieceId} style={s.bloc}>
          <Text style={s.texte}>{p.type === 'rapport' ? `Rapport PDF · ${p.nom}` : `Photo · ${p.nom}`}</Text>
          <Text style={[s.etat, { color: p.refus ? Colors.red : Colors.yellow }]}>
            {p.refus ? `Refusée : ${p.refus}` : 'En attente d’envoi'}
          </Text>
          {p.refus && editOk ? (
            <View style={s.ligne}>
              <Bouton label="Renvoyer" onPress={() => void regie.renvoyerPiece(p.pieceId)} />
              <Bouton label="Retirer" danger onPress={() => void regie.retirerPiece(p.pieceId)} />
            </View>
          ) : null}
        </View>
      ))}
    </>
  );
}

export function ComplementControle({
  anomalies,
  onAnomalies,
  pieces,
  onPieces,
  graviteDefaut,
}: {
  anomalies: AnomalieControle[];
  onAnomalies: (a: AnomalieControle[]) => void;
  pieces: PieceControle[];
  onPieces: (f: (p: PieceControle[]) => PieceControle[]) => void;
  graviteDefaut: GraviteAnomalie;
}) {
  const photos = pieces.filter((p) => p.type === 'photo');
  const rapport = pieces.find((p) => p.type === 'rapport');

  const majAnomalie = (i: number, patch: Partial<AnomalieControle>) =>
    onAnomalies(anomalies.map((a, j) => (j === i ? { ...a, ...patch } : a)));

  const retirer = (p: PieceControle) => {
    onPieces((l) => l.filter((x) => x.pieceId !== p.pieceId));
    void effacerPiece(p);
  };

  const ajouterPhotos = async (camera: boolean) => {
    try {
      const perm = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Accès refusé', 'Autorisez l’accès aux photos dans les réglages du téléphone.');
        return;
      }
      const reste = MAX_PHOTOS - photos.length;
      const res = camera
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            quality: 0.6,
            allowsMultipleSelection: true,
            selectionLimit: reste,
          });
      if (res.canceled) return;
      let n = photos.length;
      for (const a of res.assets.slice(0, reste)) {
        n += 1;
        const p = await preparerPiece('photo', a.uri, nomPhoto(a.uri, n, a.mimeType));
        onPieces((l) => [...l, p]);
      }
    } catch (e: any) {
      Alert.alert('Photo', e?.message ?? 'La photo n’a pas pu être ajoutée.');
    }
  };

  const choisirRapport = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
      const a = res.canceled ? null : res.assets[0];
      if (!a?.uri) return;
      const nom = /\.pdf$/i.test(a.name ?? '') ? a.name : `${a.name || 'rapport'}.pdf`;
      const p = await preparerPiece('rapport', a.uri, nom);
      if (rapport) void effacerPiece(rapport);
      onPieces((l) => [...l.filter((x) => x.type !== 'rapport'), p]);
    } catch (e: any) {
      Alert.alert('Rapport PDF', e?.message ?? 'Le rapport n’a pas pu être ajouté.');
    }
  };

  return (
    <View>
      <Text style={s.titre}>Anomalies</Text>
      {anomalies.map((a, i) => (
        <View key={i} style={s.bloc}>
          <Input
            label={`Anomalie ${i + 1}`}
            value={a.description}
            onChangeText={(description) => majAnomalie(i, { description })}
            multiline
            placeholder="Défaut constaté"
          />
          <View style={s.ligne}>
            {(Object.keys(GRAVITE_LABELS) as GraviteAnomalie[]).map((g) => (
              <TouchableOpacity
                key={g}
                style={[s.opt, a.gravite === g && s.optOn]}
                onPress={() => majAnomalie(i, { gravite: g })}
                accessibilityRole="radio"
                accessibilityState={{ selected: a.gravite === g }}
              >
                <Text style={[s.btnText, a.gravite === g && { color: Colors.white }]}>{GRAVITE_LABELS[g]}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={s.ligne}>
            <Bouton label="Retirer l’anomalie" danger onPress={() => onAnomalies(anomalies.filter((_, j) => j !== i))} />
          </View>
        </View>
      ))}
      {anomalies.length < MAX_ANOMALIES ? (
        <View style={s.ligne}>
          <Bouton
            label="+ Anomalie"
            onPress={() => onAnomalies([...anomalies, { description: '', gravite: graviteDefaut }])}
          />
        </View>
      ) : null}

      <Text style={s.titre}>Photos ({photos.length}/{MAX_PHOTOS})</Text>
      {photos.length ? (
        <View style={s.ligne}>
          {photos.map((p, i) => (
            <TouchableOpacity
              key={p.pieceId}
              onPress={() =>
                Alert.alert(`Photo ${i + 1}`, 'Retirer cette photo du contrôle ?', [
                  { text: 'Annuler', style: 'cancel' },
                  { text: 'Retirer', style: 'destructive', onPress: () => retirer(p) },
                ])
              }
              accessibilityLabel={`Retirer la photo ${i + 1}`}
            >
              <Image source={{ uri: p.uri }} style={s.photo} />
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      {photos.length ? <Text style={s.aide}>Touchez une photo pour la retirer.</Text> : null}
      {photos.length < MAX_PHOTOS ? (
        <View style={s.ligne}>
          <Bouton label="Prendre une photo" onPress={() => void ajouterPhotos(true)} />
          <Bouton label="Choisir une photo" onPress={() => void ajouterPhotos(false)} />
        </View>
      ) : null}

      <Text style={s.titre}>Rapport PDF</Text>
      {rapport ? <Text style={s.texte}>{rapport.nom}</Text> : null}
      <View style={s.ligne}>
        <Bouton label={rapport ? 'Remplacer le rapport' : 'Joindre un rapport PDF'} onPress={() => void choisirRapport()} />
        {rapport ? <Bouton label="Retirer" danger onPress={() => retirer(rapport)} /> : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  titre: { color: Colors.textSecondary, fontSize: 12, fontWeight: '700', marginTop: 14, marginBottom: 6 },
  bloc: { backgroundColor: Colors.bgCardAlt, borderRadius: 10, padding: 10, marginTop: 8, marginBottom: 4 },
  texte: { color: Colors.textPrimary, fontSize: 13 },
  etat: { fontSize: 12, fontWeight: '600', marginTop: 4 },
  aide: { color: Colors.textMuted, fontSize: 11, marginTop: 4 },
  ligne: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  btn: { borderWidth: 1, borderColor: Colors.borderStrong, borderRadius: 8, paddingVertical: 9, paddingHorizontal: 12 },
  btnText: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  opt: { borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 10 },
  optOn: { backgroundColor: Colors.greenBg, borderColor: Colors.green },
  photo: { width: 72, height: 72, borderRadius: 8, backgroundColor: Colors.bgCardAlt },
});
