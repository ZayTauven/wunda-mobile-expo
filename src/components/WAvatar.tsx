import { View, Text } from 'react-native';
import { Image } from 'expo-image';
import { C } from '@/constants/colors';
import { mediaUrl } from '@/lib/api';

const COLORS = [C.brand600, C.stDone, C.stDoing, C.stDispute, '#7c3aed', C.catWater];

export function initials(firstName: string, lastName: string) {
  return `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase();
}
export function avatarColor(id: number) {
  return COLORS[id % COLORS.length];
}

export default function WAvatar({
  initials: init, color = C.brand600, size = 40, uri,
}: { initials: string; color?: string; size?: number; uri?: string | null }) {
  const src = mediaUrl(uri);
  if (src) {
    return (
      <Image
        source={{ uri: src }}
        style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.surface3 }}
        contentFit="cover"
      />
    );
  }
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: color,
      alignItems: 'center', justifyContent: 'center',
    }}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>{init}</Text>
    </View>
  );
}
