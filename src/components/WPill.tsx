import { View, Text } from 'react-native';

export default function WPill({ label, color }: { label: string; color: string }) {
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 5,
      paddingHorizontal: 10, paddingVertical: 4,
      borderRadius: 99, alignSelf: 'flex-start',
      backgroundColor: `${color}22`,
      borderWidth: 1, borderColor: `${color}44`,
    }}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: color }} />
      <Text style={{ fontSize: 12.5, fontWeight: '600', color }}>{label}</Text>
    </View>
  );
}
