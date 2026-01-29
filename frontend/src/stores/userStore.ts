import { create } from 'zustand';

interface LoginData {
    accessToken: string
    refreshToken: string
    nickname: string
    profileImage: string
}

interface UserState {
    nickname: string,
    profileImage: string | null,
    agree: boolean,

    accessToken: string | null,
    refreshToken: string | null
    winningRate: number | null,
    totalWin: number | null,
    totalDraw: number | null,
    totalLose: number | null, 
    maxWinningStreak: number | null, 
    winningStreak: number | null, 
    fiveResult: number[] | null, 

    logout: () => void,
    login: () => void,
    setLoginData: (data: LoginData) => void,
};

export const userStore = create<UserState>((set, get) => ({
    nickname: 'testuser',
    profileImage: null,
    agree: false,
    accessToken: null,
    refreshToken: null,
    winningRate: 40.4,
    totalWin: 10,
    totalDraw: 2,
    totalLose: 11, 
    maxWinningStreak: 5, 
    winningStreak: 3, 
    fiveResult: [0, 0, 0, 1, 2], 

    logout: () => {
        set({
            accessToken: null,
            refreshToken: null,
            nickname: 'testuser',
            profileImage: null,
        })
        // localStorage에서도 제거
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
    },

    login: () => {
        const {accessToken} = get()
        if (!accessToken) {
            set({accessToken: '1234'})
        } else {
            set({accessToken: null})
        }
    },

    setLoginData: (data: LoginData) => {
        set({
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            nickname: data.nickname,
            profileImage: data.profileImage,
        })
        
        // localStorage에 저장 (optional - 자동 로그인 유지)
        localStorage.setItem('accessToken', data.accessToken)
        localStorage.setItem('refreshToken', data.refreshToken)
    },
}))