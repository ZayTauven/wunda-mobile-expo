import { useState } from 'react';
import { Modal, View, Text, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { fileContest } from '@/lib/api';
import { C } from '@/constants/colors';

/**
 * Signalement d'incohérence (contestation) sur une tâche en attente de
 * validation. La contestation est loggée à vie et arbitrée publiquement
 * par le Chef de la localité.
 */
export default function ContestSheet({
  taskId, taskTitle, visible, onClose, onFiled,
}: {
  taskId: number | null;
  taskTitle: string;
  visible: boolean;
  onClose: () => void;
  onFiled?: () => void;
}) {
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setReason('');
    setDone(false);
    setError(null);
  }

  async function handleSubmit() {
    if (!taskId || reason.trim().length < 10) {
      setError('Décrivez le problème constaté (10 caractères minimum).');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await fileContest(taskId, reason.trim());
      setDone(true);
      onFiled?.();
    } catch (e: any) {
      setError(e?.response?.data?.error ?? 'Signalement refusé.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => { reset(); onClose(); }}>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }}
        onPress={() => { reset(); onClose(); }}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}
        >
          <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />

          {!done ? (
            <>
              <Text style={{ fontSize: 20, fontWeight: '800', letterSpacing: -0.3, color: C.text, marginBottom: 4 }}>
                Signaler une incohérence
              </Text>
              <Text style={{ fontSize: 13, color: C.text3, marginBottom: 16 }} numberOfLines={2}>
                {taskTitle}
              </Text>

              <View style={{
                flexDirection: 'row', gap: 10, marginBottom: 16,
                backgroundColor: `${C.stDispute}12`, borderRadius: 13, padding: 12,
                borderWidth: 1, borderColor: `${C.stDispute}30`,
              }}>
                <Text style={{ fontSize: 16 }}>🛡️</Text>
                <Text style={{ fontSize: 12.5, color: C.text2, flex: 1, lineHeight: 18 }}>
                  Votre signalement suspend la validation de la tâche. Il est
                  <Text style={{ fontWeight: '700' }}> enregistré à vie</Text> et arbitré publiquement
                  par le Chef de la localité.
                </Text>
              </View>

              <TextInput
                value={reason}
                onChangeText={setReason}
                placeholder="Qu'avez-vous constaté ? Ex : la photo ne montre pas les trois salles annoncées…"
                placeholderTextColor={C.text3}
                multiline
                style={{
                  minHeight: 110, backgroundColor: C.surface2, borderRadius: 15,
                  padding: 14, fontSize: 14.5, color: C.text, textAlignVertical: 'top',
                  borderWidth: 1, borderColor: C.border,
                }}
              />
              {error && (
                <Text style={{ color: C.stReject, fontSize: 13, fontWeight: '600', marginTop: 10 }}>{error}</Text>
              )}

              <Pressable
                onPress={handleSubmit}
                disabled={saving}
                style={({ pressed }) => ({
                  backgroundColor: pressed ? '#a21c4f' : C.stDispute,
                  borderRadius: 15, padding: 16, alignItems: 'center', marginTop: 16,
                  opacity: saving ? 0.7 : 1,
                })}
              >
                {saving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '700' }}>
                    Déposer le signalement
                  </Text>
                )}
              </Pressable>
            </>
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 16, gap: 12 }}>
              <View style={{
                width: 76, height: 76, borderRadius: 38,
                backgroundColor: `${C.stDispute}14`, alignItems: 'center', justifyContent: 'center',
              }}>
                <Text style={{ fontSize: 34 }}>🛡️</Text>
              </View>
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text }}>Signalement déposé</Text>
              <Text style={{ fontSize: 13.5, color: C.text2, textAlign: 'center', lineHeight: 20 }}>
                La tâche passe en « Contestée ». Le Chef de la localité arbitrera
                et vous serez notifié de la décision.
              </Text>
              <Pressable
                onPress={() => { reset(); onClose(); }}
                style={{
                  backgroundColor: C.brand600, borderRadius: 14, padding: 15,
                  alignItems: 'center', width: '100%', marginTop: 4,
                }}
              >
                <Text style={{ color: '#fff', fontSize: 15.5, fontWeight: '700' }}>Compris</Text>
              </Pressable>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
