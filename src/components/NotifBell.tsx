import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getNotifications } from '@/lib/api';
import { C } from '@/constants/colors';

/** Cloche d'accès aux notifications, avec pastille non-lus. */
export default function NotifBell({ size = 42 }: { size?: number }) {
  const router = useRouter();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    let mounted = true;
    const load = () =>
      getNotifications()
        .then((data) => {
          if (!mounted) return;
          const list = Array.isArray(data) ? data : data.results ?? [];
          setUnread(list.filter((n: any) => !n.is_read).length);
        })
        .catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => { mounted = false; clearInterval(t); };
  }, []);

  return (
    <Pressable
      onPress={() => router.push('/notifications' as any)}
      style={{
        width: size, height: size, borderRadius: size / 2,
        backgroundColor: C.surface, borderWidth: 1, borderColor: C.border,
        alignItems: 'center', justifyContent: 'center',
      }}
    >
      <Text style={{ fontSize: 17 }}>🔔</Text>
      {unread > 0 && (
        <View style={{
          position: 'absolute', top: 6, right: 6,
          minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3,
          backgroundColor: C.stReject, alignItems: 'center', justifyContent: 'center',
          borderWidth: 2, borderColor: C.surface,
        }}>
          <Text style={{ color: '#fff', fontSize: 9, fontWeight: '800' }}>
            {unread > 9 ? '9+' : unread}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
