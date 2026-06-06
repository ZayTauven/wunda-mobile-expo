import { useEffect, useState } from 'react';
import {
  View, Text, Pressable, ScrollView, Modal,
  TextInput, ActivityIndicator,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { getInitiative, transitionTask } from '@/lib/api';
import WCover from '@/components/WCover';
import WPill from '@/components/WPill';
import { C, TASK_STATUS_META, fmtEur } from '@/constants/colors';

const CHAIN = ['TODO', 'IN_PROGRESS', 'DONE', 'VALIDATED'] as const;
type Status = typeof CHAIN[number];

export default function PorteurManageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [ini, setIni] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [col, setCol] = useState<Status>('TODO');
  const [loading, setLoading] = useState(true);

  // Task detail sheet
  const [sheet, setSheet] = useState<any>(null);
  // Add proof sheet
  const [proofFor, setProofFor] = useState<any>(null);
  const [proofCaption, setProofCaption] = useState('');

  useEffect(() => {
    getInitiative(Number(id))
      .then((data) => {
        setIni(data);
        const flat: any[] = [];
        (data.milestones ?? []).forEach((m: any) =>
          (m.tasks ?? []).forEach((t: any) => flat.push({ ...t, _ms: m.title }))
        );
        setTasks(flat);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  async function advance(task: any) {
    const idx = CHAIN.indexOf(task.status as Status);
    if (idx < 0 || idx >= CHAIN.length - 1) return;
    if (CHAIN[idx + 1] === 'VALIDATED') {
      alert('La validation est réservée à l\'agent terrain. RM-07');
      return;
    }
    if (task.status === 'IN_PROGRESS' && (task.proofs_count ?? task.proofs ?? 0) === 0) {
      setProofFor(task);
      setSheet(null);
      return;
    }
    try {
      const updated = await transitionTask(task.id, CHAIN[idx + 1]);
      setTasks((prev) => prev.map((t) => t.id === updated.id ? { ...updated, _ms: t._ms } : t));
      if (sheet?.id === task.id) setSheet({ ...updated, _ms: task._ms });
      setCol(CHAIN[idx + 1]);
    } catch (e: any) {
      alert(e?.response?.data?.error ?? 'Transition refusée');
    }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.green600} />
      </View>
    );
  }

  const colTasks = tasks.filter((t) => t.status === col);
  const validatedCount = tasks.filter((t) => t.status === 'VALIDATED').length;
  const colMeta = TASK_STATUS_META[col] ?? { label: col, color: C.stTodo };

  const counts = CHAIN.reduce<Record<string, number>>((acc, s) => {
    acc[s] = tasks.filter((t) => t.status === s).length;
    return acc;
  }, {});

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: C.surface2 }}>

        {/* Fixed header */}
        <View style={{
          paddingTop: 56, paddingBottom: 14,
          paddingHorizontal: 18,
          backgroundColor: C.surface,
          borderBottomWidth: 1, borderBottomColor: C.border,
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => ({
                width: 38, height: 38, borderRadius: 19,
                backgroundColor: pressed ? C.surface3 : C.surface2,
                alignItems: 'center', justifyContent: 'center',
                borderWidth: 1, borderColor: C.border,
              })}
            >
              <Text style={{ fontSize: 18, color: C.text }}>‹</Text>
            </Pressable>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontSize: 16.5, fontWeight: '700', letterSpacing: -0.3, color: C.text }} numberOfLines={1}>
                {ini?.title ?? ''}
              </Text>
              <Text style={{ fontSize: 12.5, color: C.text3, marginTop: 1 }}>
                {validatedCount}/{tasks.length} validées · {fmtEur(ini?.total_collected ?? 0)} reçus
              </Text>
            </View>
          </View>

          {/* Column selector */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }}
            contentContainerStyle={{ paddingHorizontal: 18, gap: 7 }}>
            {CHAIN.map((s) => {
              const meta = TASK_STATUS_META[s] ?? { label: s, color: C.stTodo };
              const active = col === s;
              return (
                <Pressable
                  key={s}
                  onPress={() => setCol(s)}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 7,
                    paddingHorizontal: 13, paddingVertical: 8,
                    borderRadius: 11, flexShrink: 0,
                    backgroundColor: active ? meta.color : C.surface,
                    borderWidth: 1, borderColor: active ? 'transparent' : C.border,
                  }}
                >
                  {s === 'VALIDATED' && (
                    <Text style={{ fontSize: 10, color: active ? '#fff' : C.text2 }}>🔒</Text>
                  )}
                  <Text style={{ fontSize: 13, fontWeight: '600', color: active ? '#fff' : C.text2 }}>
                    {meta.label}
                  </Text>
                  <View style={{
                    minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5,
                    alignItems: 'center', justifyContent: 'center',
                    backgroundColor: active ? 'rgba(255,255,255,.25)' : C.surface2,
                  }}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: active ? '#fff' : C.text3 }}>
                      {counts[s]}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Column body */}
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 48, gap: 12 }}>
          {/* Column banners */}
          {col === 'VALIDATED' && (
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 8,
              backgroundColor: `${C.stValid}14`, borderRadius: 12,
              padding: 12, borderWidth: 1, borderColor: `${C.stValid}30`,
            }}>
              <Text style={{ fontSize: 14 }}>🔒</Text>
              <Text style={{ fontSize: 12.5, color: C.text2, flex: 1, lineHeight: 17 }}>
                Validées par l'agent terrain — scellées, non modifiables.
              </Text>
            </View>
          )}
          {col === 'DONE' && (
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 8,
              backgroundColor: `${C.stDone}14`, borderRadius: 12,
              padding: 12, borderWidth: 1, borderColor: `${C.stDone}30`,
            }}>
              <Text style={{ fontSize: 14 }}>⏳</Text>
              <Text style={{ fontSize: 12.5, color: C.text2, flex: 1, lineHeight: 17 }}>
                En attente de validation par l'agent terrain.
              </Text>
            </View>
          )}

          {colTasks.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: 40 }}>
              <Text style={{ fontSize: 28, opacity: 0.4, marginBottom: 8 }}>📋</Text>
              <Text style={{ fontSize: 13.5, color: C.text3 }}>Aucune tâche ici</Text>
            </View>
          ) : (
            colTasks.map((t) => {
              const canAdvance = t.status === 'TODO' || t.status === 'IN_PROGRESS';
              const nextIdx = CHAIN.indexOf(t.status as Status) + 1;
              const nextLabel = CHAIN[nextIdx] ? TASK_STATUS_META[CHAIN[nextIdx]]?.label : null;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setSheet(t)}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? C.surface2 : C.surface,
                    borderRadius: 16, padding: 14,
                    borderWidth: 1, borderColor: C.border,
                    borderLeftWidth: 3, borderLeftColor: colMeta.color,
                    gap: 8, opacity: pressed ? 0.9 : 1,
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 11, color: C.text3, fontFamily: 'monospace' }}>{t.id ? `T${t.id}` : ''}</Text>
                    <View style={{
                      backgroundColor: C.surface2, borderRadius: 99,
                      paddingHorizontal: 7, paddingVertical: 2,
                    }}>
                      <Text style={{ fontSize: 10.5, color: C.text3 }}>{t._ms}</Text>
                    </View>
                    {t.status === 'VALIDATED' && (
                      <Text style={{ marginLeft: 'auto', fontSize: 16 }}>✅</Text>
                    )}
                  </View>
                  <Text style={{ fontSize: 14.5, fontWeight: '600', color: C.text, lineHeight: 19 }}>
                    {t.title}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>
                      {fmtEur(t.budget)}
                    </Text>
                    {(t.proofs_count ?? t.proofs ?? 0) > 0 && (
                      <Text style={{ fontSize: 12, color: C.text3 }}>
                        📷 {t.proofs_count ?? t.proofs}
                      </Text>
                    )}
                    {t.deadline && (
                      <Text style={{ fontSize: 12, color: C.text3 }}>🕐 {t.deadline}</Text>
                    )}
                  </View>
                  {canAdvance && (
                    <Pressable
                      onPress={(e) => { e.stopPropagation(); advance(t); }}
                      style={({ pressed }) => ({
                        backgroundColor: pressed ? C.green700 : C.green600,
                        borderRadius: 11, padding: 11, alignItems: 'center',
                        marginTop: 4,
                      })}
                    >
                      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>
                        {t.status === 'TODO' ? '▶ Démarrer la tâche' : '✓ Marquer comme terminé'}
                      </Text>
                    </Pressable>
                  )}
                </Pressable>
              );
            })
          )}
        </ScrollView>

        {/* Task detail sheet */}
        <Modal visible={!!sheet} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }}
            onPress={() => setSheet(null)}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}
            >
              <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />
              {sheet && (
                <>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <Text style={{ fontSize: 12, color: C.text3, fontFamily: 'monospace' }}>{sheet.id ? `T${sheet.id}` : ''}</Text>
                    <WPill label={TASK_STATUS_META[sheet.status]?.label ?? sheet.status} color={TASK_STATUS_META[sheet.status]?.color ?? C.stTodo} />
                  </View>
                  <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: C.text, marginBottom: 4 }}>
                    {sheet.title}
                  </Text>
                  <Text style={{ fontSize: 13, color: C.text3, marginBottom: 16 }}>{sheet._ms}</Text>

                  <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
                    {[
                      [fmtEur(sheet.budget), 'budget'],
                      [String(sheet.proofs_count ?? sheet.proofs ?? 0), 'preuves'],
                      [sheet.deadline ?? '—', 'échéance'],
                    ].map(([v, l], i) => (
                      <View key={i} style={{
                        flex: 1, backgroundColor: C.surface2, borderRadius: 12,
                        padding: 10, alignItems: 'center', gap: 3,
                      }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>{v}</Text>
                        <Text style={{ fontSize: 11, color: C.text3 }}>{l}</Text>
                      </View>
                    ))}
                  </View>

                  <Pressable
                    onPress={() => { setProofFor(sheet); setSheet(null); setProofCaption(''); }}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? C.surface3 : C.surface2,
                      borderRadius: 13, padding: 13, alignItems: 'center',
                      flexDirection: 'row', justifyContent: 'center', gap: 8,
                      borderWidth: 1, borderColor: C.border, marginBottom: 10,
                    })}
                  >
                    <Text style={{ fontSize: 16 }}>📷</Text>
                    <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>Ajouter une preuve</Text>
                  </Pressable>

                  {(sheet.status === 'TODO' || sheet.status === 'IN_PROGRESS') && (
                    <Pressable
                      onPress={() => { advance(sheet); setSheet(null); }}
                      style={({ pressed }) => ({
                        backgroundColor: pressed ? C.green700 : C.green600,
                        borderRadius: 14, padding: 14, alignItems: 'center',
                      })}
                    >
                      <Text style={{ color: '#fff', fontSize: 15, fontWeight: '700' }}>
                        {sheet.status === 'TODO' ? '▶ Démarrer la tâche' : '✓ Marquer comme terminé'}
                      </Text>
                    </Pressable>
                  )}

                  {sheet.status === 'DONE' && (
                    <View style={{
                      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                      gap: 8, padding: 13, backgroundColor: `${C.stDone}14`,
                      borderRadius: 13, borderWidth: 1, borderColor: `${C.stDone}30`,
                    }}>
                      <Text style={{ fontSize: 14 }}>⏳</Text>
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.stDone }}>
                        En attente de validation terrain
                      </Text>
                    </View>
                  )}

                  {sheet.status === 'VALIDATED' && (
                    <View style={{
                      flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                      gap: 8, padding: 13, backgroundColor: C.green50,
                      borderRadius: 13,
                    }}>
                      <Text style={{ fontSize: 14 }}>🔒</Text>
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.green700 }}>
                        Validée & scellée — palier libérable
                      </Text>
                    </View>
                  )}
                </>
              )}
            </Pressable>
          </Pressable>
        </Modal>

        {/* Add proof sheet */}
        <Modal visible={!!proofFor} transparent animationType="slide" onRequestClose={() => setProofFor(null)}>
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }}
            onPress={() => setProofFor(null)}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}
            >
              <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 4 }}>
                Documenter la tâche
              </Text>
              {proofFor && (
                <Text style={{ fontSize: 13.5, color: C.text3, marginBottom: 16 }}>{proofFor.title}</Text>
              )}

              <Pressable style={{
                height: 200, borderRadius: 18,
                borderWidth: 2, borderStyle: 'dashed', borderColor: C.border2,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: C.surface2, marginBottom: 14,
              }}>
                <View style={{
                  width: 56, height: 56, borderRadius: 28,
                  backgroundColor: C.green600, alignItems: 'center', justifyContent: 'center', marginBottom: 12,
                }}>
                  <Text style={{ fontSize: 24 }}>📷</Text>
                </View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>Photo, vidéo ou facture</Text>
                <Text style={{ fontSize: 12, color: C.text3, marginTop: 2 }}>appareil photo ou galerie</Text>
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
                <Text style={{ fontSize: 12.5, color: C.text2 }}>
                  Position GPS · {ini?.locality_name ?? ''} · horodatée
                </Text>
              </View>

              <Pressable
                onPress={() => setProofFor(null)}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? C.green700 : C.green600,
                  borderRadius: 14, padding: 15, alignItems: 'center',
                })}
              >
                <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                  Joindre & marquer terminé
                </Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    </>
  );
}
