import { useEffect, useState } from 'react';
import {
  ScrollView, View, Text, Pressable, Modal,
  TextInput, ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { getInitiative, createContribution, getActivityLogs, getReputations, mediaUrl } from '@/lib/api';
import WProgress from '@/components/WProgress';
import WPill from '@/components/WPill';
import WCover from '@/components/WCover';
import BeforeAfter from '@/components/BeforeAfter';
import ChatSheet from '@/components/ChatSheet';
import ContestSheet from '@/components/ContestSheet';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import { C, INI_STATUS_META, fmtKMF } from '@/constants/colors';

const AMOUNTS = [5000, 10000, 25000, 50000, 100000];
const METHODS = [
  { value: 'orange_money', label: 'Orange Money',   emoji: '📱' },
  { value: 'mvola',        label: 'MVola (Comores)', emoji: '📲' },
  { value: 'hamoniya',     label: 'Hamoniya',        emoji: '🏝️' },
  { value: 'paypal',       label: 'PayPal',          emoji: '💻' },
  { value: 'manual',       label: 'Virement',        emoji: '🏦' },
];

export default function IniDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [ini, setIni] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [seg, setSeg] = useState<'apercu' | 'preuves' | 'journal'>('apercu');
  const [loading, setLoading] = useState(true);
  const [repScore, setRepScore] = useState<number | null>(null);

  // Contribute sheet
  const [showSheet, setShowSheet] = useState(false);
  const [amount, setAmount] = useState(10000);
  const [customAmt, setCustomAmt] = useState('');
  const [method, setMethod] = useState('orange_money');
  const [isAnon, setIsAnon] = useState(false);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  // Salon + signalement
  const [showChat, setShowChat] = useState(false);
  const [contestTask, setContestTask] = useState<{ id: number; title: string } | null>(null);

  function reload() {
    return getInitiative(Number(id)).then(setIni).catch(() => {});
  }

  useEffect(() => {
    Promise.all([
      getInitiative(Number(id)),
      getActivityLogs({ entity_type: 'initiative', entity_id: id }).catch(() => []),
    ]).then(([data, ls]) => {
      setIni(data);
      setLogs(Array.isArray(ls) ? ls : ls.results ?? []);
      if (data?.owner) {
        getReputations({ user: data.owner })
          .then((rep) => {
            const list = Array.isArray(rep) ? rep : rep.results ?? [];
            if (list[0]?.score != null) setRepScore(Math.round(Number(list[0].score)));
          })
          .catch(() => {});
      }
    }).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  async function handleContribute() {
    const finalAmount = customAmt ? Number(customAmt) : amount;
    if (!finalAmount || finalAmount <= 0) return;
    setSaving(true);
    try {
      await createContribution({
        initiative: Number(id),
        amount: finalAmount,
        payment_method: method,
        is_anonymous: isAnon,
      });
      setDone(true);
      // Rafraîchit la collecte (montant + nombre de contributeurs)
      getInitiative(Number(id)).then(setIni).catch(() => {});
    } catch (e: any) {
      alert(e?.response?.data?.error ?? e?.response?.data?.detail ?? 'Erreur lors de la contribution');
    } finally { setSaving(false); }
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}>
        <ActivityIndicator color={C.brand600} />
      </View>
    );
  }
  if (!ini) return null;

  const goal   = Number(ini.goal_amount ?? 0);
  const raised = Number(ini.total_collected ?? 0);
  const pct    = goal > 0 ? Math.round((raised / goal) * 100) : 0;
  const status = INI_STATUS_META[ini.status] ?? { label: ini.status, color: C.stTodo };
  const kind   = ini.cover ?? 'school';
  const canContribute = ['OPEN', 'FUNDED', 'IN_PROGRESS'].includes(ini.status);
  const ownerInit = ini.owner_name?.split(' ').map((w: string) => w[0]).join('').slice(0, 2) ?? 'P';

  const proofs: any[] = ini.milestones?.flatMap((m: any) =>
    m.tasks?.flatMap((t: any) =>
      (t.proofs ?? []).map((p: any) => ({ ...p, _taskId: t.id, _taskTitle: t.title, _taskStatus: t.status }))
    ) ?? []
  ) ?? [];

  return (
    <>
      <Stack.Screen options={{ title: ini.title ?? '', headerShown: false }} />
      <View style={{ flex: 1, backgroundColor: C.surface2 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: canContribute ? 110 : 32 }}>
          {/* Cover hero */}
          <View style={{ height: 230, position: 'relative' }}>
            <WCover kind={kind} image={ini.image} style={{ position: 'absolute', inset: 0 }} />
            <Pressable
              onPress={() => router.back()}
              style={{
                position: 'absolute', top: 56, left: 16, width: 42, height: 42,
                borderRadius: 21, backgroundColor: 'rgba(255,255,255,.9)',
                alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(0,0,0,.15)',
              }}
            >
              <Text style={{ fontSize: 20, color: C.text }}>‹</Text>
            </Pressable>
            <View style={{ position: 'absolute', bottom: 42, left: 18 }}>
              <WPill label={status.label} color={status.color} />
            </View>
          </View>

          {/* Card below */}
          <View style={{
            backgroundColor: C.surface, borderRadius: 26, marginTop: -28,
            padding: 20, paddingTop: 20,
          }}>
            <Text style={{ fontSize: 23, fontWeight: '800', letterSpacing: -0.5, lineHeight: 28, color: C.text }}>
              {ini.title}
            </Text>
            <Text style={{ fontSize: 13.5, color: C.text3, marginTop: 8 }}>
              📍 {ini.locality_name ?? ''}
            </Text>

            {/* Porteur + réputation (RM-12) */}
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 11,
              marginTop: 16, padding: 12, backgroundColor: C.surface2,
              borderRadius: 16, borderWidth: 1, borderColor: C.border,
            }}>
              <WAvatar initials={ownerInit} color={C.stDoing} size={40} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 11, color: C.text3, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                  Porteur · vérifié
                </Text>
                <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{ini.owner_name}</Text>
              </View>
              {repScore != null && (
                <View style={{ alignItems: 'center', gap: 1 }}>
                  <View style={{
                    width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center',
                    backgroundColor: C.surface,
                    borderWidth: 2.5,
                    borderColor: repScore >= 70 ? C.stValid : repScore >= 45 ? C.gold : C.stReject,
                  }}>
                    <Text style={{ fontSize: 13.5, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] }}>
                      {repScore}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 9.5, color: C.text3, fontWeight: '600' }}>réputation</Text>
                </View>
              )}
              <Pressable
                onPress={() => setShowChat(true)}
                style={({ pressed }) => ({
                  flexDirection: 'row', alignItems: 'center', gap: 6,
                  backgroundColor: pressed ? C.brand700 : C.brand600,
                  borderRadius: 12, paddingHorizontal: 13, paddingVertical: 10,
                })}
              >
                <Text style={{ fontSize: 14 }}>💬</Text>
                <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>Salon</Text>
              </Pressable>
            </View>

            {/* Funding */}
            <View style={{ marginTop: 18, gap: 10 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Text style={{ fontSize: 24, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] }}>
                  {fmtKMF(raised)}
                </Text>
                <Text style={{ fontSize: 14, color: C.text3, fontWeight: '600' }}>
                  sur {fmtKMF(goal)}
                </Text>
              </View>
              <WProgress value={pct} height={10} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {[
                  [String(pct) + '%', 'financé'],
                  [String(ini.contributor_count ?? 0), 'contributeurs'],
                  [ini.deadline ?? '—', 'échéance'],
                ].map(([v, l], i) => (
                  <View key={i} style={{
                    flex: 1, backgroundColor: C.surface2, borderRadius: 12,
                    padding: 10, alignItems: 'center', gap: 2,
                  }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: C.text, fontVariant: ['tabular-nums'] }}>{v}</Text>
                    <Text style={{ fontSize: 11, color: C.text3 }}>{l}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Segmented */}
            <View style={{
              flexDirection: 'row', backgroundColor: C.surface2, borderRadius: 12,
              padding: 3, gap: 2, marginTop: 20,
            }}>
              {(['apercu', 'preuves', 'journal'] as const).map((s) => (
                <Pressable
                  key={s}
                  onPress={() => setSeg(s)}
                  style={{
                    flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center',
                    backgroundColor: seg === s ? C.surface : 'transparent',
                    boxShadow: seg === s ? '0 1px 3px rgba(15,30,22,.08)' : 'none',
                  }}
                >
                  <Text style={{ fontSize: 13.5, fontWeight: '600', color: seg === s ? C.text : C.text2 }}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Aperçu */}
            {seg === 'apercu' && (
              <View style={{ marginTop: 16, gap: 12 }}>
                <Text style={{ fontSize: 14.5, color: C.text2, lineHeight: 22 }}>{ini.description}</Text>
                <BeforeAfter image={ini.image} imageAfter={ini.image_after} />
                <Text style={{ fontSize: 15, fontWeight: '700', color: C.text, marginTop: 4 }}>
                  Paliers ({ini.milestones?.length ?? 0})
                </Text>
                {ini.milestones?.map((m: any, i: number) => {
                  const allValid = m.tasks?.every((t: any) => t.status === 'VALIDATED');
                  return (
                    <View key={m.id} style={{ flexDirection: 'row', gap: 12, paddingVertical: 4 }}>
                      <View style={{
                        width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: allValid ? C.brand600 : C.surface3,
                      }}>
                        <Text style={{ color: allValid ? '#fff' : C.text3, fontSize: 12, fontWeight: '700' }}>
                          {allValid ? '✓' : String(i + 1)}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 14, fontWeight: '600', color: C.text }}>{m.title}</Text>
                        <Text style={{ fontSize: 12.5, color: C.text3, marginTop: 2 }}>
                          {m.tasks?.length ?? 0} tâches · {fmtKMF(m.budget)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}

            {/* Preuves */}
            {seg === 'preuves' && (
              <View style={{ marginTop: 16, gap: 10 }}>
                {proofs.length === 0 ? (
                  <Text style={{ color: C.text3, textAlign: 'center', padding: 20 }}>
                    Aucune preuve disponible.
                  </Text>
                ) : (
                  proofs.map((p: any, i: number) => {
                    const uri = mediaUrl(p.file);
                    return (
                    <View key={i} style={{
                      backgroundColor: C.surface2, borderRadius: 14, padding: 13,
                      flexDirection: 'row', gap: 10, alignItems: 'center',
                    }}>
                      {uri && p.media_type !== 'document' && p.media_type !== 'video' ? (
                        <Image source={{ uri }} style={{ width: 44, height: 44, borderRadius: 10 }} contentFit="cover" />
                      ) : (
                        <Text style={{ fontSize: 20 }}>{p.media_type === 'video' ? '🎥' : p.media_type === 'document' ? '📄' : '📷'}</Text>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text }}>{p.caption || `Preuve #${p.id}`}</Text>
                        <Text style={{ fontSize: 12, color: C.text3, marginTop: 2 }}>{p.uploaded_by_name} · {p.uploaded_at?.slice(0, 10)}</Text>
                      </View>
                      {p.status === 'VALIDATED' && (
                        <Text style={{ fontSize: 16 }}>🔒</Text>
                      )}
                      {(p._taskStatus === 'DONE' || p._taskStatus === 'CONTESTED') && (
                        <Pressable
                          onPress={() => setContestTask({ id: p._taskId, title: p._taskTitle })}
                          style={{
                            paddingHorizontal: 10, paddingVertical: 7, borderRadius: 10,
                            backgroundColor: `${C.stDispute}14`,
                            borderWidth: 1, borderColor: `${C.stDispute}35`,
                          }}
                        >
                          <Text style={{ fontSize: 11.5, fontWeight: '700', color: C.stDispute }}>Signaler</Text>
                        </Pressable>
                      )}
                    </View>
                  ); })
                )}
              </View>
            )}

            {/* Journal */}
            {seg === 'journal' && (
              <View style={{ marginTop: 16, gap: 0 }}>
                {logs.length === 0 ? (
                  <Text style={{ color: C.text3, textAlign: 'center', padding: 20 }}>Journal vide.</Text>
                ) : (
                  logs.map((e: any, i: number) => (
                    <View key={i} style={{
                      flexDirection: 'row', gap: 12, paddingVertical: 12,
                      borderBottomWidth: i < logs.length - 1 ? 1 : 0, borderBottomColor: C.border,
                    }}>
                      <View style={{
                        width: 32, height: 32, borderRadius: 9,
                        backgroundColor: `${C.brand600}20`, alignItems: 'center', justifyContent: 'center',
                      }}>
                        <Text style={{ fontSize: 14 }}>⚡</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text }}>
                          {e.actor_name ?? 'Système'} — {e.action.replace(/_/g, ' ').toLowerCase()}
                        </Text>
                        <Text style={{ fontSize: 11.5, color: C.text3, marginTop: 2, fontFamily: 'monospace' }}>
                          {new Date(e.created_at).toLocaleString('fr-FR')} · 0x{String(e.id).padStart(4, '0')}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            )}
          </View>
        </ScrollView>

        {/* CTA */}
        {canContribute && (
          <View style={{
            position: 'absolute', left: 0, right: 0, bottom: 0,
            padding: 16, paddingBottom: 32,
            backgroundColor: 'rgba(255,255,255,.92)',
            backdropFilter: 'blur(12px)',
            borderTopWidth: 1, borderTopColor: C.border,
          } as any}>
            <Pressable
              onPress={() => { setDone(false); setShowSheet(true); }}
              style={({ pressed }) => ({
                backgroundColor: pressed ? C.brand700 : C.brand600,
                borderRadius: 15, padding: 16, alignItems: 'center',
                boxShadow: `0 4px 14px ${C.brand600}44`,
              })}
            >
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                🪙 Contribuer à cette initiative
              </Text>
            </Pressable>
          </View>
        )}

        {/* Contribution bottom sheet */}
        <Modal
          visible={showSheet}
          transparent
          animationType="slide"
          onRequestClose={() => setShowSheet(false)}
        >
          <Pressable
            style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }}
            onPress={() => setShowSheet(false)}
          >
            <Pressable
              onPress={(e) => e.stopPropagation()}
              style={{
                backgroundColor: C.surface, borderRadius: 26,
                padding: 18, paddingBottom: 36,
              }}
            >
              {/* Grab */}
              <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />

              {!done ? (
                <>
                  <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: C.text, marginBottom: 6 }}>
                    Contribuer
                  </Text>
                  <Text style={{ fontSize: 13, color: C.text3, marginBottom: 20 }}>
                    {ini.title}
                  </Text>

                  {/* Scope LOCAL_DIASPORA — RM-04 */}
                  {ini.scope === 'LOCAL_DIASPORA' && (
                    <View style={{
                      flexDirection: 'row', gap: 10, marginBottom: 18,
                      backgroundColor: `${C.stDone}12`, borderRadius: 13, padding: 12,
                      borderWidth: 1, borderColor: `${C.stDone}30`,
                    }}>
                      <Text style={{ fontSize: 16 }}>🏝️</Text>
                      <Text style={{ fontSize: 12.5, color: C.text2, flex: 1, lineHeight: 18 }}>
                        Initiative réservée à la diaspora de{' '}
                        <Text style={{ fontWeight: '700', color: C.text }}>{ini.locality_name}</Text>.
                        Seuls ses membres peuvent contribuer. RM-04
                      </Text>
                    </View>
                  )}

                  {/* Amount grid */}
                  <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2, marginBottom: 10 }}>Montant (KMF)</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
                    {AMOUNTS.map((a) => (
                      <Pressable
                        key={a}
                        onPress={() => { setAmount(a); setCustomAmt(''); }}
                        style={{
                          flex: 1, minWidth: '28%', paddingVertical: 18, borderRadius: 15,
                          alignItems: 'center',
                          borderWidth: 1.5,
                          borderColor: amount === a && !customAmt ? C.brand600 : C.border,
                          backgroundColor: amount === a && !customAmt ? C.brand50 : C.surface,
                        }}
                      >
                        <Text style={{
                          fontSize: 17, fontWeight: '700', color: amount === a && !customAmt ? C.brand700 : C.text,
                          fontVariant: ['tabular-nums'],
                        }}>
                          {new Intl.NumberFormat('fr-FR').format(a)}
                        </Text>
                      </Pressable>
                    ))}
                    <TextInput
                      value={customAmt}
                      onChangeText={(v) => setCustomAmt(v)}
                      placeholder="Autre"
                      keyboardType="numeric"
                      style={{
                        flex: 1, minWidth: '28%', paddingVertical: 18, borderRadius: 15, textAlign: 'center',
                        borderWidth: 1.5, borderColor: customAmt ? C.brand600 : C.border,
                        backgroundColor: customAmt ? C.brand50 : C.surface,
                        fontSize: 16, fontWeight: '700', color: C.text,
                      }}
                    />
                  </View>

                  {/* Payment method */}
                  <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text2, marginBottom: 10 }}>Moyen de paiement</Text>
                  <View style={{ gap: 8, marginBottom: 16 }}>
                    {METHODS.map((m) => (
                      <Pressable
                        key={m.value}
                        onPress={() => setMethod(m.value)}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: 12,
                          padding: 14, borderRadius: 15, borderWidth: 1.5,
                          borderColor: method === m.value ? C.brand600 : C.border,
                          backgroundColor: method === m.value ? C.brand50 : C.surface,
                        }}
                      >
                        <Text style={{ fontSize: 20 }}>{m.emoji}</Text>
                        <Text style={{ fontSize: 15, fontWeight: '600', color: C.text }}>{m.label}</Text>
                        {method === m.value && <Text style={{ marginLeft: 'auto', color: C.brand600, fontSize: 16 }}>✓</Text>}
                      </Pressable>
                    ))}
                  </View>

                  {/* Anonymous toggle */}
                  <Pressable
                    onPress={() => setIsAnon(!isAnon)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 20 }}
                  >
                    <View style={{
                      width: 40, height: 23, borderRadius: 12,
                      backgroundColor: isAnon ? C.brand600 : C.surface3,
                      borderWidth: 1, borderColor: isAnon ? C.brand600 : C.border2,
                      justifyContent: 'center', paddingHorizontal: 2,
                    }}>
                      <View style={{
                        width: 17, height: 17, borderRadius: 9, backgroundColor: '#fff',
                        transform: [{ translateX: isAnon ? 17 : 0 }],
                        boxShadow: '0 1px 2px rgba(0,0,0,.2)',
                      }} />
                    </View>
                    <Text style={{ fontSize: 13.5, color: C.text2, flex: 1 }}>
                      Contribution anonyme (RM-08)
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleContribute}
                    disabled={saving}
                    style={({ pressed }) => ({
                      backgroundColor: pressed ? C.brand700 : C.brand600,
                      borderRadius: 15, padding: 16, alignItems: 'center',
                      opacity: saving ? 0.7 : 1,
                    })}
                  >
                    {saving ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>
                        Valider la contribution · {fmtKMF(customAmt || amount)}
                      </Text>
                    )}
                  </Pressable>
                </>
              ) : (
                /* Success */
                <View style={{ alignItems: 'center', paddingVertical: 16, gap: 14 }}>
                  <View style={{
                    width: 80, height: 80, borderRadius: 40,
                    backgroundColor: C.brand50, alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Text style={{ fontSize: 36 }}>✅</Text>
                  </View>
                  <Text style={{ fontSize: 22, fontWeight: '800', letterSpacing: -0.3, color: C.text }}>
                    Merci pour votre contribution !
                  </Text>
                  <Text style={{ fontSize: 14, color: C.text2, textAlign: 'center', lineHeight: 20 }}>
                    Un reçu sera émis dès confirmation du paiement.{'\n'}
                    Chaque franc est traçable jusqu'à la réalisation terrain.
                  </Text>
                  <Pressable
                    onPress={() => setShowSheet(false)}
                    style={{
                      backgroundColor: C.brand600, borderRadius: 14, padding: 15,
                      alignItems: 'center', width: '100%', marginTop: 6,
                    }}
                  >
                    <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Terminé</Text>
                  </Pressable>
                </View>
              )}
            </Pressable>
          </Pressable>
        </Modal>

        {/* Salon de discussion de l'initiative */}
        <ChatSheet
          initiativeId={Number(id)}
          title={ini.title}
          visible={showChat}
          onClose={() => setShowChat(false)}
        />

        {/* Signalement d'incohérence (contestation) */}
        <ContestSheet
          taskId={contestTask?.id ?? null}
          taskTitle={contestTask?.title ?? ''}
          visible={contestTask != null}
          onClose={() => setContestTask(null)}
          onFiled={reload}
        />
      </View>
    </>
  );
}
