import { create } from 'zustand';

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
    kakaoLogin: () => void,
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

    logout: () => {},

    kakaoLogin: () => {
        const {accessToken} = get()
        if (!accessToken) {
            set({accessToken: '1234'})
        } else {
            set({accessToken: null})
        }
    },
}))