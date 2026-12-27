import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_AVATAR } from '@/lib/avatarImage'

export interface AdminProfileData {
  name: string
  username: string
  bio: string
  avatar: string
}

interface AdminProfileState extends AdminProfileData {
  update: (patch: Partial<AdminProfileData>) => void
}

const defaults: AdminProfileData = {
  name: 'Administrator',
  username: 'admin',
  bio: '',
  avatar: DEFAULT_AVATAR,
}

export const useAdminProfile = create<AdminProfileState>()(
  persist(
    (set) => ({
      ...defaults,
      update: (patch) => set(patch),
    }),
    {
      name: 'evenlyns-admin-profile',
      version: 3,
      migrate: (persistedState, version) => {
        const state = persistedState as Partial<AdminProfileData>
        const legacyAvatar = state.avatar?.toLowerCase()
        if (version < 3 && (legacyAvatar === '#7563e8' || legacyAvatar === '#4e85fd')) {
          return { ...state, avatar: defaults.avatar }
        }
        return state
      },
    },
  ),
)
