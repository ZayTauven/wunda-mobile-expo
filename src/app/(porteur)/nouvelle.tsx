import { useEffect, useState } from 'react';
import {
  ScrollView, View, Text, TextInput, Pressable, ActivityIndicator, Platform,
} from 'react-native';
import { Image } from 'expo-image';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';

// Chargement paresseux : évite toute évaluation native au montage de l'écran
// (le module natif peut manquer tant que le dev client n'est pas reconstruit).
const getPicker = () => require('expo-image-picker') as typeof import('expo-image-picker');
import { createInitiative, getLocalities } from '@/lib/api';
import { C } from '@/constants/colors';

export default function NouvelleInitiativeScreen() {
  const router = useRouter();
  const [localities, setLocalities] = useState<any[]>([]);
  const COVERS = [
    { value: 'school',  label: 'École',   emoji: '🏫' },
    { value: 'water',   label: 'Forage',  emoji: '💧' },
    { value: 'market',  label: 'Marché',  emoji: '🏪' },
    { value: 'health',  label: 'Santé',   emoji: '🏥' },
    { value: 'solar',   label: 'Solaire', emoji: '☀️' },
    { value: 'road',    label: 'Piste',   emoji: '🛤️' },
  ];

  const [form, setForm] = useState({
    title: '', description: '', locality: '' as any,
    goal_amount: '', scope: 'GLOBAL', deadline: '', cover: 'school',
  });
  const [photo, setPhoto] = useState<ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  useEffect(() => {
    getLocalities().then((d) => setLocalities(Array.isArray(d) ? d : d.results ?? [])).catch(console.error);
  }, []);

  async function pickPhoto() {
    const ImagePicker = getPicker();
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  }

  async function takePhoto() {
    const ImagePicker = getPicker();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) { alert("Autorisez l'accès à l'appareil photo."); return; }
    const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0]);
  }

  async function handleSubmit() {
    setSaving(true);
    try {
      const base: Record<string, any> = {
        title: form.title,
        description: form.description,
        cover: form.cover,
        scope: form.scope,
        locality: Number(form.locality),
        goal_amount: Number(form.goal_amount),
      };
      if (form.deadline) base.deadline = form.deadline;

      let payload: any;
      if (photo) {
        // Envoi multipart avec la photo illustrative
        const fd = new FormData();
        Object.entries(base).forEach(([k, v]) => fd.append(k, String(v)));
        const name = photo.fileName ?? photo.uri.split('/').pop() ?? 'initiative.jpg';
        const mime = photo.mimeType ?? 'image/jpeg';
        if (Platform.OS === 'web') {
          const blob = await (await fetch(photo.uri)).blob();
          fd.append('image', blob, name);
        } else {
          fd.append('image', { uri: photo.uri, name, type: mime } as any);
        }
        payload = fd;
      } else {
        payload = { ...base, deadline: form.deadline || null };
      }

      await createInitiative(payload);
      router.replace('/(porteur)/' as any);
    } catch (e: any) {
      alert(e?.response?.data?.title?.[0] ?? e?.response?.data?.detail ?? 'Erreur lors de la création');
    } finally { setSaving(false); }
  }

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>{label}</Text>
      {children}
    </View>
  );

  const inputStyle = {
    backgroundColor: C.surface2, borderWidth: 1, borderColor: C.border,
    borderRadius: 13, padding: 13, fontSize: 15, color: C.text,
  };

  return (
    <>
      <Stack.Screen options={{
        title: 'Soumettre une initiative',
        headerShown: true,
        headerBackButtonDisplayMode: 'minimal',
      }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ padding: 18, paddingBottom: 48, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Step indicator */}
        <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center', marginBottom: 4 }}>
          {[1, 2, 3].map((s) => (
            <View key={s} style={{
              height: 4, flex: 1, borderRadius: 2,
              backgroundColor: s <= step ? C.brand600 : C.surface3,
            }} />
          ))}
        </View>
        <Text style={{ fontSize: 14, color: C.text3 }}>Étape {step}/3</Text>

        {step === 1 && (
          <>
            <Field label="Titre de l'initiative *">
              <TextInput
                value={form.title}
                onChangeText={(v) => setForm((f) => ({ ...f, title: v }))}
                placeholder="Ex : Réhabilitation de l'école primaire"
                placeholderTextColor={C.text3}
                style={inputStyle}
                autoFocus
              />
            </Field>
            <Field label="Description *">
              <TextInput
                value={form.description}
                onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                placeholder="Décrivez l'objectif, le contexte et les réalisations prévues…"
                placeholderTextColor={C.text3}
                multiline numberOfLines={5}
                style={[inputStyle, { minHeight: 110, textAlignVertical: 'top' }]}
              />
            </Field>
            <Pressable
              onPress={() => form.title && form.description ? setStep(2) : alert('Remplissez tous les champs.')}
              style={({ pressed }) => ({
                backgroundColor: pressed ? C.brand700 : C.brand600,
                borderRadius: 14, padding: 15, alignItems: 'center', marginTop: 8,
              })}
            >
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Suivant →</Text>
            </Pressable>
          </>
        )}

        {step === 2 && (
          <>
            <Field label="Catégorie *">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {COVERS.map((c) => (
                  <Pressable
                    key={c.value}
                    onPress={() => setForm((f) => ({ ...f, cover: c.value }))}
                    style={{
                      flexDirection: 'row', alignItems: 'center', gap: 7,
                      paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: form.cover === c.value ? C.brand600 : C.border,
                      backgroundColor: form.cover === c.value ? C.brand50 : C.surface,
                    }}
                  >
                    <Text style={{ fontSize: 16 }}>{c.emoji}</Text>
                    <Text style={{
                      fontSize: 14, fontWeight: '600',
                      color: form.cover === c.value ? C.brand700 : C.text,
                    }}>
                      {c.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </Field>

            <Field label="Photo illustrative (facultative)">
              {photo ? (
                <View style={{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: C.border }}>
                  <Image source={{ uri: photo.uri }} style={{ width: '100%', height: 160 }} contentFit="cover" />
                  <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border }}>
                    <Pressable onPress={pickPhoto} style={{ flex: 1, padding: 11, alignItems: 'center', backgroundColor: C.surface2 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text }}>Changer</Text>
                    </Pressable>
                    <Pressable onPress={() => setPhoto(null)} style={{ flex: 1, padding: 11, alignItems: 'center', backgroundColor: C.surface2, borderLeftWidth: 1, borderLeftColor: C.border }}>
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.stReject }}>Retirer</Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Pressable onPress={takePhoto} style={({ pressed }) => ({
                    flex: 1, height: 84, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.border2,
                    alignItems: 'center', justifyContent: 'center', gap: 4,
                    backgroundColor: pressed ? C.surface3 : C.surface2,
                  })}>
                    <Text style={{ fontSize: 22 }}>📷</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.text2 }}>Photo</Text>
                  </Pressable>
                  <Pressable onPress={pickPhoto} style={({ pressed }) => ({
                    flex: 1, height: 84, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.border2,
                    alignItems: 'center', justifyContent: 'center', gap: 4,
                    backgroundColor: pressed ? C.surface3 : C.surface2,
                  })}>
                    <Text style={{ fontSize: 22 }}>🖼️</Text>
                    <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.text2 }}>Galerie</Text>
                  </Pressable>
                </View>
              )}
            </Field>

            <Field label="Localité *">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }}
                contentContainerStyle={{ paddingHorizontal: 18, gap: 8 }}>
                {localities.map((l) => (
                  <Pressable
                    key={l.id}
                    onPress={() => setForm((f) => ({ ...f, locality: l.id }))}
                    style={{
                      paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
                      backgroundColor: form.locality === l.id ? C.brand600 : C.surface2,
                      borderWidth: 1, borderColor: form.locality === l.id ? C.brand600 : C.border,
                    }}
                  >
                    <Text style={{ fontSize: 14, fontWeight: '600', color: form.locality === l.id ? '#fff' : C.text }}>
                      {l.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: form.locality === l.id ? 'rgba(255,255,255,.8)' : C.text3 }}>
                      {l.island_display}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </Field>

            <Field label="Objectif financier (KMF) *">
              <TextInput
                value={form.goal_amount}
                onChangeText={(v) => setForm((f) => ({ ...f, goal_amount: v }))}
                placeholder="Ex : 48000"
                placeholderTextColor={C.text3}
                keyboardType="numeric"
                style={inputStyle}
              />
            </Field>

            <Field label="Portée">
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {[['GLOBAL', 'Global', 'Toute la diaspora'], ['LOCAL_DIASPORA', 'Local', 'Diaspora de la localité']].map(([v, lb, sub]) => (
                  <Pressable
                    key={v}
                    onPress={() => setForm((f) => ({ ...f, scope: v }))}
                    style={{
                      flex: 1, padding: 12, borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: form.scope === v ? C.brand600 : C.border,
                      backgroundColor: form.scope === v ? C.brand50 : C.surface,
                    }}
                  >
                    <Text style={{ fontWeight: '700', color: form.scope === v ? C.brand700 : C.text }}>{lb}</Text>
                    <Text style={{ fontSize: 11.5, color: form.scope === v ? C.brand700 : C.text3, marginTop: 2 }}>{sub}</Text>
                  </Pressable>
                ))}
              </View>
            </Field>

            <Field label="Échéance (facultative)">
              <TextInput
                value={form.deadline}
                onChangeText={(v) => setForm((f) => ({ ...f, deadline: v }))}
                placeholder="AAAA-MM-JJ"
                placeholderTextColor={C.text3}
                style={inputStyle}
              />
            </Field>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <Pressable
                onPress={() => setStep(1)}
                style={({ pressed }) => ({
                  flex: 1, borderRadius: 14, padding: 15, alignItems: 'center',
                  backgroundColor: pressed ? C.surface3 : C.surface2,
                  borderWidth: 1, borderColor: C.border,
                })}
              >
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>← Retour</Text>
              </Pressable>
              <Pressable
                onPress={() => form.locality && form.goal_amount ? setStep(3) : alert('Remplissez tous les champs.')}
                style={({ pressed }) => ({
                  flex: 2, backgroundColor: pressed ? C.brand700 : C.brand600,
                  borderRadius: 14, padding: 15, alignItems: 'center',
                })}
              >
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Suivant →</Text>
              </Pressable>
            </View>
          </>
        )}

        {step === 3 && (
          <>
            <Text style={{ fontSize: 17, fontWeight: '700', color: C.text }}>Récapitulatif</Text>
            <View style={{ backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }}>
              {[
                ['Titre', form.title],
                ['Catégorie', COVERS.find((c) => c.value === form.cover)?.emoji + ' ' + (COVERS.find((c) => c.value === form.cover)?.label ?? form.cover)],
                ['Localité', localities.find((l) => l.id === Number(form.locality))?.name ?? '—'],
                ['Objectif', `${form.goal_amount} KMF`],
                ['Portée', form.scope],
                ['Échéance', form.deadline || '—'],
                ['Photo', photo ? '✓ ajoutée' : '—'],
              ].map(([k, v], i, arr) => (
                <View key={k} style={{
                  flexDirection: 'row', gap: 12, padding: 14,
                  borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: C.border,
                }}>
                  <Text style={{ fontSize: 13.5, color: C.text3, width: 80 }}>{k}</Text>
                  <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text, flex: 1 }}>{v}</Text>
                </View>
              ))}
            </View>

            <View style={{
              flexDirection: 'row', gap: 10, backgroundColor: C.brand50,
              borderRadius: 14, padding: 14, borderWidth: 1, borderColor: `${C.brand600}44`,
            }}>
              <Text style={{ fontSize: 20 }}>🔒</Text>
              <Text style={{ fontSize: 13, color: C.brand700, flex: 1, lineHeight: 18 }}>
                L'initiative sera soumise à un Contrôleur qui validera les estimations avant publication aux contributeurs.
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
              <Pressable
                onPress={() => setStep(2)}
                style={({ pressed }) => ({
                  flex: 1, borderRadius: 14, padding: 15, alignItems: 'center',
                  backgroundColor: pressed ? C.surface3 : C.surface2,
                  borderWidth: 1, borderColor: C.border,
                })}
              >
                <Text style={{ fontSize: 16, fontWeight: '700', color: C.text }}>← Retour</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                disabled={saving}
                style={({ pressed }) => ({
                  flex: 2, backgroundColor: pressed ? C.brand700 : C.brand600,
                  borderRadius: 14, padding: 15, alignItems: 'center',
                  opacity: saving ? 0.7 : 1,
                })}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Soumettre ✓</Text>
                )}
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}
