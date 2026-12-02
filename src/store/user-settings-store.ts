import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Role } from "@/features/auth/permissions";

export interface ProfileForm {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  bio: string;
}

interface UserSettingsState {
  role: Role;
  profile: ProfileForm;
  notifications: {
    emailOrders: boolean;
    emailMarketing: boolean;
    pushAlerts: boolean;
    weeklyDigest: boolean;
  };
  setProfile: (p: Partial<ProfileForm>) => void;
  setNotifications: (n: Partial<UserSettingsState["notifications"]>) => void;
  setRole: (role: Role) => void;
}

const defaultProfile: ProfileForm = {
  firstName: "Alex",
  lastName: "Director",
  email: "admin@example.com",
  phone: "+1 (555) 000-4141",
  bio: "Operations lead for the storefront. Reachable weekdays 9–5 PT.",
};

export const useUserSettingsStore = create<UserSettingsState>()(
  persist(
    (set) => ({
      role: "admin",
      profile: defaultProfile,
      notifications: {
        emailOrders: true,
        emailMarketing: false,
        pushAlerts: true,
        weeklyDigest: true,
      },
      setProfile: (p) =>
        set((s) => ({ profile: { ...s.profile, ...p } })),
      setNotifications: (n) =>
        set((s) => ({
          notifications: { ...s.notifications, ...n },
        })),
      setRole: (role) => set({ role }),
    }),
    {
      name: "admin-user-settings-v1",
      partialize: (s) => ({
        profile: s.profile,
        notifications: s.notifications,
        role: s.role,
      }),
    }
  )
);
