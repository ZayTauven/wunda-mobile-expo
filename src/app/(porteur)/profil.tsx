import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getProfile, getInitiatives, getContributions } from '@/lib/api';
import { clearTokens, getStoredUser } from '@/lib/auth';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import WPill from '@/components/WPill';
import ProfileEditSheet from '@/components/ProfileEditSheet';
import KycSheet from '@/components/KycSheet';
import { C, fmtEur } from '@/constants/colors';

const KYC_CARD: Record<string, { icon: string; label: string; color: string; sub: string }> = {
  none:     { icon: '🪪', label: 'Identité à vérifier', color: C.stDoing,  sub: 'Obligatoire pour activer votre compte porteur.' },
  pending:  { icon: '⏳', label: 'Vérification en cours', color: C.stDoing, sub: 'Vos documents sont en cours d\'examen.' },
  verified: { icon: '✅', label: 'Identité vérifiée',     color: C.green600, sub: 'Votre identité est confirmée.' },
  rejected: { icon: '⚠️', label: 'Documents rejetés',     color: C.stReject, sub: 'Soumettez à nouveau des documents conformes.' },
};

const MENU = [
  ['📁', 'Mes documents & contrats'],
  ['📷', 'Bibliothèque de preuves'],
  ['🎓', 'Formation porteur de projet'],
  ['🔔', 'Notifications'],
];

