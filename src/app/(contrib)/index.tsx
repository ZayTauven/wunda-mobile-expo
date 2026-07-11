import { useEffect, useState } from 'react';
import {
  ScrollView, View, Text, TextInput, Pressable, FlatList,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getInitiatives } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import InitiativeCard from '@/components/InitiativeCard';
import InitiativeRow from '@/components/InitiativeRow';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import NotifBell from '@/components/NotifBell';
import { C, fmtKMF } from '@/constants/colors';

const CHIPS = ['Toutes', 'Grande Comore', 'Anjouan', 'Mohéli', 'Éducation', 'Santé'];

export default function ExplorerScreen() {
  const router = useRouter();
  const [initiatives, setInitiatives] = useState<any[]>([]);
  const [chip, setChip] = useState('Toutes');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      // Toutes les initiatives qui acceptent des contributions
      getInitiatives({ status__in: 'OPEN,FUNDED,IN_PROGRESS' }),
      getStoredUser(),
    ]).then(([data, u]) => {
      setInitiatives(Array.isArray(data) ? data : data.results ?? []);
      setUser(u);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const featured = initiatives[0];
  const rest = initiatives.slice(1);
  const init = user ? initials(user.first_name, user.last_name) : 'W';

  return (
    <>
      <Stack.Screen options={{ title: 'Explorer', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* Header */}
        <View style={{ padding: 18, paddingTop: 56, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={{ fontSize: 14, color: C.text3, fontWeight: '500' }}>
              {user ? `Bonjour, ${user.first_name} 👋` : 'Bienvenue'}
            </Text>
            <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text, marginTop: 2 }}>
              Agir au pays
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <NotifBell />
            <WAvatar
              initials={init}
              color={C.brand600}
              size={44}
            />
          </View>
        </View>

        {/* Impact banner */}
        <View style={{
          marginHorizontal: 18, borderRadius: 18, padding: 18,
          backgroundColor: C.brand600, overflow: 'hidden',
          boxShadow: `0 6px 20px ${C.brand600}44`,
        }}>
          <Text style={{ fontSize: 12.5, fontWeight: '600', color: 'rgba(255,255,255,.85)' }}>
            Impact collectif
          </Text>
          <Text style={{ fontSize: 30, fontWeight: '800', letterSpacing: -0.5, color: '#fff', marginTop: 4, fontVariant: ['tabular-nums'] }}>
            {fmtKMF(initiatives.reduce((s, i) => s + Number(i.total_collected ?? 0), 0))}
          </Text>
          <View style={{ flexDirection: 'row', gap: 24, marginTop: 12 }}>
            <View>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#fff' }}>{initiatives.length}</Text>
              <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,.8)' }}>initiatives</Text>
            </View>
            <View>
              <Text style={{ fontSize: 17, fontWeight: '700', color: '#fff' }}>
                {initiatives.reduce((s, i) => s + (i.contributor_count ?? 0), 0)}
              </Text>
              <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,.8)' }}>contributeurs</Text>
            </View>
          </View>
        </View>

        {/* Search */}
        <View style={{
          margin: 18, marginTop: 14,
          flexDirection: 'row', alignItems: 'center', gap: 10,
          backgroundColor: C.surface2, borderRadius: 14,
          padding: 12, borderWidth: 1, borderColor: C.border,
        }}>
          <Text style={{ fontSize: 16, color: C.text3 }}>🔍</Text>
          <Text style={{ fontSize: 15, color: C.text3 }}>Rechercher une localité, un projet…</Text>
        </View>

        {/* Chips */}
        <ScrollView
          horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 18, gap: 8, paddingBottom: 14 }}
        >
          {CHIPS.map((c) => (
            <Pressable
              key={c}
              onPress={() => setChip(c)}
              style={{
                paddingHorizontal: 14, paddingVertical: 8, borderRadius: 11,
                backgroundColor: chip === c ? C.brand600 : C.surface2,
                borderWidth: 1, borderColor: chip === c ? C.brand600 : C.border,
              }}
            >
              <Text style={{
                fontSize: 13.5, fontWeight: '600',
                color: chip === c ? '#fff' : C.text2,
              }}>
                {c}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={{ paddingHorizontal: 18, gap: 16 }}>
          {loading ? (
            <Text style={{ color: C.text3, textAlign: 'center', padding: 24 }}>Chargement…</Text>
          ) : (
            <>
              {featured && (
                <InitiativeCard
                  ini={featured}
                  onPress={() => router.push(`/(contrib)/initiative/${featured.id}`)}
                  featured
                />
              )}

              {rest.length > 0 && (
                <>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, letterSpacing: -0.2 }}>
                    Près de chez vous
                  </Text>
                  {rest.map((i) => (
                    <InitiativeRow
                      key={i.id}
                      ini={i}
                      onPress={() => router.push(`/(contrib)/initiative/${i.id}`)}
                    />
                  ))}
                </>
              )}

              {initiatives.length === 0 && (
                <Text style={{ color: C.text3, textAlign: 'center', padding: 32 }}>
                  Aucune initiative active pour l'instant.
                </Text>
              )}
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}
