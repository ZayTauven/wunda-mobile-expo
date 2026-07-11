import { useEffect, useState } from 'react';
import { Stack } from 'expo-router/stack';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { getStoredUser, isAuthenticated } from '@/lib/auth';

export default function RootLayout() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const authed = await isAuthenticated();
      if (!authed) {
        router.replace('/(auth)/login');
      } else {
        const user = await getStoredUser();
        const role = user?.role ?? 'member';
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (role === 'agent' || role === 'chef_locality') {
          router.replace('/(validator)/' as any);
        } else if (role === 'porteur') {
          router.replace('/(porteur)/' as any);
        } else {
          router.replace('/(contrib)/' as any);
        }
      }
      setReady(true);
    })();
  }, []);

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(contrib)" />
        <Stack.Screen name="(porteur)" />
        <Stack.Screen name="(validator)" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="index" />
      </Stack>
    </>
  );
}