export default function PorteurProfilScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [kycOpen, setKycOpen] = useState(false);
  const [stats, setStats] = useState({ initiatives: 0, raised: 0, tasks: 0 });

  useEffect(() => {
    getProfile().then(setUser).catch(async () => {
      const stored = await getStoredUser();
      setUser(stored);
    });
    Promise.all([
      getInitiatives().catch(() => []),
    ]).then(([inis]) => {
      const list = Array.isArray(inis) ? inis : inis.results ?? [];
      const raised = list.reduce((s: number, i: any) => s + Number(i.total_collected ?? 0), 0);
      const tasks = list.reduce((s: number, i: any) =>
        s + (i.milestones?.reduce((ms: number, m: any) => ms + (m.tasks?.length ?? 0), 0) ?? 0), 0);
      setStats({ initiatives: list.length, raised, tasks });
    }).catch(console.error);
  }, []);

  const init = user ? initials(user.first_name ?? '', user.last_name ?? '') : 'P';
  const color = user ? avatarColor(user.id ?? 1) : C.stDoing;

  async function logout() {
    await clearTokens();
    router.replace('/(auth)/login');
  }

  return (
    <>
      <Stack.Screen options={{ title: 'Profil', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <View style={{ padding: 18, paddingTop: 56 }}>
          <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text }}>
            Profil
          </Text>
        </View>

        {/* Identity card */}
        <View style={{
          marginHorizontal: 18,
          backgroundColor: C.surface, borderRadius: 20,
          borderWidth: 1, borderColor: C.border,
          padding: 20, alignItems: 'center', gap: 10,
        }}>
          <WAvatar initials={init} color={color} size={80} uri={user?.avatar} />
          <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.3, color: C.text }}>
            {user?.first_name ?? ''} {user?.last_name ?? ''}
          </Text>
          <Text style={{ fontSize: 13.5, color: C.text3 }}>
            📍 {user?.locality_name ?? user?.locality?.name ?? ''} · {user?.is_diaspora ? 'Diaspora' : 'Membre local'}
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <WPill label="Porteur de projet" color={C.stDoing} />
            <WPill label="Vérifié" color={C.green600} />
          </View>
          <Pressable
            onPress={() => setEditing(true)}
            style={({ pressed }) => ({
              marginTop: 4, paddingHorizontal: 16, paddingVertical: 9, borderRadius: 11,
              borderWidth: 1, borderColor: C.border,
              backgroundColor: pressed ? C.surface2 : C.surface,
            })}
          >
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.text }}>✎ Modifier le profil</Text>
          </Pressable>
        </View>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 10, marginHorizontal: 18, marginTop: 16 }}>
          {[
            [fmtEur(stats.raised), 'Fonds reçus'],
            [String(stats.initiatives), 'Initiatives'],
            [String(stats.tasks), 'Tâches'],
          ].map(([v, l], i) => (
            <View key={i} style={{
              flex: 1, backgroundColor: C.surface2, borderRadius: 14,
              padding: 12, alignItems: 'center', gap: 3,
            }}>
              <Text style={{ fontSize: 15, fontWeight: '800', letterSpacing: -0.3, color: C.text }}>{v}</Text>
              <Text style={{ fontSize: 11, color: C.text3, fontWeight: '500' }}>{l}</Text>
            </View>
          ))}
        </View>

        {/* KYC — obligatoire pour les porteurs */}
        {(() => {
          const k = KYC_CARD[user?.kyc_status ?? 'none'] ?? KYC_CARD.none;
          return (
            <Pressable
              onPress={() => setKycOpen(true)}
              style={({ pressed }) => ({
                marginHorizontal: 18, marginTop: 16,
                backgroundColor: pressed ? C.surface2 : `${k.color}12`, borderRadius: 16,
                padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center',
                borderWidth: 1, borderColor: `${k.color}30`,
              })}
            >
              <Text style={{ fontSize: 24 }}>{k.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>{k.label}</Text>
                <Text style={{ fontSize: 12.5, color: C.text2, marginTop: 2, lineHeight: 17 }}>{k.sub}</Text>
              </View>
              <Text style={{ color: C.text3, fontSize: 18 }}>›</Text>
            </Pressable>
          );
        })()}

        {/* Engagement score */}
        <View style={{
          marginHorizontal: 18, marginTop: 16,
          backgroundColor: `${C.stDoing}14`, borderRadius: 16,
          padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center',
          borderWidth: 1, borderColor: `${C.stDoing}30`,
        }}>
          <Text style={{ fontSize: 24 }}>🏗️</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>Porteur actif</Text>
            <Text style={{ fontSize: 12.5, color: C.text2, marginTop: 2, lineHeight: 17 }}>
              Vos initiatives sont tracées, vérifiées et publiées aux contributeurs de la diaspora.
            </Text>
          </View>
        </View>

        {/* Menu */}
        <View style={{ paddingHorizontal: 18, marginTop: 24, gap: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Gestion</Text>
          <View style={{
            backgroundColor: C.surface, borderRadius: 18,
            borderWidth: 1, borderColor: C.border, overflow: 'hidden',
          }}>
            {MENU.map(([ic, lb], i) => (
              <Pressable key={i} style={({ pressed }) => ({
                flexDirection: 'row', alignItems: 'center', gap: 13,
                padding: 15, paddingHorizontal: 16,
                borderBottomWidth: i < MENU.length - 1 ? 1 : 0,
                borderBottomColor: C.border,
                backgroundColor: pressed ? C.surface2 : C.surface,
              })}>
                <Text style={{ fontSize: 18 }}>{ic}</Text>
                <Text style={{ flex: 1, fontSize: 15, fontWeight: '500', color: C.text }}>{lb}</Text>
                <Text style={{ color: C.text3, fontSize: 16 }}>›</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Logout */}
        <View style={{ paddingHorizontal: 18, marginTop: 16 }}>
          <Pressable
            onPress={logout}
            style={({ pressed }) => ({
              backgroundColor: pressed ? `${C.stReject}20` : `${C.stReject}14`,
              borderRadius: 14, padding: 15, alignItems: 'center',
            })}
          >
            <Text style={{ color: C.stReject, fontSize: 15, fontWeight: '700' }}>Se déconnecter</Text>
          </Pressable>
        </View>
      </ScrollView>

      <ProfileEditSheet
        visible={editing}
        user={user}
        onClose={() => setEditing(false)}
        onSaved={(u) => setUser((prev: any) => ({ ...prev, ...u }))}
      />

      <KycSheet
        visible={kycOpen}
        user={user}
        onClose={() => setKycOpen(false)}
        onUpdated={(p) => setUser((prev: any) => ({ ...prev, ...p }))}
      />
    </>
  );
}
