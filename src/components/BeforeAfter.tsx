import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import { mediaUrl } from '@/lib/api';
import { C } from '@/constants/colors';

/** Affiche la déclinaison Avant / Après d'une initiative (lecture seule). */
export default function BeforeAfter({
  image, imageAfter, height = 150,
}: { image?: string | null; imageAfter?: string | null; height?: number }) {
  const before = mediaUrl(image);
  const after = mediaUrl(imageAfter);
  if (!after) return null; // pas de comparaison tant que l'« Après » n'existe pas

  return (
    <View style={{ gap: 8 }}>
      <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Avant / Après</Text>
      <View style={{ flexDirection: 'row', gap: 3, borderRadius: 16, overflow: 'hidden' }}>
        {[['Avant', before], ['Après', after]].map(([label, uri]) => (
          <View key={label} style={{ flex: 1, height, backgroundColor: C.surface2 }}>
            {uri ? (
              <Image source={{ uri }} style={{ flex: 1 }} contentFit="cover" />
            ) : (
              <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 12, color: C.text3 }}>—</Text>
              </View>
            )}
            <View style={{ position: 'absolute', top: 8, left: 8, backgroundColor: 'rgba(8,14,11,.6)', borderRadius: 99, paddingHorizontal: 9, paddingVertical: 3 }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#fff' }}>{label}</Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
