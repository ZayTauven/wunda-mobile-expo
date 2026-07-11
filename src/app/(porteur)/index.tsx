import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getInitiatives, submitForReview } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import InitiativeCard from '@/components/InitiativeCard';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import NotifBell from '@/components/NotifBell';
import WPill from '@/components/WPill';
import { C, fmtKMF } from '@/constants/colors';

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
  const active = initiatives.filter((i) => ['IN_PROGRESS', 'OPEN', 'FUNDED', 'COMPLETED'].includes(i.status));
  const drafts = initiatives.filter((i) => ['DRAFT', 'REJECTED'].includes(i.status));
  const inReview = initiatives.filter((i) => ['UNDER_REVIEW', 'APPROVED'].includes(i.status));

  const DRAFT_META: Record<string, { emoji: string; label: string; color: string; hint: string }> = {
    DRAFT:        { emoji: '✏️', label: 'Brouillon',  color: C.stTodo,  hint: 'À compléter & soumettre' },
    REJECTED:     { emoji: '↩️', label: 'À corriger',  color: C.stReject, hint: 'Renvoyée — ajustez & re-soumettez' },
    UNDER_REVIEW: { emoji: '⏳', label: 'Analyse en cours', color: C.stDoing, hint: 'Examinée par le contrôle' },
    APPROVED:     { emoji: '✓',  label: 'Approuvée',   color: C.stDone,  hint: 'En attente de publication' },
  };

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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <NotifBell />
            <WAvatar initials={init} color={C.stDoing} size={44} />
          </View>
        </View>

        {/* Summary banner */}
        <View style={{
          marginHorizontal: 18, borderRadius: 18, padding: 18, overflow: 'hidden',
          backgroundColor: C.brand700,
          boxShadow: `0 6px 20px ${C.brand700}44`,
        }}>
          <View style={{ flexDirection: 'row', gap: 20 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12.5, fontWeight: '600', color: 'rgba(255,255,255,.85)' }}>Fonds reçus & tracés</Text>
              <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: '#fff', marginTop: 4, fontVariant: ['tabular-nums'] }}>
                {fmtKMF(totalRaised)}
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
              backgroundColor: pressed ? C.brand700 : C.brand600,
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

          {drafts.length > 0 && (
            <>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 8 }}>
                Brouillons à finaliser
              </Text>
              {drafts.map((i) => {
                const m = DRAFT_META[i.status] ?? DRAFT_META.DRAFT;
                return (
                  <Pressable
                    key={i.id}
                    onPress={() => router.push(`/(porteur)/initiative/${i.id}`)}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? C.surface2 : C.surface, borderRadius: 18, padding: 14,
                      borderWidth: 1, borderColor: C.border,
                      borderLeftWidth: 3, borderLeftColor: m.color,
                      flexDirection: 'row', gap: 12, alignItems: 'center',
                    })}
                  >
                    <View style={{
                      width: 52, height: 52, borderRadius: 12,
                      backgroundColor: `${m.color}18`, alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Text style={{ fontSize: 22 }}>{m.emoji}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }} numberOfLines={2}>{i.title}</Text>
                      <Text style={{ fontSize: 12.5, color: C.text3 }}>{fmtKMF(i.goal_amount)} · {i.milestones_count ?? 0} paliers</Text>
                      <WPill label={m.label} color={m.color} />
                    </View>
                    <Text style={{ fontSize: 22, color: C.text3 }}>›</Text>
                  </Pressable>
                );
              })}
            </>
          )}

          {inReview.length > 0 && (
            <>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 8 }}>
                En analyse par le contrôle
              </Text>
              {inReview.map((i) => {
                const m = DRAFT_META[i.status] ?? DRAFT_META.UNDER_REVIEW;
                return (
                  <Pressable
                    key={i.id}
                    onPress={() => router.push(`/(porteur)/initiative/${i.id}`)}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? C.surface2 : C.surface, borderRadius: 18, padding: 14,
                      borderWidth: 1, borderColor: C.border,
                      flexDirection: 'row', gap: 12, alignItems: 'center',
                    })}
                  >
                    <View style={{
                      width: 52, height: 52, borderRadius: 12,
                      backgroundColor: `${m.color}18`, alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Text style={{ fontSize: 22 }}>{m.emoji}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }} numberOfLines={2}>{i.title}</Text>
                      <Text style={{ fontSize: 12.5, color: C.text3 }}>{m.hint}</Text>
                      <WPill label={m.label} color={m.color} />
                    </View>
                  </Pressable>
                );
              })}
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
