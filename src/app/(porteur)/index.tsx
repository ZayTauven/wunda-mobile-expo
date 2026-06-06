import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getInitiatives, submitForReview } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import InitiativeCard from '@/components/InitiativeCard';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import WPill from '@/components/WPill';
import { C, fmtEur } from '@/constants/colors';

export default function PorteurHomeScreen() {
  const router = useRouter();
  const [initiatives, setInitiatives] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getInitiatives(),
      getStoredUser(),
    ]).then(([data, u]) => {
      setInitiatives(Array.isArray(data) ? data : data.results ?? []);
      setUser(u);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const init = user ? initials(user.first_name, user.last_name) : 'P';
  const totalRaised = initiatives.reduce((s, i) => s + Number(i.total_collected ?? 0), 0);
  const active = initiatives.filter((i) => ['IN_PROGRESS', 'OPEN', 'FUNDED'].includes(i.status));
  const underReview = initiatives.filter((i) => i.status === 'UNDER_REVIEW' || i.status === 'DRAFT');

  return (
    <>
      <Stack.Screen options={{ title: 'Mes projets', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* Header */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 18, paddingTop: 56 }}>
          <View>
            <Text style={{ fontSize: 13.5, color: C.text3 }}>Porteur · {user?.locality_name ?? ''}</Text>
            <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text, marginTop: 2 }}>
              Mes projets
            </Text>
          </View>
          <WAvatar initials={init} color={C.stDoing} size={44} />
        </View>

        {/* Summary banner */}
        <View style={{
          marginHorizontal: 18, borderRadius: 18, padding: 18, overflow: 'hidden',
          backgroundColor: C.green700,
          boxShadow: `0 6px 20px ${C.green700}44`,
        }}>
          <View style={{ flexDirection: 'row', gap: 20 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: 'rgba(255,255,255,.85)' }}>Fonds reçus & tracés</Text>
              <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: '#fff', marginTop: 4, fontVariant: ['tabular-nums'] }}>
                {fmtEur(totalRaised)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: '#fff' }}>{initiatives.length}</Text>
              <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,.8)' }}>initiatives</Text>
            </View>
          </View>
        </View>

        {/* New initiative button */}
        <View style={{ paddingHorizontal: 18, marginTop: 14 }}>
          <Pressable
            onPress={() => router.push('/(porteur)/nouvelle')}
            style={({ pressed }) => ({
              backgroundColor: pressed ? C.green700 : C.green600,
              borderRadius: 14, padding: 15, alignItems: 'center',
              flexDirection: 'row', justifyContent: 'center', gap: 8,
            })}
          >
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>＋ Soumettre une initiative</Text>
          </Pressable>
        </View>

        {/* Active initiatives */}
        <View style={{ paddingHorizontal: 18, marginTop: 22, gap: 14 }}>
          {active.length > 0 && (
            <>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>En cours</Text>
              {active.map((i) => (
                <InitiativeCard
                  key={i.id}
                  ini={i}
                  onPress={() => router.push(`/(porteur)/initiative/${i.id}`)}
                />
              ))}
            </>
          )}

          {underReview.length > 0 && (
            <>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 8 }}>
                En attente de contrôle
              </Text>
              {underReview.map((i) => (
                <View key={i.id} style={{
                  backgroundColor: C.surface, borderRadius: 18, padding: 14,
                  borderWidth: 1, borderColor: C.border,
                  flexDirection: 'row', gap: 12, alignItems: 'center',
                }}>
                  <View style={{
                    width: 52, height: 52, borderRadius: 12,
                    backgroundColor: `${C.stDoing}18`, alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 22 }}>⏳</Text>
                  </View>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }} numberOfLines={2}>{i.title}</Text>
                    <Text style={{ fontSize: 12.5, color: C.text3 }}>{fmtEur(i.goal_amount)} · {i.milestones_count} paliers</Text>
                    <WPill
                      label={i.status === 'DRAFT' ? 'Brouillon' : 'Analyse en cours'}
                      color={i.status === 'DRAFT' ? C.stTodo : C.stDoing}
                    />
                  </View>
                </View>
              ))}
            </>
          )}

          {loading && (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 24 }}>Chargement…</Text>
          )}
          {!loading && initiatives.length === 0 && (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 32 }}>
              Aucune initiative. Commencez par en soumettre une !
            </Text>
          )}
        </View>
      </ScrollView>
    </>
  );
}
