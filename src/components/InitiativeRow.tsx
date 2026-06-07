import { View, Text, Pressable } from 'react-native';
import WProgress from './WProgress';
import WCover from './WCover';
import { C } from '@/constants/colors';

export default function InitiativeRow({ ini, onPress }: { ini: any; onPress: () => void }) {
  const goal   = Number(ini.goal_amount ?? ini.goal ?? 0);
  const raised = Number(ini.total_collected ?? ini.raised ?? 0);
  const pct    = goal > 0 ? Math.round((raised / goal) * 100) : (ini.progress ?? 0);
  const kind   = ini.cover ?? 'school';
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({
      flexDirection: 'row', gap: 13, alignItems: 'center',
      backgroundColor: C.surface, borderRadius: 18, padding: 12,
      borderWidth: 1, borderColor: C.border,
      boxShadow: pressed ? 'none' : '0 1px 3px rgba(15,30,22,.05)',
      opacity: pressed ? 0.9 : 1,
    })}>
      <WCover kind={kind} image={ini.image} showCap={false} style={{ width: 60, height: 60, borderRadius: 13 }} />
      <View style={{ flex: 1, gap: 5 }}>
        <Text style={{ fontSize: 15, fontWeight: '700', letterSpacing: -0.2, color: C.text }} numberOfLines={2}>
          {ini.title}
        </Text>
        <Text style={{ fontSize: 12.5, color: C.text3 }}>
          📍 {ini.locality_name ?? ini.place ?? ''}
        </Text>
        <WProgress value={pct} height={5} />
      </View>
    </Pressable>
  );
}
