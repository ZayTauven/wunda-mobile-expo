# Claude Instructions — Wunda Mobile App

Quand tu travailles sur ce projet, applique ces directives :

## 1. Lecture obligatoire

- `../00_VISION_MAITRE.md` sections 5-6 (state machines + règles métier)
- `../03_AGENT_MOBILE_EXPO.md` (architecture mobile, routes)
- `../04_AGENT_DESIGN_SYSTEM.md` (couleurs, identité visuelle)

## 2. Règles inviolables

- **RM-01** : Pas de bouton DELETE sur les preuves
- **RM-02** : Transitions de tâche uniquement via API (state machine)
- **RM-07** : Agent = vérification. Chef = validation. Distincts visuellement.

## 3. Couleurs Wunda (via Tailwind)

```typescript
// Utilise ces classes dans les fichiers .tsx
bg - wunda - blue; // Bleu profond #1B3F6E
bg - wunda - blue - light; // Bleu clair #2E5FA3
bg - wunda - gold; // Or #C69C2E
bg - gray - 50; // Background clair #FAFAF8
text - wunda - blue; // Texte primaire
text - green - 700; // Succès/validation
```

## 4. Architecture Expo

- Routes dans `app/` avec Expo Router (pas Next.js)
- SecureStore pour les tokens JWT (`expo-secure-store`)
- React Query pour fetch/cache
- Zustand pour UI state (modals, UI toggles)

## 5. Patterns à respecter

```typescript
// API calls
import { useQuery } from "@tanstack/react-query";

function useInitiatives() {
  return useQuery({
    queryKey: ["initiatives"],
    queryFn: () => api.get("/initiatives/"),
  });
}

// State
import { create } from "zustand";

const useUIStore = create((set) => ({
  isModalOpen: false,
  toggleModal: () => set((s) => ({ isModalOpen: !s.isModalOpen })),
}));
```

## 6. Composants à créer

- `TaskCard.tsx` — Tâche avec statut (TODO, IN_PROGRESS, DONE, VALIDATED, CONTESTED)
- `InitiativeCard.tsx` — Carte initiative (titre, localité, % progression)
- `ProofViewer.tsx` — Affiche preuves photos/vidéos (read-only)
- `ContributionForm.tsx` — Formulaire contribution
- `ValidationQueue.tsx` — File d'attente (Agent/Chef only)

## 7. Terminologie

| ❌ Évite    | ✅ Utilise                            |
| ----------- | ------------------------------------- |
| Projet      | Initiative                            |
| Campagne    | Initiative                            |
| Don         | Contribution                          |
| Paiement    | Contribution                          |
| Dashboard   | Accueil / Vue d'ensemble              |
| Utilisateur | Contributeur / Porteur / Chef / Agent |

## 8. Avant de pusher

- Tests sur iOS ET Android (simulator)
- Pas de tokens/secrets en clair (uses SecureStore)
- Pas de boutons DELETE sur les preuves
- Couleurs Wunda cohérentes
- Transitions validées contre state machine

## 9. SecureStore vs localStorage

```typescript
// ✅ SecureStore (pour les tokens sensibles)
await SecureStore.setItemAsync("token", accessToken);

// ❌ localStorage / AsyncStorage directement (pour les secrets)
// AsyncStorage OK seulement pour cache non-sensible
```

## 10. Debugging

```bash
# Expo console
npm start

# Reload app
Press 'r'

# Open dev menu
Press 'm' (Android) or ⌘ + d (iOS simulator)
```
