import { create } from 'zustand'

interface SignupState {
  nickname: string
  profileImage: File | null
  isNicknameComplete: boolean
  isProfileComplete: boolean
  
  setNickname: (nickname: string) => void
  setProfileImage: (image: File | null) => void
  completeNickname: () => void
  completeProfile: () => void
  reset: () => void
}

export const signupStore = create<SignupState>((set) => ({
  nickname: '',
  profileImage: null,
  isNicknameComplete: false,
  isProfileComplete: false,
  
  setNickname: (nickname) => set({ nickname }),
  setProfileImage: (profileImage) => set({ profileImage }),
  completeNickname: () => set({ isNicknameComplete: true }),
  completeProfile: () => set({ isProfileComplete: true }),
  reset: () => set({
    nickname: '',
    profileImage: null,
    isNicknameComplete: false,
    isProfileComplete: false,
  })
}))