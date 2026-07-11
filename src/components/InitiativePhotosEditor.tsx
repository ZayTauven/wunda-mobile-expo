import { useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, Platform, Alert } from 'react-native';
import { Image } from 'expo-image';
import { updateInitiative, mediaUrl } from '@/lib/api';
import { C } from '@/constants/colors';

const getPicker = () => require('expo-image-picker') as typeof import('expo-image-picker');

const SLOTS = [
  { field: 'image' as const,       label: 'Avant', sub: 'État initial' },
  { field: 'image_after' as const, label: 'Après', sub: 'Réalisation' },
];

function notify(msg: string) {
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert('Wunda', msg);
}

/** Édition des photos Avant/Après d'une initiative (porteur). */
export default function InitiativePhotosEditor({
  initiative, onUpdated,
}: { initiative: any; onUpdated: (partial: { image?: string | null; image_after?: string | null }) => void }) {
  const [busy, setBusy] = useState<string | null>(null);

  async function pickAndUpload(field: 'image' | 'image_after') {
    const ImagePicker = getPicker();
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    setBusy(field);
    try {
      const fd = new FormData();
      const name = asset.fileName ?? asset.uri.split('/').pop() ?? `${field}.jpg`;
      const mime = asset.mimeType ?? 'image/jpeg';
      if (Platform.OS === 'web') {
        const blob = await (await fetch(asset.uri)).blob();
        fd.append(field, blob, name);
      } else {
        fd.append(field, { uri: asset.uri, name, type: mime } as any);
      }
      const updated = await updateInitiative(initiative.id, fd);
      onUpdated({ image: updated.image, image_after: updated.image_after });
    } catch (e: any) {
      notify(e?.response?.data?.detail ?? "Échec de l'envoi de la photo.");
    } finally { setBusy(null); }
  }

  return (
    <View style={{ backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, gap: 10 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Photos Avant / Après</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {SLOTS.map((slot) => {
          const uri = mediaUrl(initiative?.[slot.field]);
          const isUp = busy === slot.field;
          return (
            <View key={slot.field} style={{ flex: 1, gap: 6 }}>
              <View style={{ height: 96, borderRadius: 12, overflow: 'hidden', backgroundColor: C.surface2, alignItems: 'center', justifyContent: 'center' }}>
                {uri ? (
                  <Image source={{ uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" />
                ) : (
                  <Text style={{ fontSize: 11.5, color: C.text3 }}>{slot.sub}</Text>
                )}
                <View style={{ position: 'absolute', top: 6, left: 6, backgroundColor: 'rgba(8,14,11,.55)', borderRadius: 99, paddingHorizontal: 8, paddingVertical: 2 }}>
                  <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#fff' }}>{slot.label}</Text>
                </View>
              </View>
              <Pressable
                onPress={() => pickAndUpload(slot.field)}
                disabled={isUp}
                style={({ pressed }) => ({
                  borderRadius: 10, paddingVertical: 9, alignItems: 'center',
                  backgroundColor: pressed ? C.surface3 : C.surface2,
                  borderWidth: 1, borderColor: C.border,
                })}
              >
                {isUp ? <ActivityIndicator color={C.brand600} /> : (
                  <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.brand700 }}>
                    {uri ? 'Remplacer' : 'Ajouter'}
                  </Text>
                )}
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
