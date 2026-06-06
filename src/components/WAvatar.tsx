import { View, Text } from 'react-native';
import { C } from '@/constants/colors';

const COLORS = [C.green600, C.stDone, C.stDoing, C.stDispute, '#7c3aed', C.catWater];

export function initials(firstName: string, lastName: string) {
  return `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase();
}
export function avatarColor(id: number) {
  return COLORS[id % COLORS.length];
}

export default function WAvatar({
  initials: init, color = C.green600, size = 40,
}: { initials: string; color?: string; size?: number }) {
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
