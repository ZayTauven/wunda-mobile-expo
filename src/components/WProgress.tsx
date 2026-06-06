import { View } from 'react-native';
import { C } from '@/constants/colors';

export default function WProgress({
  value, color = C.green600, height = 7,
}: { value: number; color?: string; height?: number }) {
  return (
    <View style={{ height, borderRadius: 99, backgroundColor: C.surface3, overflow: 'hidden' }}>
      <View style={{
        height, borderRadius: 99,
        backgroundColor: color,
        width: `${Math.min(100, Math.max(0, value))}%`,
      }} />
    </View>
  );
}
