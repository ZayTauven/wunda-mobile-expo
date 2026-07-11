import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getContributions, getActivityLogs } from '@/lib/api';
import InitiativeRow from '@/components/InitiativeRow';
import { C, fmtKMF } from '@/constants/colors';

export default function SuivisScreen() {
  const router = useRouter();
  const [initiatives, setInitiatives] = useState<any[]>([]);
  const [totalGiven, setTotalGiven] = useState(0);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getContributions().catch(() => []),
      getActivityLogs().catch(() => []),
    ]).then(([contribs, ls]) => {
      const list = Array.isArray(contribs) ? contribs : contribs.results ?? [];
      const total = list.reduce((s: number, c: any) => s + Number(c.amount ?? 0), 0);
      const seen = new Set<number>();
      const inis = list
        .map((c: any) => c.initiative_detail ?? c.initiative)
        .filter((i: any) => {
          if (!i?.id || seen.has(i.id)) return false;
          seen.add(i.id);
          return true;
        });
      setInitiatives(inis.slice(0, 10));
      setTotalGiven(total);
      setLogs((Array.isArray(ls) ? ls : ls.results ?? []).slice(0, 6));
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Stack.Screen options={{ title: 'Suivis', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View style={{ padding: 18, paddingTop: 56 }}>
          <Text style={{ fontSize: 14, color: C.text3 }}>Mes contributions</Text>
          <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text, marginTop: 2 }}>
            Mes initiatives
          </Text>
        </View>

        {totalGiven > 0 && (
          <View style={{
            marginHorizontal: 18, marginBottom: 16, borderRadius: 16,
            backgroundColor: C.brand600, padding: 16,
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
          }}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,.85)' }}>
              Total contribué
            </Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff', fontVariant: ['tabular-nums'] }}>
              {fmtKMF(totalGiven)}
            </Text>
          </View>
        )}

        <View style={{ paddingHorizontal: 18, gap: 16 }}>
          {/* Recent updates */}
          {logs.length > 0 && (
            <>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Dernières nouvelles</Text>
              {logs.map((e, i) => {
                const c = C.brand600;
                return (
                  <View key={i} style={{
                    flexDirection: 'row', gap: 13, alignItems: 'flex-start',
                    backgroundColor: C.surface, borderRadius: 16, padding: 14,
                    borderWidth: 1, borderColor: C.border,
                  }}>
                    <View style={{
                      width: 40, height: 40, borderRadius: 11,
                      backgroundColor: `${c}20`, alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Text style={{ fontSize: 16 }}>⚡</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '600', color: C.text, lineHeight: 20 }}>
                        {e.actor_name ?? 'Système'} — {e.action.toLowerCase().replace(/_/g, ' ')}
                      </Text>
                      <Text style={{ fontSize: 12, color: C.text3, marginTop: 3 }}>
                        {new Date(e.created_at).toLocaleDateString('fr-FR')}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </>
          )}

          <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 4 }}>
            Initiatives suivies
          </Text>
          {loading ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 24 }}>Chargement…</Text>
          ) : initiatives.length > 0 ? (
            initiatives.map((i) => (
              <InitiativeRow
                key={i.id}
                ini={i}
                onPress={() => router.push(`/(contrib)/initiative/${i.id}`)}
              />
            ))
          ) : (
            <View style={{
              backgroundColor: C.surface, borderRadius: 18, padding: 32,
              alignItems: 'center', borderWidth: 1, borderColor: C.border,
            }}>
              <Text style={{ fontSize: 32, marginBottom: 10 }}>🌱</Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, textAlign: 'center' }}>
                Aucune contribution pour l'instant
              </Text>
              <Text style={{ fontSize: 13, color: C.text3, marginTop: 4, textAlign: 'center', lineHeight: 18 }}>
                Explorez les initiatives et soutenez un projet près de chez vous.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </>
  );
}
