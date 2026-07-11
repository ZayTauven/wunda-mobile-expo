import { useEffect, useState } from 'react';
import {
  Modal, Pressable, View, Text, TextInput, ActivityIndicator, Platform, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import type { ImagePickerAsset } from 'expo-image-picker';
import WAvatar, { initials } from '@/components/WAvatar';
import { updateProfile } from '@/lib/api';
import { C } from '@/constants/colors';

const getPicker = () => require('expo-image-picker') as typeof import('expo-image-picker');

type Props = {
  visible: boolean;
  user: any;
  onClose: () => void;
  onSaved: (updated: any) => void;
};

function notify(msg: string) {
  if (Platform.OS === 'web') window.alert(msg);
  else Alert.alert('Wunda', msg);
}

export default function ProfileEditSheet({ visible, user, onClose, onSaved }: Props) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState<ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setFirstName(user?.first_name ?? '');
      setLastName(user?.last_name ?? '');
      setPhone(user?.phone ?? '');
      setAvatar(null);
    }
  }, [visible, user]);

  async function pickAvatar() {
    const ImagePicker = getPicker();
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (!res.canceled && res.assets[0]) setAvatar(res.assets[0]);
  }

  async function save() {
    if (!firstName.trim() || !lastName.trim()) { notify('Le nom et le prénom sont requis.'); return; }
    setSaving(true);
    try {
      let payload: any;
      if (avatar) {
        const fd = new FormData();
        fd.append('first_name', firstName.trim());
        fd.append('last_name', lastName.trim());
        fd.append('phone', phone.trim());
        const name = avatar.fileName ?? avatar.uri.split('/').pop() ?? 'avatar.jpg';
        const mime = avatar.mimeType ?? 'image/jpeg';
        if (Platform.OS === 'web') {
          const blob = await (await fetch(avatar.uri)).blob();
          fd.append('avatar', blob, name);
        } else {
          fd.append('avatar', { uri: avatar.uri, name, type: mime } as any);
        }
        payload = fd;
      } else {
        payload = { first_name: firstName.trim(), last_name: lastName.trim(), phone: phone.trim() };
      }
      const updated = await updateProfile(payload);
      onSaved(updated);
      onClose();
    } catch (e: any) {
      notify(e?.response?.data?.detail ?? 'Échec de la mise à jour du profil.');
    } finally { setSaving(false); }
  }

  const input = {
    backgroundColor: C.surface2, borderWidth: 1, borderColor: C.border,
    borderRadius: 13, padding: 13, fontSize: 15, color: C.text,
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: 'rgba(8,14,11,.4)', justifyContent: 'flex-end' }} onPress={onClose}>
        <Pressable onPress={(e) => e.stopPropagation()} style={{ backgroundColor: C.surface, borderRadius: 26, padding: 18, paddingBottom: 36 }}>
          <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: C.border2, alignSelf: 'center', marginBottom: 16 }} />
          <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 16 }}>Modifier le profil</Text>

          {/* Avatar */}
          <View style={{ alignItems: 'center', marginBottom: 18 }}>
            {avatar ? (
              <Image source={{ uri: avatar.uri }} style={{ width: 84, height: 84, borderRadius: 42 }} contentFit="cover" />
            ) : (
              <WAvatar initials={initials(firstName, lastName)} uri={user?.avatar} size={84} />
            )}
            <Pressable onPress={pickAvatar} style={{ marginTop: 8 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: C.brand700 }}>Changer la photo</Text>
            </Pressable>
          </View>

          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: C.text2 }}>Prénom</Text>
                <TextInput value={firstName} onChangeText={setFirstName} placeholder="Prénom" placeholderTextColor={C.text3} style={input} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: C.text2 }}>Nom</Text>
                <TextInput value={lastName} onChangeText={setLastName} placeholder="Nom" placeholderTextColor={C.text3} style={input} />
              </View>
            </View>
            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 13, fontWeight: '600', color: C.text2 }}>Téléphone</Text>
              <TextInput value={phone} onChangeText={setPhone} placeholder="+269 …" placeholderTextColor={C.text3} keyboardType="phone-pad" style={input} />
            </View>
          </View>

          <Pressable onPress={save} disabled={saving} style={({ pressed }) => ({
            backgroundColor: pressed ? C.brand700 : C.brand600, borderRadius: 14, padding: 15,
            alignItems: 'center', marginTop: 18, opacity: saving ? 0.6 : 1,
          })}>
            {saving ? <ActivityIndicator color="#fff" /> : <Text style={{ color: '#fff', fontSize: 16, fontWeight: '700' }}>Enregistrer</Text>}
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
