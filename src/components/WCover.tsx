import { View, Text } from 'react-native';
import { CAT_TINT } from '@/constants/colors';

const CAP: Record<string, string> = {
  school: 'École', water: 'Forage', market: 'Marché',
  health: 'Santé', solar: 'Solaire', road: 'Piste',
};

export default function WCover({
  kind, showCap = true, style,
}: { kind: string; showCap?: boolean; style?: object }) {
  const c = CAT_TINT[kind] ?? '#16a34a';
  return (
    <View style={[{ overflow: 'hidden', backgroundColor: `${c}20` }, style]}>
      {/* Diagonal stripe pattern via overlapping views */}
      <View style={{
        position: 'absolute', inset: 0,
        opacity: 0.35,
        backgroundColor: 'transparent',
        // Pattern via boxShadow not supported; use gradient-like bg
        backgroundImage: `repeating-linear-gradient(135deg, ${c}44 0 2px, transparent 2px 12px)`,
      }} />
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
