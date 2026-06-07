import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, KeyboardAvoidingView,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { login } from '@/lib/api';
import { saveTokens, getStoredUser } from '@/lib/auth';
import { C } from '@/constants/colors';

export default function LoginScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email || !password) { setError('Email et mot de passe requis.'); return; }
    setError('');
    setLoading(true);
    try {
      const data = await login(email.trim().toLowerCase(), password);
      await saveTokens(data);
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
    } catch (e: any) {
      if (!e?.response) {
        setError('Impossible de joindre le serveur. Vérifiez votre connexion réseau.');
      } else if (e.response.status === 403) {
        setError(e.response.data?.detail ?? 'Compte non encore activé par un administrateur.');
      } else {
        setError(e.response.data?.detail ?? 'Email ou mot de passe incorrect.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand */}
        <View style={{ alignItems: 'center', marginBottom: 48 }}>
          <View style={{
            width: 64, height: 64, borderRadius: 18,
            backgroundColor: C.green600,
            alignItems: 'center', justifyContent: 'center',
            marginBottom: 16,
            boxShadow: `0 8px 24px ${C.green600}50`,
          }}>
            <Text style={{ color: '#fff', fontSize: 28, fontWeight: '800' }}>W</Text>
          </View>
          <Text style={{ fontSize: 28, fontWeight: '800', letterSpacing: -0.5, color: C.text }}>
            Wunda
          </Text>
          <Text style={{ fontSize: 14, color: C.text3, marginTop: 4 }}>
            Infrastructure de coordination économique
          </Text>
        </View>

        {/* Form */}
        <View style={{ gap: 14 }}>
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="votre@email.com"
              placeholderTextColor={C.text3}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              style={{
                backgroundColor: C.surface2,
                borderWidth: 1, borderColor: C.border,
                borderRadius: 13, padding: 14,
                fontSize: 15, color: C.text,
              }}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Mot de passe</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={C.text3}
              secureTextEntry
              autoComplete="password"
              style={{
                backgroundColor: C.surface2,
                borderWidth: 1, borderColor: C.border,
                borderRadius: 13, padding: 14,
                fontSize: 15, color: C.text,
              }}
            />
          </View>

          {error ? (
            <View style={{
              backgroundColor: `${C.stReject}18`, borderRadius: 11,
              padding: 12, flexDirection: 'row', gap: 8, alignItems: 'center',
            }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: C.stReject, flex: 1 }}>
                {error}
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            style={({ pressed }) => ({
              backgroundColor: pressed ? C.green700 : C.green600,
              borderRadius: 14, padding: 15,
              alignItems: 'center', marginTop: 8,
              opacity: loading ? 0.7 : 1,
              boxShadow: `0 4px 14px ${C.green600}44`,
            })}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                Se connecter
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => router.push('/(auth)/register' as any)}
            style={{ alignItems: 'center', marginTop: 14 }}
          >
            <Text style={{ fontSize: 14, color: C.text2 }}>
              Pas encore de compte ?{' '}
              <Text style={{ fontWeight: '700', color: C.green700 }}>Rejoindre Wunda</Text>
            </Text>
          </Pressable>
        </View>

        <Text style={{ fontSize: 12.5, color: C.text3, textAlign: 'center', marginTop: 32, lineHeight: 18 }}>
          Porteur ou investisseur · diaspora comorienne.{'\n'}
          Traçabilité totale · Gouvernance locale ancrée.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
