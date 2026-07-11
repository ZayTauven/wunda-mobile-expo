import { useEffect, useState } from 'react';
import {
  View, Text, TextInput, Pressable, KeyboardAvoidingView,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { register, getLocalities } from '@/lib/api';
import { C } from '@/constants/colors';

const ROLES = [
  { value: 'porteur', emoji: '🏗️', label: 'Porteur', sub: 'Je porte une initiative au pays' },
  { value: 'member',  emoji: '🤝', label: 'Investisseur', sub: 'Je soutiens & contribue aux projets' },
];

export default function RegisterScreen() {
  const router = useRouter();
  const [localities, setLocalities] = useState<any[]>([]);
  const [form, setForm] = useState({
    role: 'member', first_name: '', last_name: '', email: '',
    phone: '', password: '', locality: '' as any, is_diaspora: true,
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    getLocalities().then((d) => setLocalities(Array.isArray(d) ? d : d.results ?? [])).catch(console.error);
  }, []);

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  async function handleRegister() {
    if (!form.first_name || !form.last_name || !form.email || !form.password) {
      setError('Renseignez vos nom, prénom, email et mot de passe.'); return;
    }
    if (!form.locality) { setError('Choisissez votre localité d\'attache.'); return; }
    setError('');
    setLoading(true);
    try {
      await register({
        role: form.role,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        locality_id: Number(form.locality),
        is_diaspora: form.is_diaspora,
      });
      setDone(true);
    } catch (e: any) {
      const d = e?.response?.data;
      if (!e?.response) setError('Impossible de joindre le serveur. Vérifiez votre connexion réseau.');
      else if (d?.email) setError(Array.isArray(d.email) ? d.email[0] : 'Cet email est déjà utilisé.');
      else if (d?.password) setError(Array.isArray(d.password) ? d.password[0] : 'Mot de passe trop faible.');
      else setError(d?.detail ?? "Échec de l'inscription. Vérifiez vos informations.");
    } finally { setLoading(false); }
  }

  const inputStyle = {
    backgroundColor: C.surface2, borderWidth: 1, borderColor: C.border,
    borderRadius: 13, padding: 14, fontSize: 15, color: C.text,
  };

  /* ---- Écran de confirmation ---- */
  if (done) {
    const roleLabel = ROLES.find((r) => r.value === form.role)?.label ?? '';
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 18 }}>
        <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: C.brand50, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 44 }}>📨</Text>
        </View>
        <Text style={{ fontSize: 24, fontWeight: '800', letterSpacing: -0.4, color: C.text, textAlign: 'center' }}>
          Demande envoyée
        </Text>
        <Text style={{ fontSize: 14.5, color: C.text2, textAlign: 'center', lineHeight: 22 }}>
          Votre compte <Text style={{ fontWeight: '700', color: C.text }}>{roleLabel}</Text> a bien été créé.
          {'\n'}Il sera activé après vérification par un administrateur Wunda. Vous pourrez ensuite vous connecter.
        </Text>
        <Pressable
          onPress={() => router.replace('/(auth)/login')}
          style={({ pressed }) => ({
            backgroundColor: pressed ? C.brand700 : C.brand600,
            borderRadius: 14, padding: 16, alignItems: 'center', width: '100%', marginTop: 6,
          })}
        >
          <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Retour à la connexion</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 64, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={{ alignItems: 'center', marginBottom: 28 }}>
          <View style={{
            width: 56, height: 56, borderRadius: 16, backgroundColor: C.brand600,
            alignItems: 'center', justifyContent: 'center', marginBottom: 14,
            boxShadow: `0 8px 24px ${C.brand600}50`,
          }}>
            <Text style={{ color: '#fff', fontSize: 24, fontWeight: '800' }}>W</Text>
          </View>
          <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.5, color: C.text }}>Rejoindre Wunda</Text>
          <Text style={{ fontSize: 13.5, color: C.text3, marginTop: 4, textAlign: 'center' }}>
            Créez votre compte et participez à la coordination économique de la diaspora.
          </Text>
        </View>

        {/* Rôle */}
        <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.text2, marginBottom: 10 }}>Je m'inscris en tant que</Text>
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 20 }}>
          {ROLES.map((r) => {
            const active = form.role === r.value;
            return (
              <Pressable
                key={r.value}
                onPress={() => set('role', r.value)}
                style={{
                  flex: 1, padding: 14, borderRadius: 16, gap: 4,
                  borderWidth: 1.5, borderColor: active ? C.brand600 : C.border,
                  backgroundColor: active ? C.brand50 : C.surface,
                }}
              >
                <Text style={{ fontSize: 24 }}>{r.emoji}</Text>
                <Text style={{ fontSize: 15, fontWeight: '700', color: active ? C.brand700 : C.text }}>{r.label}</Text>
                <Text style={{ fontSize: 11.5, color: active ? C.brand700 : C.text3, lineHeight: 15 }}>{r.sub}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Identité */}
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Prénom</Text>
              <TextInput value={form.first_name} onChangeText={(v) => set('first_name', v)} placeholder="Prénom" placeholderTextColor={C.text3} style={inputStyle} />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Nom</Text>
              <TextInput value={form.last_name} onChangeText={(v) => set('last_name', v)} placeholder="Nom" placeholderTextColor={C.text3} style={inputStyle} />
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Email</Text>
            <TextInput value={form.email} onChangeText={(v) => set('email', v)} placeholder="votre@email.com" placeholderTextColor={C.text3} keyboardType="email-address" autoCapitalize="none" style={inputStyle} />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Téléphone (facultatif)</Text>
            <TextInput value={form.phone} onChangeText={(v) => set('phone', v)} placeholder="+269 …" placeholderTextColor={C.text3} keyboardType="phone-pad" style={inputStyle} />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Mot de passe</Text>
            <TextInput value={form.password} onChangeText={(v) => set('password', v)} placeholder="••••••••" placeholderTextColor={C.text3} secureTextEntry style={inputStyle} />
          </View>

          {/* Localité */}
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Localité d'attache</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
              {localities.map((l) => {
                const active = form.locality === l.id;
                return (
                  <Pressable
                    key={l.id}
                    onPress={() => set('locality', l.id)}
                    style={{
                      paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
                      backgroundColor: active ? C.brand600 : C.surface2,
                      borderWidth: 1, borderColor: active ? C.brand600 : C.border,
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: active ? '#fff' : C.text }}>{l.name}</Text>
                    {l.island_display ? (
                      <Text style={{ fontSize: 11, color: active ? 'rgba(255,255,255,.8)' : C.text3 }}>{l.island_display}</Text>
                    ) : null}
                  </Pressable>
                );
              })}
              {localities.length === 0 && <Text style={{ color: C.text3, fontSize: 13 }}>Chargement des localités…</Text>}
            </ScrollView>
          </View>

          {/* Diaspora toggle */}
          <Pressable onPress={() => set('is_diaspora', !form.is_diaspora)} style={{ flexDirection: 'row', alignItems: 'center', gap: 11, paddingVertical: 4 }}>
            <View style={{
              width: 44, height: 26, borderRadius: 13,
              backgroundColor: form.is_diaspora ? C.brand600 : C.surface3,
              borderWidth: 1, borderColor: form.is_diaspora ? C.brand600 : C.border2,
              justifyContent: 'center', paddingHorizontal: 2,
            }}>
              <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff', transform: [{ translateX: form.is_diaspora ? 18 : 0 }] }} />
            </View>
            <Text style={{ fontSize: 13.5, color: C.text2, flex: 1 }}>
              {form.is_diaspora ? 'Je fais partie de la diaspora' : 'Je réside dans la localité'}
            </Text>
          </Pressable>

          {error ? (
            <View style={{ backgroundColor: `${C.stReject}18`, borderRadius: 11, padding: 12 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: C.stReject }}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleRegister}
            disabled={loading}
            style={({ pressed }) => ({
              backgroundColor: pressed ? C.brand700 : C.brand600,
              borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 6,
              opacity: loading ? 0.7 : 1, boxShadow: `0 4px 14px ${C.brand600}44`,
            })}
          >
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Créer mon compte</Text>}
          </Pressable>

          <Pressable onPress={() => router.replace('/(auth)/login')} style={{ alignItems: 'center', marginTop: 10 }}>
            <Text style={{ fontSize: 13.5, color: C.text2 }}>
              Déjà inscrit ? <Text style={{ fontWeight: '700', color: C.brand700 }}>Se connecter</Text>
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
