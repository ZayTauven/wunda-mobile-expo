import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getTasks } from '@/lib/api';
import { C, fmtKMF } from '@/constants/colors';

export default function TourneeScreen() {
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getTasks({ status: 'DONE' })
      .then((d) => setTasks(Array.isArray(d) ? d : d.results ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <Stack.Screen options={{ title: 'Tournée', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View style={{ padding: 18, paddingTop: 56 }}>
          <Text style={{ fontSize: 14, color: C.text3 }}>{tasks.length} tâche{tasks.length !== 1 ? 's' : ''} à vérifier</Text>
          <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text, marginTop: 2 }}>
            Tournée du jour
          </Text>
        </View>

        {/* Map placeholder */}
        <View style={{ marginHorizontal: 18, height: 220, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: C.border, backgroundColor: C.surface2, marginBottom: 20 }}>
          {/* Grid */}
          <View style={{ position: 'absolute', inset: 0, opacity: 0.5 }}>
            {[...Array(6)].map((_, i) => (
              <View key={i} style={{ position: 'absolute', top: i * 38, left: 0, right: 0, height: 1, backgroundColor: C.border }} />
            ))}
            {[...Array(6)].map((_, i) => (
              <View key={i} style={{ position: 'absolute', left: i * 55, top: 0, bottom: 0, width: 1, backgroundColor: C.border }} />
            ))}
          </View>
          {/* Route dots */}
          {[
            { x: 80, y: 75, c: C.brand600, n: 2 },
            { x: 180, y: 115, c: C.catWater, n: 1 },
            { x: 140, y: 160, c: C.stDispute, n: 1 },
          ].map((p, i) => (
            <View key={i} style={{
              position: 'absolute', left: p.x - 15, top: p.y - 15,
              width: 30, height: 30, borderRadius: 15,
              backgroundColor: p.c, alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 2px 8px ${p.c}66`,
            }}>
              <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{p.n}</Text>
            </View>
          ))}
          <View style={{
            position: 'absolute', bottom: 10, left: 10,
            backgroundColor: C.surface, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4,
            borderWidth: 1, borderColor: C.border,
          }}>
            <Text style={{ fontSize: 10, color: C.text3, fontFamily: 'monospace' }}>carte · Grande Comore</Text>
          </View>
        </View>

        {/* Stops */}
        <View style={{ paddingHorizontal: 18, gap: 10 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Itinéraire</Text>
          {loading ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 20 }}>Chargement…</Text>
          ) : tasks.length === 0 ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 20 }}>Aucune tâche à vérifier aujourd'hui.</Text>
          ) : (
            tasks.map((t, i) => (
              <Pressable
                key={t.id}
                onPress={() => router.push(`/(validator)/tache/${t.id}`)}
                style={({ pressed }) => ({
                  flexDirection: 'row', gap: 13, alignItems: 'center',
                  backgroundColor: pressed ? C.surface2 : C.surface,
                  borderRadius: 18, padding: 12, borderWidth: 1, borderColor: C.border,
                  opacity: pressed ? 0.9 : 1,
                })}
              >
                <View style={{
                  width: 34, height: 34, borderRadius: 17,
                  backgroundColor: C.brand600, alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>{i + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }} numberOfLines={1}>{t.title}</Text>
                  <Text style={{ fontSize: 12.5, color: C.text3, marginTop: 2 }}>
                    {t.proofs_count ?? 0} preuve{(t.proofs_count ?? 0) !== 1 ? 's' : ''} · {fmtKMF(t.budget)}
                  </Text>
                </View>
                <Text style={{ color: C.text3, fontSize: 18 }}>›</Text>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </>
  );
}
