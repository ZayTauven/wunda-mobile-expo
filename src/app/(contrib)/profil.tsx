import { useEffect, useState } from "react";
import { ScrollView, View, Text, Pressable } from "react-native";
import { Stack, useRouter } from "expo-router";
import { getProfile } from "@/lib/api";
import { clearTokens, getStoredUser } from "@/lib/auth";
import WAvatar, { initials, avatarColor } from "@/components/WAvatar";
import WPill from "@/components/WPill";
import ProfileEditSheet from "@/components/ProfileEditSheet";
import KycSheet from "@/components/KycSheet";
import { C, ROLE_LABEL } from "@/constants/colors";

const KYC_BADGE: Record<string, { label: string; color: string }> = {
  none: { label: "À faire", color: C.stTodo },
  pending: { label: "En attente", color: C.stDoing },
  verified: { label: "Vérifié", color: C.brand600 },
  rejected: { label: "Rejeté", color: C.stReject },
};

export default function ProfilScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [editing, setEditing] = useState(false);
  const [kycOpen, setKycOpen] = useState(false);

  const MENU: [string, string, (() => void)?][] = [
    ["🔔", "Notifications"],
    ["💳", "Moyens de paiement"],
    ["🛡️", "Vérification d'identité (KYC)", () => setKycOpen(true)],
    ["📄", "Reçus & historique"],
  ];

  useEffect(() => {
    getProfile()
      .then(setUser)
      .catch(async () => {
        const stored = await getStoredUser();
        setUser(stored);
      });
  }, []);

  const init = user
    ? initials(user.first_name ?? "", user.last_name ?? "")
    : "W";
  const color = user ? avatarColor(user.id ?? 0) : C.brand600;

  async function logout() {
    await clearTokens();
    router.replace("/(auth)/login");
  }

  return (
    <>
      <Stack.Screen options={{ title: "Profil", headerShown: false }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: C.bg }}
        contentContainerStyle={{ paddingBottom: 48 }}
      >
        <View style={{ padding: 18, paddingTop: 56 }}>
          <Text
            style={{
              fontSize: 27,
              fontWeight: "800",
              letterSpacing: -0.5,
              color: C.text,
            }}
          >
            Profil
          </Text>
        </View>

        {/* Identity card */}
        <View
          style={{
            marginHorizontal: 18,
            backgroundColor: C.surface,
            borderRadius: 20,
            borderWidth: 1,
            borderColor: C.border,
            padding: 20,
            alignItems: "center",
            gap: 10,
          }}
        >
          <WAvatar initials={init} color={color} size={80} uri={user?.avatar} />
          <Text
            style={{
              fontSize: 22,
              fontWeight: "800",
              letterSpacing: -0.3,
              color: C.text,
            }}
          >
            {user?.first_name ?? ""} {user?.last_name ?? ""}
          </Text>
          <Text style={{ fontSize: 13.5, color: C.text3 }}>
            📍 {user?.locality_name ?? user?.locality?.name ?? ""} ·{" "}
            {user?.is_diaspora ? "Diaspora" : "Membre local"}
          </Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <WPill
              label={ROLE_LABEL[user?.role] ?? "Investisseur"}
              color={C.brand600}
            />
          </View>
          <Pressable
            onPress={() => setEditing(true)}
            style={({ pressed }) => ({
              marginTop: 4,
              paddingHorizontal: 16,
              paddingVertical: 9,
              borderRadius: 11,
              borderWidth: 1,
              borderColor: C.border,
              backgroundColor: pressed ? C.surface2 : C.surface,
            })}
          >
            <Text style={{ fontSize: 13.5, fontWeight: "700", color: C.text }}>
              ✎ Modifier le profil
            </Text>
          </Pressable>
        </View>

        {/* Stats */}
        <View
          style={{
            flexDirection: "row",
            gap: 10,
            marginHorizontal: 18,
            marginTop: 16,
          }}
        >
          {[
            ["—", "Contribué"],
            ["—", "Initiatives"],
            ["—", "Tâches"],
          ].map(([v, l], i) => (
            <View
              key={i}
              style={{
                flex: 1,
                backgroundColor: C.surface2,
                borderRadius: 14,
                padding: 12,
                alignItems: "center",
                gap: 3,
              }}
            >
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: "800",
                  letterSpacing: -0.3,
                  color: C.text,
                }}
              >
                {v}
              </Text>
              <Text style={{ fontSize: 11, color: C.text3, fontWeight: "500" }}>
                {l}
              </Text>
            </View>
          ))}
        </View>

        {/* Badges */}
        <View style={{ paddingHorizontal: 18, marginTop: 24, gap: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: C.text }}>
            Mes badges
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {[
              ["🏅", "Premier\nsoutien"],
              ["🏗️", "Bâtisseur"],
              ["👥", "Mobilisateur"],
            ].map(([ic, lb], i) => (
              <View
                key={i}
                style={{
                  flex: 1,
                  backgroundColor: C.surface,
                  borderRadius: 16,
                  padding: 14,
                  alignItems: "center",
                  gap: 6,
                  borderWidth: 1,
                  borderColor: C.border,
                }}
              >
                <Text style={{ fontSize: 24 }}>{ic}</Text>
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: "600",
                    color: C.text,
                    textAlign: "center",
                  }}
                >
                  {lb}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Menu */}
        <View style={{ paddingHorizontal: 18, marginTop: 24, gap: 12 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: C.text }}>
            Réglages
          </Text>
          <View
            style={{
              backgroundColor: C.surface,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: C.border,
              overflow: "hidden",
            }}
          >
            {MENU.map(([ic, lb, onPress], i) => {
              const isKyc = lb.includes("KYC");
              const badge = isKyc
                ? (KYC_BADGE[user?.kyc_status ?? "none"] ?? KYC_BADGE.none)
                : null;
              return (
                <Pressable
                  key={i}
                  onPress={onPress}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 13,
                    padding: 15,
                    paddingHorizontal: 16,
                    borderBottomWidth: i < MENU.length - 1 ? 1 : 0,
                    borderBottomColor: C.border,
                    backgroundColor: pressed ? C.surface2 : C.surface,
                  })}
                >
                  <Text style={{ fontSize: 18 }}>{ic}</Text>
                  <Text
                    style={{
                      flex: 1,
                      fontSize: 15,
                      fontWeight: "500",
                      color: C.text,
                    }}
                  >
                    {lb}
                  </Text>
                  {badge && <WPill label={badge.label} color={badge.color} />}
                  <Text style={{ color: C.text3, fontSize: 16 }}>›</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Logout */}
        <View style={{ paddingHorizontal: 18, marginTop: 16 }}>
          <Pressable
            onPress={logout}
            style={({ pressed }) => ({
              backgroundColor: pressed ? `${C.stReject}20` : `${C.stReject}14`,
              borderRadius: 14,
              padding: 15,
              alignItems: "center",
            })}
          >
            <Text
              style={{ color: C.stReject, fontSize: 15, fontWeight: "700" }}
            >
              Se déconnecter
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <ProfileEditSheet
        visible={editing}
        user={user}
        onClose={() => setEditing(false)}
        onSaved={(u) => setUser((prev: any) => ({ ...prev, ...u }))}
      />

      <KycSheet
        visible={kycOpen}
        user={user}
        onClose={() => setKycOpen(false)}
        onUpdated={(p) => setUser((prev: any) => ({ ...prev, ...p }))}
      />
    </>
  );
}
