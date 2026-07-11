import { useEffect, useRef, useState, useCallback } from 'react';
import {
  Modal, View, Text, Pressable, TextInput, FlatList,
  ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { getInitiativeChat, getMessages, sendMessage } from '@/lib/api';
import { getStoredUser } from '@/lib/auth';
import WAvatar, { initials, avatarColor } from '@/components/WAvatar';
import { C } from '@/constants/colors';

interface Msg {
  id: number;
  chat: number;
  sender: number;
  sender_name?: string;
  content: string;
  sent_at: string;
}

/**
 * Salon de discussion d'une initiative — plein écran.
 * Accès géré côté serveur : porteur, contributeurs confirmés,
 * membres de la localité. Rafraîchi par sondage toutes les 5 s.
 */
export default function ChatSheet({
  initiativeId, title, visible, onClose,
}: {
  initiativeId: number;
  title: string;
  visible: boolean;
  onClose: () => void;
}) {
  const [chatId, setChatId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [meId, setMeId] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<Msg>>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback((cid: number) => {
    getMessages(cid)
      .then((data) => setMessages(Array.isArray(data) ? data : data.results ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!visible) {
      if (pollRef.current) clearInterval(pollRef.current);
      return;
    }
    setLoading(true);
    setError(null);
    getStoredUser().then((u) => setMeId(u?.id ?? null));
    getInitiativeChat(initiativeId)
      .then((chat) => {
        setChatId(chat.id);
        refresh(chat.id);
        pollRef.current = setInterval(() => refresh(chat.id), 5000);
      })
      .catch((e) => {
        setError(e?.response?.data?.error ?? "Salon indisponible pour le moment.");
      })
      .finally(() => setLoading(false));
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [visible, initiativeId, refresh]);

  async function handleSend() {
    const content = text.trim();
    if (!content || !chatId || sending) return;
    setSending(true);
    setText('');
    try {
      const msg = await sendMessage(chatId, content);
      setMessages((prev) => [...prev, msg]);
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    } catch {
      setText(content);
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: C.bg }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* En-tête */}
        <View style={{
          paddingTop: 58, paddingBottom: 14, paddingHorizontal: 16,
          backgroundColor: C.surface, borderBottomWidth: 1, borderBottomColor: C.border,
          flexDirection: 'row', alignItems: 'center', gap: 12,
        }}>
          <Pressable
            onPress={onClose}
            style={{
              width: 38, height: 38, borderRadius: 19, backgroundColor: C.surface2,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 18, color: C.text }}>‹</Text>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: C.text }} numberOfLines={1}>
              Salon de l'initiative
            </Text>
            <Text style={{ fontSize: 12, color: C.text3 }} numberOfLines={1}>{title}</Text>
          </View>
        </View>

        {loading ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <ActivityIndicator color={C.brand600} />
          </View>
        ) : error ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 10 }}>
            <Text style={{ fontSize: 34 }}>💬</Text>
            <Text style={{ fontSize: 14.5, color: C.text2, textAlign: 'center', lineHeight: 21 }}>{error}</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => String(m.id)}
            contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 20 }}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingTop: 60, gap: 8 }}>
                <Text style={{ fontSize: 34 }}>🌊</Text>
                <Text style={{ fontSize: 14, color: C.text3, textAlign: 'center' }}>
                  Ouvrez la discussion : posez une question au porteur{'\n'}ou partagez des nouvelles de la localité.
                </Text>
              </View>
            }
            renderItem={({ item }) => {
              const mine = item.sender === meId;
              const name = item.sender_name ?? 'Membre';
              return (
                <View style={{
                  flexDirection: 'row', gap: 8,
                  justifyContent: mine ? 'flex-end' : 'flex-start',
                }}>
                  {!mine && (
                    <WAvatar
                      initials={initials(name.split(' ')[0] ?? '', name.split(' ')[1] ?? '')}
                      color={avatarColor(item.sender)}
                      size={30}
                    />
                  )}
                  <View style={{
                    maxWidth: '76%',
                    backgroundColor: mine ? C.brand600 : C.surface,
                    borderRadius: 16,
                    borderBottomRightRadius: mine ? 5 : 16,
                    borderBottomLeftRadius: mine ? 16 : 5,
                    paddingHorizontal: 13, paddingVertical: 9,
                    borderWidth: mine ? 0 : 1, borderColor: C.border,
                  }}>
                    {!mine && (
                      <Text style={{ fontSize: 11, fontWeight: '700', color: C.brand600, marginBottom: 2 }}>
                        {name}
                      </Text>
                    )}
                    <Text style={{ fontSize: 14, lineHeight: 20, color: mine ? '#fff' : C.text }}>
                      {item.content}
                    </Text>
                    <Text style={{
                      fontSize: 10, marginTop: 3, textAlign: 'right',
                      color: mine ? 'rgba(255,255,255,.65)' : C.text3,
                    }}>
                      {new Date(item.sent_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                </View>
              );
            }}
          />
        )}

        {/* Saisie */}
        {!loading && !error && (
          <View style={{
            flexDirection: 'row', gap: 10, padding: 12, paddingBottom: 30,
            backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border,
            alignItems: 'flex-end',
          }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Écrire au salon…"
              placeholderTextColor={C.text3}
              multiline
              style={{
                flex: 1, minHeight: 42, maxHeight: 110,
                backgroundColor: C.surface2, borderRadius: 21,
                paddingHorizontal: 15, paddingVertical: 10,
                fontSize: 14.5, color: C.text,
              }}
            />
            <Pressable
              onPress={handleSend}
              disabled={!text.trim() || sending}
              style={{
                width: 42, height: 42, borderRadius: 21,
                backgroundColor: text.trim() ? C.brand600 : C.surface3,
                alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Text style={{ color: text.trim() ? '#fff' : C.text3, fontSize: 17 }}>➤</Text>
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
