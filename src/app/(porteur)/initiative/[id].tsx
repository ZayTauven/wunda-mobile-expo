import { useEffect, useState } from 'react';
import {
  View, Text, Pressable, ScrollView, Modal, TextInput,
  ActivityIndicator,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import {
  getInitiative, transitionTask, createMilestone, createTask, submitForReview,
  startExecution,
} from '@/lib/api';
import WCover from '@/components/WCover';
import WPill from '@/components/WPill';
import ProofUploadSheet from '@/components/ProofUploadSheet';
import InitiativePhotosEditor from '@/components/InitiativePhotosEditor';
import ChatSheet from '@/components/ChatSheet';
import { C, TASK_STATUS_META, INI_STATUS_META, fmtKMF } from '@/constants/colors';

const CHAIN = ['TODO', 'IN_PROGRESS', 'DONE', 'VALIDATED'] as const;
type Status = typeof CHAIN[number];

// Bandeau de cycle de vie de l'initiative selon le statut
const LIFECYCLE: Record<string, { icon: string; title: string; sub: string }> = {
  DRAFT:        { icon: '✏️', title: 'Brouillon', sub: 'Ajoutez vos paliers et tâches, puis soumettez au contrôle.' },
  UNDER_REVIEW: { icon: '⏳', title: 'En cours de contrôle', sub: 'Un contrôleur examine vos estimations avant publication.' },
  APPROVED:     { icon: '✓',  title: 'Approuvée', sub: 'Validée par le contrôle — en attente de publication.' },
  REJECTED:     { icon: '↩️', title: 'À corriger', sub: 'Le contrôle a renvoyé l\'initiative. Ajustez puis re-soumettez.' },
  OPEN:         { icon: '📣', title: 'Ouverte aux contributions', sub: 'La collecte est en cours.' },
  FUNDED:       { icon: '💰', title: 'Financée', sub: 'Objectif atteint — les travaux peuvent démarrer.' },
  IN_PROGRESS:  { icon: '🛠️', title: 'Travaux en cours', sub: 'Documentez chaque tâche pour libérer les paliers.' },
  COMPLETED:    { icon: '🏆', title: 'Réalisée', sub: 'Toutes les tâches sont validées et scellées.' },
  CANCELLED:    { icon: '🚫', title: 'Annulée', sub: 'Cette initiative a été annulée.' },
};

export default function PorteurManageScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [ini, setIni] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [col, setCol] = useState<Status>('TODO');
  const [loading, setLoading] = useState(true);

  // Task detail sheet
  const [sheet, setSheet] = useState<any>(null);
  // Add proof sheet — { task, thenComplete } : thenComplete passe la tâche à DONE après upload
  const [proofFor, setProofFor] = useState<{ task: any; thenComplete: boolean } | null>(null);

  // Authoring (DRAFT) : ajout de palier / tâche + soumission
  const [msForm, setMsForm] = useState<{ title: string; budget: string } | null>(null);
  const [taskForm, setTaskForm] = useState<{ milestone: any; title: string; budget: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showChat, setShowChat] = useState(false);

  async function handleStartExecution() {
    setBusy(true);
    try {
      const updated = await startExecution(Number(id));
      hydrate(updated);
    } catch (e: any) {
      alert(e?.response?.data?.error ?? 'Démarrage refusé');
    } finally { setBusy(false); }
  }

  function hydrate(data: any) {
    setIni(data);
    const flat: any[] = [];
    (data.milestones ?? []).forEach((m: any) =>
      (m.tasks ?? []).forEach((t: any) => flat.push({ ...t, _ms: m.title }))
    );
    setTasks(flat);
  }

  async function reload() {
    const data = await getInitiative(Number(id));
    hydrate(data);
    return data;
  }

  useEffect(() => {
    reload().catch(console.error).finally(() => setLoading(false));
  }, [id]);

  async function handleAddMilestone() {
    if (!msForm?.title.trim()) { alert('Donnez un titre au palier.'); return; }
    setBusy(true);
    try {
      await createMilestone({
        initiative: Number(id),
        title: msForm.title.trim(),
        budget: Number(msForm.budget) || 0,
        order: (ini?.milestones?.length ?? 0) + 1,
      });
      await reload();
      setMsForm(null);
    } catch (e: any) {
      alert(e?.response?.data?.detail ?? 'Erreur lors de la création du palier');
    } finally { setBusy(false); }
  }

  async function handleAddTask() {
    if (!taskForm?.title.trim()) { alert('Donnez un titre à la tâche.'); return; }
    setBusy(true);
    try {
      await createTask({
        milestone: taskForm.milestone.id,
        title: taskForm.title.trim(),
        budget: Number(taskForm.budget) || 0,
      });
      await reload();
      setTaskForm(null);
    } catch (e: any) {
      alert(e?.response?.data?.detail ?? 'Erreur lors de la création de la tâche');
    } finally { setBusy(false); }
  }

  async function handleSubmitForReview() {
    setBusy(true);
    try {
      const updated = await submitForReview(Number(id));
      hydrate(updated);
    } catch (e: any) {
      alert(e?.response?.data?.error ?? e?.response?.data?.detail ?? 'Soumission refusée');
    } finally { setBusy(false); }
  }

  async function transitionTo(task: any, next: Status) {
    const updated = await transitionTask(task.id, next);
    setTasks((prev) => prev.map((t) => t.id === updated.id ? { ...updated, _ms: t._ms } : t));
    if (sheet?.id === task.id) setSheet({ ...updated, _ms: task._ms });
    setCol(next);
    return updated;
  }

  async function advance(task: any) {
    const idx = CHAIN.indexOf(task.status as Status);
    if (idx < 0 || idx >= CHAIN.length - 1) return;
    if (CHAIN[idx + 1] === 'VALIDATED') {
      alert('La validation est réservée à l\'agent terrain. RM-07');
      return;
    }
    if (task.status === 'IN_PROGRESS' && (task.proofs_count ?? task.proofs ?? 0) === 0) {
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
    setTasks((prev) => prev.map((t) =>
      t.id === ctx.task.id ? { ...t, proofs_count: (t.proofs_count ?? t.proofs ?? 0) + 1 } : t
    ));
    if (ctx.thenComplete && ctx.task.status === 'IN_PROGRESS') {
      try { await transitionTo(ctx.task, 'DONE'); }
      catch (e: any) { alert(e?.response?.data?.error ?? 'Transition refusée'); }
    }
    setProofFor(null);
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.brand600} />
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

  const status: string = ini?.status ?? 'DRAFT';
  const isDraft = status === 'DRAFT' || status === 'REJECTED';
  const milestones: any[] = ini?.milestones ?? [];
  const life = LIFECYCLE[status] ?? LIFECYCLE.DRAFT;
  const lifeColor = INI_STATUS_META[status]?.color ?? C.stTodo;
  const canSubmit = milestones.length > 0 && tasks.length > 0;
  // Progression de financement (collecté / objectif)
  const goal = Number(ini?.goal_amount ?? 0);
  const raised = Number(ini?.total_collected ?? 0);
  const fundPct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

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
                {validatedCount}/{tasks.length} validées · {fmtKMF(ini?.total_collected ?? 0)} reçus
              </Text>
            </View>
            <Pressable
              onPress={() => setShowChat(true)}
              style={({ pressed }) => ({
                width: 38, height: 38, borderRadius: 19,
                backgroundColor: pressed ? C.brand700 : C.brand600,
                alignItems: 'center', justifyContent: 'center',
              })}
            >
              <Text style={{ fontSize: 15 }}>💬</Text>
            </Pressable>
          </View>

          {/* Bandeau cycle de vie */}
          <View style={{
            flexDirection: 'row', alignItems: 'center', gap: 11,
            backgroundColor: `${lifeColor}12`, borderRadius: 13, padding: 12,
            borderWidth: 1, borderColor: `${lifeColor}30`,
            marginBottom: isDraft ? 0 : 12,
          }}>
            <Text style={{ fontSize: 20 }}>{life.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: C.text }}>{life.title}</Text>
              <Text style={{ fontSize: 12, color: C.text2, marginTop: 1, lineHeight: 16 }}>{life.sub}</Text>
            </View>
            {(status === 'OPEN' || status === 'FUNDED') && (
              <Pressable
                onPress={handleStartExecution}
                disabled={busy}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? C.brand700 : C.brand600,
                  borderRadius: 11, paddingHorizontal: 12, paddingVertical: 9,
                  opacity: busy ? 0.7 : 1,
                })}
              >
                <Text style={{ color: '#fff', fontSize: 12.5, fontWeight: '700' }}>🛠️ Démarrer</Text>
              </Pressable>
            )}
          </View>

          {/* Feedback du contrôleur — RM-14 (rectifications demandées) */}
          {isDraft && ini?.last_review?.status === 'REJECTED' && !!ini?.last_review?.feedback && (
            <View style={{
              flexDirection: 'row', gap: 10, marginTop: 12,
              backgroundColor: `${C.stReject}0f`, borderRadius: 13, padding: 12,
              borderWidth: 1, borderColor: `${C.stReject}30`,
            }}>
              <Text style={{ fontSize: 16 }}>📋</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: C.text }}>
                  Rectifications demandées par le contrôleur
                </Text>
                <Text style={{ fontSize: 12.5, color: C.text2, marginTop: 3, lineHeight: 18 }}>
                  « {ini.last_review.feedback} »
                </Text>
                {Object.values(ini.last_review.revised_tasks ?? {}).map((rt: any, i: number) => (
                  <Text key={i} style={{ fontSize: 12, color: C.text2, marginTop: 3 }}>
                    • {rt.title} : {fmtKMF(rt.budget_old)} → <Text style={{ fontWeight: '700', color: C.gold700 }}>{fmtKMF(rt.budget_new)}</Text>
                    {rt.note ? ` (${rt.note})` : ''}
                  </Text>
                ))}
              </View>
            </View>
          )}

          {/* Column selector (états actifs uniquement) */}
          {!isDraft && (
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
          )}
        </View>

        {/* ===== Authoring (DRAFT / REJECTED) : paliers + tâches + soumission ===== */}
        {isDraft ? (
          <>
            <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 120, gap: 14 }}>
              <InitiativePhotosEditor
                initiative={ini}
                onUpdated={(p) => setIni((prev: any) => ({ ...prev, ...p }))}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }}>
                  Paliers & tâches ({milestones.length})
                </Text>
                <Pressable
                  onPress={() => setMsForm({ title: '', budget: '' })}
                  style={({ pressed }) => ({
                    backgroundColor: pressed ? C.brand700 : C.brand600,
                    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
                  })}
                >
                  <Text style={{ color: '#fff', fontSize: 13.5, fontWeight: '700' }}>＋ Palier</Text>
                </Pressable>
              </View>

              {milestones.length === 0 ? (
                <View style={{
                  borderWidth: 1, borderStyle: 'dashed', borderColor: C.border2,
                  borderRadius: 16, padding: 28, alignItems: 'center', gap: 6,
                }}>
                  <Text style={{ fontSize: 30, opacity: 0.5 }}>🧱</Text>
                  <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>Aucun palier</Text>
                  <Text style={{ fontSize: 12.5, color: C.text3, textAlign: 'center', lineHeight: 18 }}>
                    Découpez votre projet en paliers (ex : « Gros œuvre »), puis ajoutez les tâches concrètes de chacun.
                  </Text>
                </View>
              ) : (
                milestones.map((m: any, mi: number) => (
                  <View key={m.id} style={{
                    backgroundColor: C.surface, borderRadius: 16,
                    borderWidth: 1, borderColor: C.border, overflow: 'hidden',
                  }}>
                    <View style={{ padding: 14, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <View style={{
                        width: 26, height: 26, borderRadius: 13, backgroundColor: C.surface3,
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Text style={{ fontSize: 12, fontWeight: '700', color: C.text3 }}>{mi + 1}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14.5, fontWeight: '700', color: C.text }}>{m.title}</Text>
                        <Text style={{ fontSize: 12, color: C.text3, marginTop: 1 }}>
                          {m.tasks?.length ?? 0} tâche(s) · {fmtKMF(m.budget)}
                        </Text>
                      </View>
                    </View>
                    {(m.tasks ?? []).map((t: any) => (
                      <View key={t.id} style={{
                        flexDirection: 'row', alignItems: 'center', gap: 10,
                        paddingHorizontal: 14, paddingVertical: 10,
                        borderTopWidth: 1, borderTopColor: C.border,
                      }}>
                        <Text style={{ fontSize: 13, color: C.text3 }}>○</Text>
                        <Text style={{ fontSize: 13.5, color: C.text, flex: 1 }}>{t.title}</Text>
                        <Text style={{ fontSize: 12.5, fontWeight: '600', color: C.text2, fontVariant: ['tabular-nums'] }}>
                          {fmtKMF(t.budget)}
                        </Text>
                      </View>
                    ))}
                    <Pressable
                      onPress={() => setTaskForm({ milestone: m, title: '', budget: '' })}
                      style={({ pressed }) => ({
                        padding: 12, alignItems: 'center',
                        borderTopWidth: 1, borderTopColor: C.border,
                        backgroundColor: pressed ? C.surface3 : C.surface2,
                      })}
                    >
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.brand700 }}>＋ Ajouter une tâche</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </ScrollView>

            {/* Barre de soumission */}
            <View style={{
              position: 'absolute', left: 0, right: 0, bottom: 0,
              padding: 16, paddingBottom: 30,
              backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border,
            }}>
              <Pressable
                onPress={handleSubmitForReview}
                disabled={busy || !canSubmit}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? C.brand700 : C.brand600,
                  borderRadius: 14, padding: 16, alignItems: 'center',
                  opacity: busy || !canSubmit ? 0.5 : 1,
                })}
              >
                {busy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                    {status === 'REJECTED' ? 'Re-soumettre au contrôle' : 'Soumettre au contrôle'}
                  </Text>
                )}
              </Pressable>
              {!canSubmit && (
                <Text style={{ fontSize: 12, color: C.text3, textAlign: 'center', marginTop: 8 }}>
                  Ajoutez au moins un palier et une tâche pour soumettre.
                </Text>
              )}
            </View>
          </>
        ) : (
        /* Column body */
        <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 48, gap: 12 }}>
          {/* Financement (collecte) */}
          {['OPEN', 'FUNDED', 'IN_PROGRESS', 'COMPLETED'].includes(status) && (
            <View style={{ backgroundColor: C.surface, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: C.border, gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] }}>{fmtKMF(raised)}</Text>
                <Text style={{ fontSize: 13, color: C.text3, fontWeight: '600' }}>objectif {fmtKMF(goal)}</Text>
              </View>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: C.surface3, overflow: 'hidden' }}>
                <View style={{ width: `${fundPct}%`, height: '100%', borderRadius: 4, backgroundColor: lifeColor }} />
              </View>
              <Text style={{ fontSize: 12, color: C.text3 }}>
                {fundPct}% financé · {ini?.contributor_count ?? 0} contributeur(s) · {validatedCount}/{tasks.length} tâches validées
              </Text>
            </View>
          )}

          {/* Photos Avant / Après */}
          <InitiativePhotosEditor
            initiative={ini}
            onUpdated={(p) => setIni((prev: any) => ({ ...prev, ...p }))}
          />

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
                      {fmtKMF(t.budget)}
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
                        backgroundColor: pressed ? C.brand700 : C.brand600,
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
        )}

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
                      [fmtKMF(sheet.budget), 'budget'],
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
                      onPress={() => { advance(sheet); setSheet(null); }}
                      style={({ pressed }) => ({
                        backgroundColor: pressed ? C.brand700 : C.brand600,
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
                      gap: 8, padding: 13, backgroundColor: C.brand50,
                      borderRadius: 13,
                    }}>
                      <Text style={{ fontSize: 14 }}>🔒</Text>
                      <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.brand700 }}>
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

        {/* Add milestone modal */}
        <Modal visible={!!msForm} transparent animationType="slide" onRequestClose={() => setMsForm(null)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }} onPress={() => setMsForm(null)}>
            <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}>
              <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 16 }}>Nouveau palier</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2, marginBottom: 6 }}>Titre du palier *</Text>
              <TextInput
                value={msForm?.title ?? ''}
                onChangeText={(v) => setMsForm((f) => f && { ...f, title: v })}
                placeholder="Ex : Gros œuvre"
                placeholderTextColor={C.text3}
                autoFocus
                style={{ backgroundColor: C.surface2, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 13, fontSize: 15, color: C.text, marginBottom: 12 }}
              />
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2, marginBottom: 6 }}>Budget estimé (KMF)</Text>
              <TextInput
                value={msForm?.budget ?? ''}
                onChangeText={(v) => setMsForm((f) => f && { ...f, budget: v })}
                placeholder="Ex : 12000"
                placeholderTextColor={C.text3}
                keyboardType="numeric"
                style={{ backgroundColor: C.surface2, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 13, fontSize: 15, color: C.text, marginBottom: 16 }}
              />
              <Pressable onPress={handleAddMilestone} disabled={busy} style={({ pressed }) => ({ backgroundColor: pressed ? C.brand700 : C.brand600, borderRadius: 14, padding: 15, alignItems: 'center', opacity: busy ? 0.6 : 1 })}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Ajouter le palier</Text>}
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Add task modal */}
        <Modal visible={!!taskForm} transparent animationType="slide" onRequestClose={() => setTaskForm(null)}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }} onPress={() => setTaskForm(null)}>
            <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}>
              <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 4 }}>Nouvelle tâche</Text>
              {taskForm && <Text style={{ fontSize: 13, color: C.text3, marginBottom: 16 }}>Palier : {taskForm.milestone.title}</Text>}
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2, marginBottom: 6 }}>Intitulé de la tâche *</Text>
              <TextInput
                value={taskForm?.title ?? ''}
                onChangeText={(v) => setTaskForm((f) => f && { ...f, title: v })}
                placeholder="Ex : Couler la dalle"
                placeholderTextColor={C.text3}
                autoFocus
                style={{ backgroundColor: C.surface2, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 13, fontSize: 15, color: C.text, marginBottom: 12 }}
              />
              <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2, marginBottom: 6 }}>Budget (KMF)</Text>
              <TextInput
                value={taskForm?.budget ?? ''}
                onChangeText={(v) => setTaskForm((f) => f && { ...f, budget: v })}
                placeholder="Ex : 3000"
                placeholderTextColor={C.text3}
                keyboardType="numeric"
                style={{ backgroundColor: C.surface2, borderRadius: 13, borderWidth: 1, borderColor: C.border, padding: 13, fontSize: 15, color: C.text, marginBottom: 16 }}
              />
              <Pressable onPress={handleAddTask} disabled={busy} style={({ pressed }) => ({ backgroundColor: pressed ? C.brand700 : C.brand600, borderRadius: 14, padding: 15, alignItems: 'center', opacity: busy ? 0.6 : 1 })}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Ajouter la tâche</Text>}
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Salon de discussion — créé à la volée pour le porteur */}
        <ChatSheet
          initiativeId={Number(id)}
          title={ini?.title ?? ''}
          visible={showChat}
          onClose={() => setShowChat(false)}
        />
      </View>
    </>
  );
}
