# 🌊 Wunda — Mobile App (React Native Expo)

> **Lis d'abord** :
>
> - `../00_VISION_MAITRE.md` — vision et piliers Wunda
> - `../03_AGENT_MOBILE_EXPO.md` — architecture mobile
> - `../04_AGENT_DESIGN_SYSTEM.md` — design tokens et couleurs

---

## Ce projet

**Wunda Mobile** est l'app React Native Expo pour iOS et Android. Elle permet aux contributeurs de voir les initiatives, à gérer leurs contributions, et aux Agents/Chefs de valider en terrain.

- **Expo SDK 51+**
- **Expo Router** (file-based routing)
- **React Native**
- **NativeWind v4** (Tailwind pour React Native)
- **Zustand** pour l'état
- **React Query** pour la synchronisation données
- **Expo SecureStore** pour les secrets

---

## Structure des dossiers

```
src/
├── app/                      # Expo Router structure
│   ├── (auth)/              # Auth screens (non-authentifiées)
│   │   ├── _layout.tsx
│   │   ├── index.tsx        # Splash Wunda
│   │   ├── login.tsx
│   │   └── forgot.tsx
│   │
│   └── (app)/               # App screens (authentifiées)
│       ├── _layout.tsx      # Root layout + DrawerProvider
│       ├── (tabs)/          # Tab-based navigation
│       │   ├── _layout.tsx  # Bottom tabs
│       │   ├── index.tsx    # Accueil
│       │   ├── initiatives.tsx
│       │   ├── contribute.tsx
│       │   ├── locality.tsx
│       │   └── menu.tsx
│       │
│       └── (modals)/        # Écrans en stack
│           ├── initiative-detail.tsx
│           ├── task-detail.tsx
│           └── validation-queue.tsx

components/
├── ui/                       # shadcn/ui-ish (adaptés React Native)
├── initiatives/
├── tasks/
└── common/

lib/
├── api.ts                    # API client
├── auth.ts
├── store/                    # Zustand stores
└── utils.ts

constants/
├── colors.ts                 # Design tokens Wunda
└── endpoints.ts
```

---

## Design tokens

Utilise TOUJOURS les couleurs Wunda via les classes Tailwind :

```typescript
// constants/colors.ts
export const COLORS = {
  primary: "#1B3F6E", // Bleu profond
  primaryLight: "#2E5FA3", // Bleu clair
  gold: "#C69C2E", // Accent
  bg: "#FAFAF8", // Background clair
  dark_bg: "#0A0F1A", // Background foncé (dark mode)
  text: "#1A1F2E", // Texte
  success: "#2D6A4F", // Validation
};
```

---

## Règles de code

### SecureStore pour les tokens

```typescript
// lib/auth.ts
import * as SecureStore from "expo-secure-store";

export async function saveToken(token: string) {
  await SecureStore.setItemAsync("token", token);
}

export async function getToken() {
  return await SecureStore.getItemAsync("token");
}
```

### Componente TaskCard (spécifique mobile)

```tsx
// components/tasks/TaskCard.tsx
export function TaskCard({ task, userRole, onTap }) {
  return (
    <Pressable onPress={() => onTap(task.id)} className="...">
      <View className="border border-blue-600 rounded-lg p-4">
        <Text className={getStatusColor(task.status)}>{task.status}</Text>
        <Text className="text-lg font-bold">{task.title}</Text>
        {task.status === "VALIDATED" && (
          <Image source={require("icons/checkmark.png")} />
        )}
      </View>
    </Pressable>
  );
}
```

### Bottom Tab Bar

- Accueil (dashboard)
- Initiatives (browse + mine)
- Contribuer (FAB-like)
- Ma localité
- Menu (drawer)

---

## Terminologie

- Jamais "projet" ou "campagne" → **initiative**
- Jamais "don" → **contribution**
- Jamais "utilisateur" → **contributeur** / **porteur** / **chef** / **agent**
- Jamais "supprimer une preuve" → pas de bouton à la vue
- Jamais "paiement" → **contribution**

---

## Points critiques

1. **RM-01** : Pas de bouton DELETE sur les preuves
2. **RM-02** : Transitions de tâche via API uniquement
3. **RM-07** : Agent ≠ Chef (permissions distinctes)
4. **Offline support** : Cache les données de lecture via React Query

---

## Démarrage

```bash
npm install
npm start
```

Scanne le QR code avec **Expo Go** (iOS/Android)

---

## Avant de pusher

- Vérifie que les couleurs sont Wunda (bleu + gold, pas vert)
- Teste sur iOS et Android (simulate)
- Pas de boutons DELETE sur preuves
- Tokens sensibles uniquement en SecureStore
