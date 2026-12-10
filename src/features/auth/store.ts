import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { UserSchema, type User } from "./api";

type AuthState = {
  user: User | null;
  login: (user: User) => void;
  logout: () => void;
};

// Le localStorage est une donnée externe : n'importe qui (l'utilisateur, une extension,
// une ancienne version de l'app) peut y écrire. On le valide avant de s'en servir.
const PersistedAuthSchema = z.object({ user: UserSchema.nullable() });

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      login: (user) => set({ user }),
      logout: () => set({ user: null }),
    }),
    {
      name: "mediatheque-auth",
      partialize: (state) => ({ user: state.user }),
      merge: (persisted, current) => {
        const result = PersistedAuthSchema.safeParse(persisted);
        return result.success ? { ...current, ...result.data } : current;
      },
    },
  ),
);

/** L'utilisateur connecté, pour les pages protégées par RequireAuth. */
export function useCurrentUser(): User {
  const user = useAuthStore((state) => state.user);
  if (!user) throw new Error("Cette page demande d'être connecté.");
  return user;
}
