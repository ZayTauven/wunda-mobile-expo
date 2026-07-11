import { View, Text, Pressable } from 'react-native';
import WProgress from './WProgress';
import WPill from './WPill';
import WCover from './WCover';
import { C, INI_STATUS_META, fmtKMF } from '@/constants/colors';

interface Props {
  ini: any;
  onPress: () => void;
  featured?: boolean;
}

export default function InitiativeCard({ ini, onPress, featured = false }: Props) {
  const goal   = Number(ini.goal_amount ?? ini.goal ?? 0);
  const raised = Number(ini.total_collected ?? ini.raised ?? 0);
  const pct    = goal > 0 ? Math.round((raised / goal) * 100) : (ini.progress ?? 0);
  const status = INI_STATUS_META[ini.status] ?? { label: ini.status, color: C.stTodo };
  const kind   = ini.cover ?? 'school';

  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({
      backgroundColor: C.surface,
      borderRadius: 20,
      overflow: 'hidden',
      borderWidth: 1,
      borderColor: C.border,
      boxShadow: pressed ? 'none' : '0 1px 4px rgba(15,30,22,.07)',
      opacity: pressed ? 0.92 : 1,
    })}>
      <WCover kind={kind} image={ini.image} style={{ height: featured ? 150 : 110 }} />
      <View style={{ padding: 14, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <WPill label={status.label} color={status.color} />
          {ini.reputation > 0 && (
            <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.text3 }}>{ini.reputation}% fiabilité</Text>
          )}
        </View>
        <Text style={{ fontSize: 17, fontWeight: '700', letterSpacing: -0.3, lineHeight: 22, color: C.text }}>
          {ini.title}
        </Text>
        <Text style={{ fontSize: 13, color: C.text3 }}>
          📍 {ini.locality_name ?? ini.place ?? ''}
        </Text>
        <WProgress value={pct} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
          {ini.status === 'UNDER_REVIEW' ? (
            <Text style={{ fontSize: 13, color: C.text3 }}>En attente de contrôle</Text>
          ) : (
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>
              {fmtKMF(raised)}{' '}
              <Text style={{ fontWeight: '400', color: C.text3, fontSize: 12.5 }}>/ {fmtKMF(goal)}</Text>
            </Text>
          )}
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.brand600 }}>
            {pct}%
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
