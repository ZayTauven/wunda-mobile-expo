import { useEffect, useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import { Stack } from 'expo-router';
import { getActivityLogs } from '@/lib/api';
import { C } from '@/constants/colors';

const LOG_META: Record<string, { icon: string; color: string }> = {
  TASK_VALIDATED:   { icon: '✓',  color: C.green600 },
  TASK_REJECTED:    { icon: '✕',  color: C.stReject },
  CONTRIBUTION:     { icon: '💶', color: C.green600 },
  PROOF_ADDED:      { icon: '📷', color: C.stDoing  },
  PROOF_VALIDATED:  { icon: '🔒', color: C.stDone   },
  MILESTONE_FUNDED: { icon: '💰', color: C.stDone   },
  DISPUTE:          { icon: '⚠️', color: C.stDispute },
};

export default function PorteurActiviteScreen() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getActivityLogs()
      .then((d) => setLogs((Array.isArray(d) ? d : d.results ?? []).slice(0, 20)))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Stack.Screen options={{ title: 'Activité', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View style={{ padding: 18, paddingTop: 56 }}>
          <Text style={{ fontSize: 14, color: C.text3 }}>Suivi de vos projets</Text>
          <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text, marginTop: 2 }}>
            Activité
          </Text>
        </View>

        <View style={{ paddingHorizontal: 18, gap: 0 }}>
          {loading ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 24 }}>Chargement…</Text>
          ) : logs.length === 0 ? (
            <View style={{
              backgroundColor: C.surface, borderRadius: 18, padding: 32,
              alignItems: 'center', borderWidth: 1, borderColor: C.border,
            }}>
              <Text style={{ fontSize: 32, marginBottom: 10 }}>📋</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Aucune activité</Text>
              <Text style={{ fontSize: 13, color: C.text3, marginTop: 4, textAlign: 'center' }}>
                Les validations, contributions et mises à jour apparaîtront ici.
              </Text>
            </View>
          ) : (
            logs.map((e, i) => {
              const meta = LOG_META[e.action] ?? { icon: '⚡', color: C.green600 };
              return (
                <View key={i} style={{
                  flexDirection: 'row', gap: 13, paddingVertical: 14,
                  borderBottomWidth: i < logs.length - 1 ? 1 : 0,
                  borderBottomColor: C.border,
                }}>
                  <View style={{
                    width: 40, height: 40, borderRadius: 11,
                    backgroundColor: `${meta.color}20`, alignItems: 'center', justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    <Text style={{ fontSize: 15, color: meta.color }}>{meta.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '600', color: C.text, lineHeight: 20 }}>
                      {e.actor_name ?? 'Système'} — {e.action.replace(/_/g, ' ').toLowerCase()}
                    </Text>
                    <Text style={{ fontSize: 12.5, color: C.text3, marginTop: 3 }}>
                      {e.entity_type} · {new Date(e.created_at).toLocaleDateString('fr-FR')}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </ScrollView>
    </>
  );
}
