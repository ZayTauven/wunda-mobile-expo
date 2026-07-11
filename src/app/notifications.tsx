import { useEffect, useState } from 'react';
import { View, Text, Pressable, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '@/lib/api';
import { C } from '@/constants/colors';

interface Notif {
  id: number;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

function timeAgo(iso: string): string {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return "à l'instant";
  const m = Math.floor(s / 60);
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${Math.floor(h / 24)} j`;
}

const ICON_FOR: [RegExp, string][] = [
  [/contribution|objectif/i, '🪙'],
  [/valid/i, '✅'],
  [/contest/i, '🛡️'],
  [/fonds/i, '🔓'],
  [/rectif|révis|approuv|publi/i, '📋'],
  [/salon|message/i, '💬'],
];

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifs, setNotifs] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  function load() {
    return getNotifications()
      .then((data) => setNotifs(Array.isArray(data) ? data : data.results ?? []))
      .catch(() => {});
  }

  useEffect(() => { load().finally(() => setLoading(false)); }, []);

  const unread = notifs.filter((n) => !n.is_read).length;

  async function readOne(n: Notif) {
    if (n.is_read) return;
    setNotifs((p) => p.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    try { await markNotificationRead(n.id); } catch {}
  }

  async function readAll() {
    setNotifs((p) => p.map((x) => ({ ...x, is_read: true })));
    try { await markAllNotificationsRead(); } catch {}
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{
          paddingTop: 58, paddingBottom: 14, paddingHorizontal: 16,
          backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border,
          flexDirection: 'row', alignItems: 'center', gap: 12,
        }}>
          <Pressable
            onPress={() => router.back()}
            style={{
              width: 38, height: 38, borderRadius: 19, backgroundColor: C.surface2,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 18, color: C.text }}>‹</Text>
          </Pressable>
          <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, flex: 1 }}>
            Notifications{unread > 0 ? ` (${unread})` : ''}
          </Text>
          {unread > 0 && (
            <Pressable onPress={readAll}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: C.brand600 }}>Tout marquer lu</Text>
            </Pressable>
          )}
        </View>

        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={C.brand600} />
          </View>
        ) : (
          <FlatList
            data={notifs}
            keyExtractor={(n) => String(n.id)}
            contentContainerStyle={{ padding: 14, gap: 8, paddingBottom: 40 }}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => { setRefreshing(true); load().finally(() => setRefreshing(false)); }}
                tintColor={C.brand600}
              />
            }
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingTop: 80, gap: 10 }}>
                <Text style={{ fontSize: 36 }}>🔔</Text>
                <Text style={{ fontSize: 14, color: C.text3, textAlign: 'center', lineHeight: 20 }}>
                  Rien à signaler pour l'instant.{'\n'}Les événements de vos initiatives apparaîtront ici.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const emoji = ICON_FOR.find(([re]) => re.test(item.title))?.[1] ?? '📌';
              return (
                <Pressable
                  onPress={() => readOne(item)}
                  style={{
                    flexDirection: 'row', gap: 12, padding: 14,
                    backgroundColor: item.is_read ? C.surface : C.brand50,
                    borderRadius: 16, borderWidth: 1,
                    borderColor: item.is_read ? C.border : `${C.brand600}30`,
                  }}
                >
                  <View style={{
                    width: 38, height: 38, borderRadius: 12, backgroundColor: C.surface2,
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 17 }}>{emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                      <Text style={{
                        fontSize: 14, fontWeight: item.is_read ? '600' : '800',
                        color: C.text, flex: 1,
                      }}>
                        {item.title}
                      </Text>
                      <Text style={{ fontSize: 11, color: C.text3 }}>{timeAgo(item.created_at)}</Text>
                    </View>
                    <Text style={{ fontSize: 13, color: C.text2, marginTop: 3, lineHeight: 18.5 }}>
                      {item.message}
                    </Text>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>
    </>
  );
}
