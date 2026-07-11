import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable, Alert } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getTasks, getContests, resolveContest } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import WPill from '@/components/WPill';
import WCover from '@/components/WCover';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import NotifBell from '@/components/NotifBell';
import { C, fmtKMF } from '@/constants/colors';

export default function ValTasksScreen() {
  const router = useRouter();
  const [tasks, setTasks] = useState<any[]>([]);
  const [contests, setContests] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getTasks({ status: 'DONE' }),
      getStoredUser(),
      getContests({ status: 'OPEN' }).catch(() => []),
    ]).then(([data, u, cs]) => {
      setTasks(Array.isArray(data) ? data : data.results ?? []);
      setUser(u);
      setContests(Array.isArray(cs) ? cs : cs.results ?? []);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const isChef = user?.role === 'chef_locality';

  function arbitrate(contest: any, decision: 'UPHELD' | 'DISMISSED') {
    const verdict = decision === 'UPHELD'
      ? 'Retenir : le porteur devra corriger et sa réputation sera impactée (RM-12).'
      : 'Écarter : la tâche reprendra le circuit de validation.';
    Alert.alert(
      decision === 'UPHELD' ? 'Retenir la contestation ?' : 'Écarter la contestation ?',
      `${contest.task_title}\n\n${verdict}`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          style: decision === 'UPHELD' ? 'destructive' : 'default',
          onPress: async () => {
            try {
              await resolveContest(contest.id, decision, '');
              setContests((prev) => prev.filter((c) => c.id !== contest.id));
            } catch (e: any) {
              alert(e?.response?.data?.error ?? 'Arbitrage refusé');
            }
          },
        },
      ],
    );
  }

  const init = user ? initials(user.first_name, user.last_name) : 'V';
  const validatedCount = tasks.filter((t) => t.status === 'VALIDATED').length;

  return (
    <>
      <Stack.Screen options={{ title: 'À valider', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, paddingTop: 56 }}>
          <View>
            <Text style={{ fontSize: 13.5, color: C.text3 }}>
              {user?.role === 'chef_locality' ? 'Chef de localité' : 'Agent de vérification'} · {user?.locality_name ?? ''}
            </Text>
            <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text, marginTop: 2 }}>
              À valider
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <NotifBell />
            <WAvatar initials={init} color={C.stDone} size={44} />
          </View>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 18, marginBottom: 20 }}>
          {[
            [String(tasks.length), 'en attente', C.stDoing],
            [String(validatedCount), 'validées', C.brand600],
            [user?.locality_name ? '1' : '—', 'localité', C.stDone],
          ].map(([v, l, c], i) => (
            <View key={i} style={{
              flex: 1, backgroundColor: C.surface2, borderRadius: 14,
              padding: 12, alignItems: 'center', gap: 3,
            }}>
              <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: c as string }}>{v}</Text>
              <Text style={{ fontSize: 11, color: C.text3, fontWeight: '500' }}>{l}</Text>
            </View>
          ))}
        </View>

        {/* Contestations à arbitrer — RM-07 (Chef) */}
        {contests.length > 0 && (
          <View style={{ paddingHorizontal: 18, gap: 12, marginBottom: 20 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>
              Contestations à arbitrer ({contests.length})
            </Text>
            {contests.map((c) => (
              <View key={c.id} style={{
                backgroundColor: C.surface, borderRadius: 16, padding: 14,
                borderWidth: 1, borderColor: `${C.stDispute}35`, gap: 8,
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 15 }}>🛡️</Text>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, flex: 1 }} numberOfLines={1}>
                    {c.task_title}
                  </Text>
                </View>
                <Text style={{ fontSize: 12, color: C.text3 }}>
                  {c.initiative_title} · signalée par {c.filed_by_name}
                </Text>
                <Text style={{
                  fontSize: 13, color: C.text2, lineHeight: 19,
                  backgroundColor: C.surface2, borderRadius: 10, padding: 10,
                }}>
                  « {c.reason} »
                </Text>
                {isChef ? (
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
                    <Pressable
                      onPress={() => arbitrate(c, 'DISMISSED')}
                      style={({ pressed }) => ({
                        flex: 1, borderRadius: 11, paddingVertical: 10, alignItems: 'center',
                        backgroundColor: pressed ? `${C.stValid}25` : `${C.stValid}14`,
                        borderWidth: 1, borderColor: `${C.stValid}40`,
                      })}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '700', color: C.stValid }}>Écarter</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => arbitrate(c, 'UPHELD')}
                      style={({ pressed }) => ({
                        flex: 1, borderRadius: 11, paddingVertical: 10, alignItems: 'center',
                        backgroundColor: pressed ? `${C.stReject}25` : `${C.stReject}14`,
                        borderWidth: 1, borderColor: `${C.stReject}40`,
                      })}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '700', color: C.stReject }}>Retenir</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Text style={{ fontSize: 11.5, color: C.text3 }}>
                    Arbitrage réservé au Chef de la localité — RM-07.
                  </Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Task list */}
        <View style={{ paddingHorizontal: 18, gap: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>
            Tâches terminées par les porteurs
          </Text>

          {loading ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 24 }}>Chargement…</Text>
          ) : tasks.length === 0 ? (
            <View style={{
              backgroundColor: C.surface, borderRadius: 18, padding: 32,
              alignItems: 'center', borderWidth: 1, borderColor: C.border,
            }}>
              <Text style={{ fontSize: 36, marginBottom: 12 }}>✅</Text>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>Tout est validé !</Text>
              <Text style={{ fontSize: 13.5, color: C.text3, marginTop: 4, textAlign: 'center' }}>
                Aucune tâche en attente de vérification.
              </Text>
            </View>
          ) : (
            tasks.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => router.push(`/(validator)/tache/${t.id}`)}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? C.surface2 : C.surface,
                  borderRadius: 18, padding: 14,
                  borderWidth: 1, borderColor: C.border,
                  gap: 10, opacity: pressed ? 0.9 : 1,
                })}
              >
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12 }}>
                  <WCover
                    kind={t.cover ?? 'school'} showCap={false}
                    style={{ width: 46, height: 46, borderRadius: 12 }}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 4 }}>
                      <Text style={{ fontSize: 11, color: C.text3, fontFamily: 'monospace' }}>T{t.id}</Text>
                      {(t.proofs_count ?? 0) > 2 && (
                        <WPill label="Prioritaire" color={C.stDoing} />
                      )}
                    </View>
                    <Text style={{ fontSize: 15, fontWeight: '700', letterSpacing: -0.2, color: C.text, lineHeight: 20 }}>
                      {t.title}
                    </Text>
                    <Text style={{ fontSize: 12.5, color: C.text3, marginTop: 3 }}>
                      {t.milestone?.initiative?.title ?? `Tâche #${t.id}`}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>
                    {fmtKMF(t.budget)}
                  </Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 14 }}>
                  {t.deadline && (
                    <Text style={{ fontSize: 12.5, color: C.text3 }}>🕐 {t.deadline}</Text>
                  )}
                  {(t.proofs_count ?? 0) > 0 && (
                    <Text style={{ fontSize: 12.5, color: C.text3 }}>📷 {t.proofs_count} preuve{t.proofs_count > 1 ? 's' : ''}</Text>
                  )}
                </View>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>
    </>
  );
}
