import { useState } from 'react';
import {
  Modal, Pressable, View, Text, TextInput, ActivityIndicator, Platform, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import type { ImagePickerAsset } from 'expo-image-picker';
import { uploadProof } from '@/lib/api';
import { C } from '@/constants/colors';

// Chargement paresseux du module natif (voir nouvelle.tsx)
const getPicker = () => require('expo-image-picker') as typeof import('expo-image-picker');

type Props = {
  visible: boolean;
  taskId: number | null;
  taskTitle?: string;
  onClose: () => void;
  /** Appelé avec la preuve créée après un upload réussi. */
  onUploaded: (proof: any) => void | Promise<void>;
  title?: string;
  submitLabel?: string;
};

function notify(msg: string) {
  if (Platform.OS === 'web') { window.alert(msg); }
  else Alert.alert('Wunda', msg);
}

export default function ProofUploadSheet({
  visible, taskId, taskTitle, onClose, onUploaded,
  title = 'Documenter la tâche',
  submitLabel = 'Joindre la preuve',
}: Props) {
  const [asset, setAsset] = useState<ImagePickerAsset | null>(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);

  function reset() {
    setAsset(null);
    setCaption('');
    setUploading(false);
  }

  function handleClose() {
    if (uploading) return;
    reset();
    onClose();
  }

  async function pickFromCamera() {
    const ImagePicker = getPicker();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      notify("Autorisez l'accès à l'appareil photo pour prendre une preuve.");
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) setAsset(res.assets[0]);
  }

  async function pickFromLibrary() {
    const ImagePicker = getPicker();
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) setAsset(res.assets[0]);
  }

  async function submit() {
    if (!asset || taskId == null) {
      notify('Sélectionnez une photo ou une vidéo à joindre.');
      return;
    }
    setUploading(true);
    try {
      const isVideo = asset.type === 'video';
      const mediaType = isVideo ? 'video' : 'photo';
      const name = asset.fileName ?? asset.uri.split('/').pop() ?? `preuve.${isVideo ? 'mp4' : 'jpg'}`;
      const mime = asset.mimeType ?? (isVideo ? 'video/mp4' : 'image/jpeg');

      const form = new FormData();
      form.append('task', String(taskId));
      form.append('media_type', mediaType);
      if (caption.trim()) form.append('caption', caption.trim());

      if (Platform.OS === 'web') {
        // Sur web, l'uri est un blob/data — on le convertit en Blob réel.
        const blob = await (await fetch(asset.uri)).blob();
        form.append('file', blob, name);
      } else {
        form.append('file', { uri: asset.uri, name, type: mime } as any);
      }

      const proof = await uploadProof(form);
      await onUploaded(proof);
      reset();
    } catch (e: any) {
      notify(e?.response?.data?.error ?? e?.response?.data?.detail ?? "Échec de l'envoi de la preuve.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable
        style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }}
        onPress={handleClose}
      >
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}
        >
          <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 4 }}>{title}</Text>
          {taskTitle ? (
            <Text style={{ fontSize: 13.5, color: C.text3, marginBottom: 16 }} numberOfLines={1}>{taskTitle}</Text>
          ) : <View style={{ height: 8 }} />}

          {/* Aperçu ou zone de capture */}
          {asset ? (
            <View style={{ marginBottom: 14 }}>
              <View style={{ height: 200, borderRadius: 18, overflow: 'hidden', backgroundColor: C.surface2 }}>
                <Image source={{ uri: asset.uri }} style={{ flex: 1 }} contentFit="cover" />
                {asset.type === 'video' && (
                  <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 40 }}>▶️</Text>
                  </View>
                )}
              </View>
              <Pressable onPress={() => setAsset(null)} style={{ alignSelf: 'center', marginTop: 8 }}>
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.stReject }}>Choisir un autre fichier</Text>
              </Pressable>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
              <Pressable
                onPress={pickFromCamera}
                style={({ pressed }) => ({
                  flex: 1, height: 120, borderRadius: 18,
                  borderWidth: 2, borderStyle: 'dashed', borderColor: C.border2,
                  alignItems: 'center', justifyContent: 'center', gap: 8,
                  backgroundColor: pressed ? C.surface3 : C.surface2,
                })}
              >
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.green600, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 22 }}>📷</Text>
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text }}>Appareil photo</Text>
              </Pressable>
              <Pressable
                onPress={pickFromLibrary}
                style={({ pressed }) => ({
                  flex: 1, height: 120, borderRadius: 18,
                  borderWidth: 2, borderStyle: 'dashed', borderColor: C.border2,
                  alignItems: 'center', justifyContent: 'center', gap: 8,
                  backgroundColor: pressed ? C.surface3 : C.surface2,
                })}
              >
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface3, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 22 }}>🖼️</Text>
                </View>
                <Text style={{ fontSize: 13.5, fontWeight: '600', color: C.text }}>Galerie</Text>
              </Pressable>
            </View>
          )}

          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder="Légende — ce que montre la preuve"
            placeholderTextColor={C.text3}
            editable={!uploading}
            style={{
              backgroundColor: C.surface2, borderRadius: 13,
              borderWidth: 1, borderColor: C.border, padding: 13,
              fontSize: 14.5, color: C.text, marginBottom: 10,
            }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Text style={{ fontSize: 14 }}>🔒</Text>
            <Text style={{ fontSize: 12.5, color: C.text2, flex: 1 }}>
              Une fois validée, la preuve est scellée et ne peut plus être supprimée. RM-01
            </Text>
          </View>

          <Pressable
            onPress={submit}
            disabled={uploading || !asset}
            style={({ pressed }) => ({
              backgroundColor: pressed ? C.green700 : C.green600,
              borderRadius: 14, padding: 15, alignItems: 'center',
              opacity: uploading || !asset ? 0.55 : 1,
            })}
          >
            {uploading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>{submitLabel}</Text>
            )}
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
