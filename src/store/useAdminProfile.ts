import { create } from 'zustand'
import { persist } from 'zustand/middleware'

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
  avatar: '#7563E8',
}

export const useAdminProfile = create<AdminProfileState>()(
  persist(
    (set) => ({
      ...defaults,
      update: (patch) => set(patch),
    }),
    { name: 'nalarin-admin-profile', version: 1 },
  ),
)
