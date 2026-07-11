import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getProfile, getActivityLogs } from '@/lib/api';
import { clearTokens, getStoredUser } from '@/lib/auth';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import WPill from '@/components/WPill';
import ProfileEditSheet from '@/components/ProfileEditSheet';
import { C } from '@/constants/colors';

export default function ValidatorProfilScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);

  useEffect(() => {
    getProfile().then(setUser).catch(async () => {
      const stored = await getStoredUser();
      setUser(stored);
    });
    getActivityLogs({ limit: 3 })
      .then((d) => setLogs((Array.isArray(d) ? d : d.results ?? []).slice(0, 3)))
      .catch(() => {});
  }, []);

  const isChef = user?.role === 'chef_locality';
  const roleLabel = isChef ? 'Chef de localité' : 'Agent de vérification';
  const init = user ? initials(user.first_name ?? '', user.last_name ?? '') : 'V';
  const color = user ? avatarColor(user.id ?? 2) : C.stDone;

  async function logout() {
    await clearTokens();
    router.replace('/(auth)/login');
  }

  const LOG_META: Record<string, { icon: string; color: string }> = {
    TASK_VALIDATED:   { icon: '✓',  color: C.brand600 },
    TASK_REJECTED:    { icon: '✕',  color: C.stReject },
    PROOF_ADDED:      { icon: '📷', color: C.stDoing  },
    CONTRIBUTION:     { icon: '💶', color: C.brand600 },
    MILESTONE_FUNDED: { icon: '💰', color: C.stDone   },
  };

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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={{ fontSize: 13 }}>🛡️</Text>
            <Text style={{ fontSize: 13.5, color: C.text3 }}>
              {roleLabel} · {user?.locality_name ?? user?.locality?.name ?? ''}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <WPill label={isChef ? 'Chef vérifié' : 'Agent vérifié'} color={C.brand600} />
            <WPill label="Niveau 3" color={C.stDone} />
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
            ['128', 'validées'],
            ['98%', 'fiabilité'],
            ['14', 'localités'],
          ].map(([v, l], i) => (
            <View key={i} style={{
              flex: 1, backgroundColor: C.surface2, borderRadius: 14,
              padding: 12, alignItems: 'center', gap: 3,
            }}>
              <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: C.text }}>{v}</Text>
              <Text style={{ fontSize: 11, color: C.text3, fontWeight: '500' }}>{l}</Text>
            </View>
          ))}
        </View>

        {/* Activité récente */}
        <View style={{ paddingHorizontal: 18, marginTop: 24, gap: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Activité récente</Text>
          <View style={{
            backgroundColor: C.surface, borderRadius: 18,
            borderWidth: 1, borderColor: C.border, overflow: 'hidden',
          }}>
            {logs.length > 0 ? logs.map((e, i) => {
              const meta = LOG_META[e.action] ?? { icon: '⚡', color: C.brand600 };
              return (
                <View key={i} style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12,
                  padding: 14, paddingHorizontal: 16,
                  borderBottomWidth: i < logs.length - 1 ? 1 : 0,
                  borderBottomColor: C.border,
                }}>
                  <View style={{
                    width: 34, height: 34, borderRadius: 9,
                    backgroundColor: `${meta.color}20`,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 14 }}>{meta.icon}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '500', color: C.text }}>
                      {e.action.replace(/_/g, ' ').toLowerCase()}
                    </Text>
                    <Text style={{ fontSize: 12, color: C.text3, marginTop: 1 }}>
                      {new Date(e.created_at).toLocaleDateString('fr-FR')}
                    </Text>
                  </View>
                </View>
              );
            }) : (
              [
                ['✓', C.brand600, 'Validé « Charpente neuve »', 'il y a 2h'],
                ['✕', C.stReject, 'Rejeté « Devis carrelage »', 'hier'],
                ['📷', C.stDoing, 'Preuve ajoutée à « Toiture »', '23 mars'],
              ].map(([ic, c, lb, w], i, arr) => (
                <View key={i} style={{
                  flexDirection: 'row', alignItems: 'center', gap: 12,
                  padding: 14, paddingHorizontal: 16,
                  borderBottomWidth: i < arr.length - 1 ? 1 : 0,
                  borderBottomColor: C.border,
                }}>
                  <View style={{
                    width: 34, height: 34, borderRadius: 9,
                    backgroundColor: `${c as string}20`,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 14 }}>{ic as string}</Text>
                  </View>
                  <Text style={{ flex: 1, fontSize: 14, fontWeight: '500', color: C.text }}>{lb as string}</Text>
                  <Text style={{ fontSize: 12, color: C.text3 }}>{w as string}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Logout */}
        <View style={{ paddingHorizontal: 18, marginTop: 24 }}>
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
    </>
  );
}
