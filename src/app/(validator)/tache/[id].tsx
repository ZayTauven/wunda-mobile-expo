import { useEffect, useState } from 'react';
import {
  ScrollView, View, Text, Pressable, Modal,
  TextInput, ActivityIndicator,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { getTask, createValidation, uploadProof } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import WCover from '@/components/WCover';
import WPill from '@/components/WPill';
import { C, fmtEur } from '@/constants/colors';

const CHECKLIST = [
  'Travaux conformes à la description',
  'Qualité d\'exécution satisfaisante',
  'Cohérent avec le budget alloué',
];

export default function ValTaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [task, setTask] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [checks, setChecks] = useState<boolean[]>(CHECKLIST.map(() => true));
  const [activeProof, setActiveProof] = useState(0);
  const [result, setResult] = useState<'validated' | 'rejected' | null>(null);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  // Proof upload sheet
  const [showProofSheet, setShowProofSheet] = useState(false);
  const [proofCaption, setProofCaption] = useState('');
  const [proofUploading, setProofUploading] = useState(false);

  useEffect(() => {
    Promise.all([
      getTask(Number(id)),
      getStoredUser(),
    ]).then(([t, u]) => { setTask(t); setUser(u); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  async function handleValidate(decision: 'approved' | 'rejected') {
    setSaving(true);
    const role = user?.role === 'chef_locality' ? 'chef' : 'agent';
    try {
      await createValidation({
        task: Number(id),
        validator_role: role,
        decision,
        comment,
      });
      setResult(decision === 'approved' ? 'validated' : 'rejected');
    } catch (e: any) {
      alert(e?.response?.data?.error ?? e?.response?.data?.detail ?? 'Erreur lors de la validation');
    } finally { setSaving(false); }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.green600} />
      </View>
    );
  }
  if (!task) return null;

  const kind = task.cover ?? 'school';
  const tone = { school: C.catSchool, water: C.catWater, market: C.catMarket, health: C.catHealth, solar: C.catSolar, road: C.catRoad }[kind as string] ?? C.green600;
  const proofs: any[] = task.proofs ?? [];
  const isChef = user?.role === 'chef_locality';

  /* ---- Result screen ---- */
  if (result) {
    const ok = result === 'validated';
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 20 }}>
          <View style={{
            width: 100, height: 100, borderRadius: 50,
            backgroundColor: ok ? C.green50 : `${C.stReject}18`,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Text style={{ fontSize: 48 }}>{ok ? '🔒' : '✕'}</Text>
          </View>
          <Text style={{ fontSize: 26, fontWeight: '800', letterSpacing: -0.4, color: C.text }}>
            {ok ? 'Tâche validée' : 'Tâche rejetée'}
          </Text>
          <Text style={{ fontSize: 14, color: C.text2, textAlign: 'center', lineHeight: 21 }}>
            {ok
              ? `"${task.title}" est confirmée.\nLa preuve est scellée dans le registre.`
              : `"${task.title}" a été renvoyée au porteur pour correction.`}
          </Text>
          {ok && (
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 10,
              backgroundColor: C.surface2, padding: 14, borderRadius: 14,
              borderWidth: 1, borderColor: C.border, width: '100%',
            }}>
              <Text style={{ fontSize: 18 }}>💰</Text>
              <Text style={{ fontSize: 14, fontWeight: '600', color: C.text, flex: 1 }}>Palier finançable</Text>
              <Text style={{ fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>{fmtEur(task.budget)}</Text>
            </View>
          )}
          {ok && (
            <Text style={{ fontSize: 12, color: C.text3, fontFamily: 'monospace', textAlign: 'center' }}>
              🔒 scellé 0x{Number(task.id).toString(16).padStart(4, '0')}
            </Text>
          )}
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => ({
              backgroundColor: pressed ? C.green700 : C.green600,
              borderRadius: 14, padding: 15, alignItems: 'center', width: '100%',
            })}
          >
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Retour aux tâches</Text>
          </Pressable>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: task.title, headerShown: true, headerBackButtonDisplayMode: 'minimal' }} />
      <View style={{ flex: 1, backgroundColor: C.surface2 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
          {/* Header */}
          <View style={{
            backgroundColor: C.surface, paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18,
            borderBottomWidth: 1, borderBottomColor: C.border,
          }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Text style={{ fontSize: 11.5, color: C.text3, fontFamily: 'monospace' }}>T{task.id}</Text>
              <WPill label="Terminée — à valider" color={C.stDone} />
            </View>
            <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.4, color: C.text, lineHeight: 26 }}>
              {task.title}
            </Text>
            <View style={{ flexDirection: 'row', gap: 14, marginTop: 10 }}>
              <Text style={{ fontSize: 13, color: C.text3 }}>
                💶 <Text style={{ fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>{fmtEur(task.budget)}</Text>
              </Text>
              {task.deadline && <Text style={{ fontSize: 13, color: C.text3 }}>🕐 {task.deadline}</Text>}
            </View>
          </View>

          {/* Proof viewer */}
          <View style={{ padding: 18, gap: 12 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>
              Preuves soumises ({proofs.length})
            </Text>
            {proofs.length > 0 ? (
              <>
                <View style={{
                  height: 220, borderRadius: 18, overflow: 'hidden', position: 'relative',
                  borderWidth: 1, borderColor: C.border,
                  backgroundColor: `${tone}20`,
                }}>
                  <WCover kind={kind} showCap={false} style={{ position: 'absolute', inset: 0 }} />
                  <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 40, opacity: 0.6 }}>📷</Text>
                  </View>
                  <View style={{ position: 'absolute', top: 12, left: 12, backgroundColor: C.surface, borderRadius: 99, paddingHorizontal: 9, paddingVertical: 4 }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '600', fontFamily: 'monospace', color: C.text }}>
                      Photo {activeProof + 1}/{proofs.length}
                    </Text>
                  </View>
                  <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 14 }}>
                    <Text style={{ color: '#fff', fontSize: 13, fontWeight: '600' }}>
                      {proofs[activeProof]?.caption || proofs[activeProof]?.label || `Preuve #${proofs[activeProof]?.id}`}
                    </Text>
                  </View>
                </View>
                {/* Thumbnails */}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {proofs.map((_: any, i: number) => (
                    <Pressable
                      key={i}
                      onPress={() => setActiveProof(i)}
                      style={{
                        flex: 1, height: 52, borderRadius: 11, overflow: 'hidden',
                        borderWidth: 2, borderColor: activeProof === i ? C.green600 : 'transparent',
                        backgroundColor: `${tone}20`,
                      }}
                    >
                      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ fontSize: 18, opacity: 0.7 }}>📷</Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : (
              <View style={{
                backgroundColor: C.surface2, borderRadius: 14, padding: 24,
                alignItems: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: C.border2,
              }}>
                <Text style={{ fontSize: 32, marginBottom: 8 }}>📷</Text>
                <Text style={{ fontSize: 14, color: C.text3, textAlign: 'center' }}>
                  Aucune preuve soumise par le porteur.
                </Text>
              </View>
            )}

            {/* Checklist */}
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 8 }}>Vérification sur place</Text>
            <View style={{
              backgroundColor: C.surface, borderRadius: 18, overflow: 'hidden',
              borderWidth: 1, borderColor: C.border,
            }}>
              {CHECKLIST.map((c, i) => (
                <Pressable
                  key={i}
                  onPress={() => setChecks((prev) => prev.map((v, j) => j === i ? !v : v))}
                  style={({ pressed }) => ({
                    flexDirection: 'row', alignItems: 'center', gap: 12,
                    padding: 15, paddingHorizontal: 16,
                    borderBottomWidth: i < CHECKLIST.length - 1 ? 1 : 0,
                    borderBottomColor: C.border,
                    backgroundColor: pressed ? C.surface2 : C.surface,
                  })}
                >
                  <View style={{
                    width: 24, height: 24, borderRadius: 7,
                    borderWidth: 2,
                    borderColor: checks[i] ? C.green600 : C.border2,
                    backgroundColor: checks[i] ? C.green600 : 'transparent',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    {checks[i] && <Text style={{ color: '#fff', fontSize: 14, fontWeight: '900' }}>✓</Text>}
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '500', color: C.text, flex: 1 }}>{c}</Text>
                </Pressable>
              ))}
            </View>

            {/* Comment field for rejection */}
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2 }}>Commentaire (facultatif)</Text>
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Observations, problèmes constatés…"
                placeholderTextColor={C.text3}
                multiline numberOfLines={3}
                style={{
                  backgroundColor: C.surface2, borderRadius: 13,
                  borderWidth: 1, borderColor: C.border,
                  padding: 13, fontSize: 14, color: C.text, minHeight: 80, textAlignVertical: 'top',
                }}
              />
            </View>

            {/* Add own proof */}
            <Pressable
              onPress={() => setShowProofSheet(true)}
              style={({ pressed }) => ({
                backgroundColor: pressed ? C.surface3 : C.surface2,
                borderRadius: 14, padding: 15, alignItems: 'center',
                flexDirection: 'row', justifyContent: 'center', gap: 8,
                borderWidth: 1, borderColor: C.border,
              })}
            >
              <Text style={{ fontSize: 16 }}>📷</Text>
              <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>
                {isChef ? 'Ajouter ma preuve terrain' : 'Ajouter ma preuve (Agent)'}
              </Text>
            </Pressable>

            {!isChef && (
              <View style={{
                backgroundColor: `${C.stDoing}12`, borderRadius: 12, padding: 12,
                flexDirection: 'row', gap: 8, borderWidth: 1, borderColor: `${C.stDoing}30`,
              }}>
                <Text style={{ fontSize: 16 }}>ℹ️</Text>
                <Text style={{ fontSize: 13, color: C.text2, flex: 1, lineHeight: 18 }}>
                  En tant qu'Agent, votre vérification est une recommandation. La validation officielle est réservée au Chef de localité. RM-07
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Action bar */}
        <View style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          padding: 16, paddingBottom: 32,
          backgroundColor: 'rgba(255,255,255,.94)',
          backdropFilter: 'blur(12px)',
          borderTopWidth: 1, borderTopColor: C.border,
          flexDirection: 'row', gap: 10,
        }}>
          <Pressable
            onPress={() => handleValidate('rejected')}
            disabled={saving}
            style={({ pressed }) => ({
              flex: 1, backgroundColor: pressed ? `${C.stReject}20` : `${C.stReject}14`,
              borderRadius: 14, padding: 15, alignItems: 'center',
              flexDirection: 'row', justifyContent: 'center', gap: 8,
            })}
          >
            <Text style={{ fontSize: 16, fontWeight: '700', color: C.stReject }}>✕ Rejeter</Text>
          </Pressable>
          <Pressable
            onPress={() => handleValidate('approved')}
            disabled={saving}
            style={({ pressed }) => ({
              flex: 2, backgroundColor: pressed ? C.green700 : C.green600,
              borderRadius: 14, padding: 15, alignItems: 'center',
              flexDirection: 'row', justifyContent: 'center', gap: 8,
              boxShadow: `0 4px 14px ${C.green600}44`,
              opacity: saving ? 0.7 : 1,
            })}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                ✓ {isChef ? 'Valider officiellement' : 'Recommander'}
              </Text>
            )}
          </Pressable>
        </View>

        {/* Add proof sheet */}
        <Modal visible={showProofSheet} transparent animationType="slide" onRequestClose={() => setShowProofSheet(false)}>
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }}
            onPress={() => setShowProofSheet(false)}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}
            >
              <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 16 }}>Ajouter une preuve</Text>

              {/* Camera placeholder */}
              <Pressable style={{
                height: 200, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: C.border2,
                alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2, marginBottom: 14,
              }}>
                <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.green600, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
                  <Text style={{ fontSize: 26 }}>📷</Text>
                </View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>Prendre une photo</Text>
                <Text style={{ fontSize: 12, color: C.text3, marginTop: 2 }}>ou choisir depuis la galerie</Text>
              </Pressable>

              <TextInput
                value={proofCaption}
                onChangeText={setProofCaption}
                placeholder="Légende — ce que montre la preuve"
                placeholderTextColor={C.text3}
                style={{
                  backgroundColor: C.surface2, borderRadius: 13,
                  borderWidth: 1, borderColor: C.border, padding: 13,
                  fontSize: 14.5, color: C.text, marginBottom: 10,
                }}
              />

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <Text style={{ fontSize: 14, color: C.green600 }}>📍</Text>
                <Text style={{ fontSize: 12.5, color: C.text2 }}>Position GPS attachée automatiquement</Text>
              </View>

              <Pressable
                onPress={() => setShowProofSheet(false)}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? C.green700 : C.green600,
                  borderRadius: 15, padding: 15, alignItems: 'center',
                })}
              >
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Joindre la preuve</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </>
  );
}
