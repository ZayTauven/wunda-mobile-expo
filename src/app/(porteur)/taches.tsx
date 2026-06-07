import { useEffect, useState } from 'react';
import { ScrollView, View, Text, Pressable, Modal } from 'react-native';
import { Stack } from 'expo-router';
import { getTasks, transitionTask } from '@/lib/api';
import WPill from '@/components/WPill';
import ProofUploadSheet from '@/components/ProofUploadSheet';
import { C, TASK_STATUS_META, fmtEur } from '@/constants/colors';

const CHAIN = ['TODO', 'IN_PROGRESS', 'DONE', 'VALIDATED'] as const;
type Status = typeof CHAIN[number];

export default function TachesScreen() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sheet, setSheet] = useState<any>(null);
  // proofFor : { task, thenComplete } — thenComplete passe la tâche à DONE après l'upload
  const [proofFor, setProofFor] = useState<{ task: any; thenComplete: boolean } | null>(null);

  useEffect(() => {
    getTasks()
      .then((d) => setTasks(Array.isArray(d) ? d : d.results ?? []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  async function transitionTo(task: any, next: Status) {
    const updated = await transitionTask(task.id, next);
    setTasks((prev) => prev.map((t) => t.id === updated.id ? { ...updated, _ms: t._ms } : t));
    if (sheet?.id === task.id) setSheet(null);
    return updated;
  }

  async function advance(task: any) {
    const idx = CHAIN.indexOf(task.status as Status);
    if (idx < 0 || idx >= CHAIN.length - 1) return;
    if (CHAIN[idx + 1] === 'VALIDATED') {
      alert('La validation est réservée à l\'agent terrain. RM-07');
      return;
    }
    // Pour clôturer une tâche (IN_PROGRESS → DONE) sans preuve : exiger une preuve d'abord.
    if (task.status === 'IN_PROGRESS' && (task.proofs_count ?? 0) === 0) {
      setProofFor({ task, thenComplete: true });
      setSheet(null);
      return;
    }
    try {
      await transitionTo(task, CHAIN[idx + 1]);
    } catch (e: any) {
      alert(e?.response?.data?.error ?? 'Transition refusée');
    }
  }

  async function handleProofUploaded() {
    const ctx = proofFor;
    if (!ctx) return;
    // Incrémente le compteur de preuves localement
    setTasks((prev) => prev.map((t) =>
      t.id === ctx.task.id ? { ...t, proofs_count: (t.proofs_count ?? 0) + 1 } : t
    ));
    // Si on documentait pour clôturer : passer la tâche à DONE
    if (ctx.thenComplete && ctx.task.status === 'IN_PROGRESS') {
      try { await transitionTo(ctx.task, 'DONE'); }
      catch (e: any) { alert(e?.response?.data?.error ?? 'Transition refusée'); }
    }
    setProofFor(null);
  }

  const actionable = tasks.filter((t) => t.status === 'TODO' || t.status === 'IN_PROGRESS');
  const awaiting   = tasks.filter((t) => t.status === 'DONE');

  return (
    <>
      <Stack.Screen options={{ title: 'Tâches', headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        <View style={{ padding: 18, paddingTop: 56, gap: 4 }}>
          <Text style={{ fontSize: 14, color: C.text3 }}>
            {actionable.length} à faire · {awaiting.length} en validation
          </Text>
          <Text style={{ fontSize: 27, fontWeight: '800', letterSpacing: -0.5, color: C.text }}>Mes tâches</Text>
        </View>

        {loading ? (
          <Text style={{ color: C.text3, textAlign: 'center', padding: 32 }}>Chargement…</Text>
        ) : (
          <View style={{ paddingHorizontal: 18, gap: 16 }}>
            {/* À faire */}
            <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>À faire</Text>
            {actionable.length === 0 ? (
              <View style={{
                borderWidth: 1, borderStyle: 'dashed', borderColor: C.border2,
                borderRadius: 14, padding: 20, alignItems: 'center',
              }}>
                <Text style={{ fontSize: 13, color: C.text3 }}>Aucune tâche en cours</Text>
              </View>
            ) : (
              actionable.map((t) => (
                <Pressable
                  key={t.id}
                  onPress={() => setSheet(t)}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? C.surface2 : C.surface,
                    borderRadius: 16, padding: 14,
                    borderWidth: 1, borderColor: C.border,
                    borderLeftWidth: 3,
                    borderLeftColor: TASK_STATUS_META[t.status]?.color ?? C.stTodo,
                    gap: 8, opacity: pressed ? 0.9 : 1,
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontSize: 11, color: C.text3, fontFamily: 'monospace' }}>T{t.id}</Text>
                    <WPill
                      label={TASK_STATUS_META[t.status]?.label ?? t.status}
                      color={TASK_STATUS_META[t.status]?.color ?? C.stTodo}
                    />
                    <Text style={{ marginLeft: 'auto', fontSize: 13, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>
                      {fmtEur(t.budget)}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 14.5, fontWeight: '600', color: C.text, lineHeight: 19 }}>
                    {t.title}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    {t._ms && <Text style={{ fontSize: 12, color: C.text3 }}>{t._ms}</Text>}
                    {(t.proofs_count ?? 0) > 0 && (
                      <Text style={{ fontSize: 12, color: C.text3 }}>📷 {t.proofs_count}</Text>
                    )}
                    {t.deadline && <Text style={{ fontSize: 12, color: C.text3 }}>🕐 {t.deadline}</Text>}
                  </View>
                  <Pressable
                    onPress={(e) => { e.stopPropagation(); advance(t); }}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? C.green700 : C.green600,
                      borderRadius: 11, padding: 11, alignItems: 'center',
                    })}
                  >
                    <Text style={{ color: '#fff', fontSize: 14, fontWeight: '700' }}>
                      {t.status === 'TODO' ? '▶ Démarrer la tâche' : '✓ Marquer comme terminé'}
                    </Text>
                  </Pressable>
                </Pressable>
              ))
            )}

            {/* En attente de validation */}
            {awaiting.length > 0 && (
              <>
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 4 }}>
                  En attente de validation terrain
                </Text>
                {awaiting.map((t) => (
                  <Pressable
                    key={t.id}
                    onPress={() => setSheet(t)}
                    style={({ pressed }) => ({
                      flexDirection: 'row', gap: 13, alignItems: 'center',
                      backgroundColor: pressed ? C.surface2 : C.surface,
                      borderRadius: 18, padding: 12,
                      borderWidth: 1, borderColor: C.border,
                      opacity: pressed ? 0.9 : 1,
                    })}
                  >
                    <View style={{
                      width: 40, height: 40, borderRadius: 11,
                      backgroundColor: `${C.stDone}20`, alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Text style={{ fontSize: 18 }}>⏳</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }} numberOfLines={1}>
                        {t.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: C.text3, marginTop: 3 }}>
                        {t.proofs_count ?? 0} preuves · attend l'agent terrain
                      </Text>
                    </View>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>
                      {fmtEur(t.budget)}
                    </Text>
                  </Pressable>
                ))}
              </>
            )}
          </View>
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
                  <Text style={{ fontSize: 12, color: C.text3, fontFamily: 'monospace' }}>T{sheet.id}</Text>
                  <WPill
                    label={TASK_STATUS_META[sheet.status]?.label ?? sheet.status}
                    color={TASK_STATUS_META[sheet.status]?.color ?? C.stTodo}
                  />
                </View>
                <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: C.text, marginBottom: 4 }}>
                  {sheet.title}
                </Text>
                {sheet._ms && (
                  <Text style={{ fontSize: 13.5, color: C.text3, marginBottom: 16 }}>{sheet._ms}</Text>
                )}

                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 18 }}>
                  {[
                    [fmtEur(sheet.budget), 'budget'],
                    [String(sheet.proofs_count ?? 0), 'preuves'],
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

                {sheet.status !== 'VALIDATED' && (
                  <Pressable
                    onPress={() => { setProofFor({ task: sheet, thenComplete: false }); setSheet(null); }}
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
                )}

                {(sheet.status === 'TODO' || sheet.status === 'IN_PROGRESS') && (
                  <Pressable
                    onPress={() => { advance(sheet); }}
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
                    gap: 8, padding: 13, backgroundColor: C.green50, borderRadius: 13,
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

      {/* Add proof sheet — capture réelle + upload */}
      <ProofUploadSheet
        visible={!!proofFor}
        taskId={proofFor?.task?.id ?? null}
        taskTitle={proofFor?.task?.title}
        onClose={() => setProofFor(null)}
        onUploaded={handleProofUploaded}
        submitLabel={proofFor?.thenComplete ? 'Joindre & marquer terminé' : 'Joindre la preuve'}
      />
    </>
  );
}
