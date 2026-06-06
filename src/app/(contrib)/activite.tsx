import { useEffect, useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import { Stack } from 'expo-router';
import { getActivityLogs } from '@/lib/api';
import { C } from '@/constants/colors';

export default function ActiviteScreen() {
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
          <Text style={{ fontSize: 14, color: C.text3 }}>Votre fil d'impact</Text>
          <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text, marginTop: 2 }}>
            Activité
          </Text>
        </View>

        <View style={{ paddingHorizontal: 18, gap: 0 }}>
          {loading ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 24 }}>Chargement…</Text>
          ) : logs.length === 0 ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 32 }}>
              Aucune activité pour l'instant.
            </Text>
          ) : (
            logs.map((e, i) => {
              const c = C.green600;
              return (
                <View key={i} style={{
                  flexDirection: 'row', gap: 13, paddingVertical: 14,
                  borderBottomWidth: i < logs.length - 1 ? 1 : 0,
                  borderBottomColor: C.border,
                }}>
                  <View style={{
                    width: 40, height: 40, borderRadius: 11,
                    backgroundColor: `${c}20`, alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 16 }}>⚡</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14.5, fontWeight: '600', color: C.text, lineHeight: 20 }}>
                      {e.actor_name ?? 'Système'} — {e.action.replace(/_/g, ' ').toLowerCase()}
                    </Text>
                    <Text style={{ fontSize: 12.5, color: C.text3, marginTop: 3 }}>
                      {e.entity_type} #{e.entity_id} · {new Date(e.created_at).toLocaleDateString('fr-FR')}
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
