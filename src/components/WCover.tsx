import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import { CAT_TINT } from '@/constants/colors';
import { mediaUrl } from '@/lib/api';

const CAP: Record<string, string> = {
  school: 'École', water: 'Forage', market: 'Marché',
  health: 'Santé', solar: 'Solaire', road: 'Piste',
};

export default function WCover({
  kind, showCap = true, style, image,
}: { kind: string; showCap?: boolean; style?: object; image?: string | null }) {
  const c = CAT_TINT[kind] ?? '#16a34a';
  const uri = mediaUrl(image);
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: `${c}20` }, style]}>
      {uri ? (
        /* Photo illustrative de l'initiative */
        <Image source={{ uri }} style={{ position: 'absolute', inset: 0 }} contentFit="cover" />
      ) : (
        /* Repli : motif diagonal teinté par catégorie */
        <View style={{
          position: 'absolute', inset: 0,
          opacity: 0.35,
          backgroundColor: 'transparent',
          backgroundImage: `repeating-linear-gradient(135deg, ${c}44 0 2px, transparent 2px 12px)`,
        } as any} />
      )}
      {showCap && (
        <View style={{
          position: 'absolute', top: 10, left: 10,
          backgroundColor: 'white',
          borderRadius: 99, paddingHorizontal: 8, paddingVertical: 3,
          borderWidth: 1, borderColor: `${c}44`,
        }}>
          <Text style={{ fontSize: 10.5, fontWeight: '600', color: c, letterSpacing: 0.5 }}>
            {CAP[kind] ?? 'Initiative'}
          </Text>
        </View>
      )}
    </View>
  );
}
