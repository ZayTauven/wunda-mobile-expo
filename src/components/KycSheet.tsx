import { useEffect, useState } from 'react';
import {
  Modal, Pressable, View, Text, ScrollView, ActivityIndicator, Platform, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { uploadKycDocument, mediaUrl } from '@/lib/api';
import { C } from '@/constants/colors';

const getPicker = () => require('expo-image-picker') as typeof import('expo-image-picker');

const SLOTS: { type: string; label: string; hint: string; required: boolean }[] = [
  { type: 'id_front', label: "Pièce d'identité — recto", hint: 'CNI ou passeport, face avant', required: true },
  { type: 'id_back',  label: "Pièce d'identité — verso", hint: 'Face arrière (si applicable)', required: false },
  { type: 'selfie',   label: 'Selfie avec la pièce',     hint: 'Votre visage + la pièce en main', required: true },
];

const STATUS_META: Record<string, { icon: string; label: string; color: string; sub: string }> = {
  none:     { icon: '🪪', label: 'Identité non vérifiée', color: C.stTodo,   sub: 'Ajoutez vos documents pour lancer la vérification.' },
  pending:  { icon: '⏳', label: 'Vérification en cours',  color: C.stDoing,  sub: 'Vos documents sont en attente de validation par un administrateur.' },
  verified: { icon: '✅', label: 'Identité vérifiée',      color: C.brand600, sub: 'Votre identité a été confirmée. Merci !' },
  rejected: { icon: '⚠️', label: 'Documents rejetés',      color: C.stReject, sub: 'Veuillez soumettre à nouveau des documents conformes.' },
};

function notify(msg: string) {
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert('Wunda', msg);
}

type Props = {
  visible: boolean;
  user: any;
  onClose: () => void;
  onUpdated: (partial: { kyc_status: string; identity_documents: any[] }) => void;
};

export default function KycSheet({ visible, user, onClose, onUpdated }: Props) {
  const [docs, setDocs] = useState<any[]>([]);
  const [status, setStatus] = useState<string>('none');
  const [uploading, setUploading] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setDocs(user?.identity_documents ?? []);
      setStatus(user?.kyc_status ?? 'none');
    }
  }, [visible, user]);

  const docOf = (type: string) => docs.find((d) => d.doc_type === type);

  function recompute(next: any[]): string {
    if (status === 'verified') return 'verified';
    const types = new Set(next.map((d) => d.doc_type));
    return types.has('id_front') && types.has('selfie') ? 'pending' : 'none';
  }

  async function pickAndUpload(type: string, fromCamera: boolean) {
    if (status === 'verified') return;
    const ImagePicker = getPicker();
    let res;
    if (fromCamera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) { notify("Autorisez l'accès à l'appareil photo."); return; }
      res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 });
    } else {
      res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    }
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];

    setUploading(type);
    try {
      const fd = new FormData();
      fd.append('doc_type', type);
      const name = asset.fileName ?? asset.uri.split('/').pop() ?? `${type}.jpg`;
      const mime = asset.mimeType ?? 'image/jpeg';
      if (Platform.OS === 'web') {
        const blob = await (await fetch(asset.uri)).blob();
        fd.append('file', blob, name);
      } else {
        fd.append('file', { uri: asset.uri, name, type: mime } as any);
      }
      const doc = await uploadKycDocument(fd);
      const next = [...docs.filter((d) => d.doc_type !== type), doc];
      const nextStatus = recompute(next);
      setDocs(next);
      setStatus(nextStatus);
      onUpdated({ kyc_status: nextStatus, identity_documents: next });
    } catch (e: any) {
      notify(e?.response?.data?.detail ?? "Échec de l'envoi du document.");
    } finally { setUploading(null); }
  }

  const meta = STATUS_META[status] ?? STATUS_META.none;
  const locked = status === 'verified';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: C.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '88%' }}>
          <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginTop: 12 }} />
          <ScrollView contentContainerStyle={{ padding: 18, paddingBottom: 36 }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 4 }}>Vérification d'identité</Text>
            <Text style={{ fontSize: 13, color: C.text3, marginBottom: 16 }}>
              Vos documents sont confidentiels et réservés à la vérification KYC.
            </Text>

            {/* Statut */}
            <View style={{
              flexDirection: 'row', gap: 11, alignItems: 'center',
              backgroundColor: `${meta.color}12`, borderRadius: 14, padding: 13,
              borderWidth: 1, borderColor: `${meta.color}30`, marginBottom: 18,
            }}>
              <Text style={{ fontSize: 22 }}>{meta.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14.5, fontWeight: '700', color: C.text }}>{meta.label}</Text>
                <Text style={{ fontSize: 12.5, color: C.text2, marginTop: 1, lineHeight: 17 }}>
                  {status === 'rejected' && user?.kyc_rejection_reason ? user.kyc_rejection_reason : meta.sub}
                </Text>
              </View>
            </View>

            {/* Slots */}
            <View style={{ gap: 14 }}>
              {SLOTS.map((slot) => {
                const doc = docOf(slot.type);
                const uri = mediaUrl(doc?.file);
                const isUp = uploading === slot.type;
                return (
                  <View key={slot.type} style={{ borderWidth: 1, borderColor: C.border, borderRadius: 16, overflow: 'hidden' }}>
                    <View style={{ padding: 13, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: C.text, flex: 1 }}>
                        {slot.label}{slot.required ? ' *' : ''}
                      </Text>
                      {doc && <Text style={{ fontSize: 16, color: C.brand600 }}>✓</Text>}
                    </View>
                    {uri ? (
                      <Image source={{ uri }} style={{ width: '100%', height: 150, backgroundColor: C.surface2 }} contentFit="cover" />
                    ) : (
                      <View style={{ height: 90, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface2 }}>
                        <Text style={{ fontSize: 12.5, color: C.text3 }}>{slot.hint}</Text>
                      </View>
                    )}
                    {!locked && (
                      <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border }}>
                        <Pressable disabled={isUp} onPress={() => pickAndUpload(slot.type, true)} style={({ pressed }) => ({ flex: 1, padding: 12, alignItems: 'center', backgroundColor: pressed ? C.surface3 : C.surface })}>
                          {isUp ? <ActivityIndicator color={C.brand600} /> : <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text }}>📷 Photo</Text>}
                        </Pressable>
                        <Pressable disabled={isUp} onPress={() => pickAndUpload(slot.type, false)} style={({ pressed }) => ({ flex: 1, padding: 12, alignItems: 'center', backgroundColor: pressed ? C.surface3 : C.surface, borderLeftWidth: 1, borderLeftColor: C.border })}>
                          <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text }}>🖼️ Galerie</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, backgroundColor: C.surface2, borderRadius: 12, padding: 12 }}>
              <Text style={{ fontSize: 14 }}>🔒</Text>
              <Text style={{ fontSize: 12, color: C.text2, flex: 1, lineHeight: 17 }}>
                Données sensibles : accès strictement réservé à la vérification. Aucune diffusion publique.
              </Text>
            </View>

            <Pressable onPress={onClose} style={({ pressed }) => ({ backgroundColor: pressed ? C.surface3 : C.surface2, borderRadius: 14, padding: 14, alignItems: 'center', marginTop: 16, borderWidth: 1, borderColor: C.border })}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.text }}>Fermer</Text>
            </Pressable>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
