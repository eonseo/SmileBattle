// Navigation.tsx
import { Link } from "react-router-dom"
import wootjimaLogo from "../assets/brand/wootjima-logo.png.png"
import { useModalRouter } from "../hooks/useModalRouter"
import { userStore } from "../stores/userStore"
import { useEffect, useRef, useState } from "react"
import { api } from "../lib/axios"

function Navigation() {
    const { openModal } = useModalRouter()
    const { nickname, profileImage, accessToken, logout } = userStore()
    const [showProfileMenu, setShowProfileMenu] = useState(false)
    const menuRef = useRef<HTMLDivElement>(null)

    // 외부 클릭 감지
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowProfileMenu(false)
            }
        }

        if (showProfileMenu) {
            document.addEventListener('mousedown', handleClickOutside)
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside)
        }
    }, [showProfileMenu])

    const handleProfileEdit = () => {
        setShowProfileMenu(false)
        openModal('profile-page')
    }

    const handleLogout = async () => {
        setShowProfileMenu(false)
        try {
            await api.post('/auth/logout')
        } catch (error) {
            console.error('로그아웃 API 실패:', error)
        }
        // API 성공/실패 관계없이 프론트엔드 로그아웃 처리
        logout()
    }

    return (
        <nav className="bg-black border-b border-gray-800">
            <div className="max-w-7xl mx-auto px-6">
                <div className="flex h-[64px] items-center justify-between">
                    {/* 왼쪽 - 로고 + 메뉴 */}
                    <div className="flex items-center gap-6">
                        {/* 로고 */}
                        <div className="flex items-center gap-2">
                            <img
                                src={wootjimaLogo}
                                alt="웃지마 로고"
                                className="w-9 h-9 rounded-lg object-cover"
                            />
                            <span
                                className="text-[#00FF88] text-lg font-bold"
                                style={{ fontFamily: 'SBAggroB, sans-serif', letterSpacing: '-0.2em' }}
                            >
                                ㅇㅈㅁ
                            </span>
                        </div>

                        {/* 메뉴 */}
                        <div className="flex gap-5">
                            <Link 
                                to='/' 
                                className={` text-sm font-medium transition-colors ${
                                    location.pathname === '/' 
                                        ? 'text-white'  // active 상태 - 빨간색
                                        : 'text-gray-400 hover:text-white'  // 비활성 상태
                                }`}
                            >
                                Random
                            </Link>
                            <Link 
                                to='/room' 
                                className={` text-sm font-medium transition-colors ${
                                    location.pathname === '/room' 
                                        ? 'text-white'  // active 상태 - 빨간색
                                        : 'text-gray-400 hover:text-white'  // 비활성 상태
                                }`}
                            >
                                Room
                            </Link>
                        </div>
                    </div>

                    {/* 오른쪽 - 로그인/프로필 */}
                    {accessToken ? (
                        <div className="relative" ref={menuRef}>
                            <button
                                className="w-9 h-9 bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-600 transition-colors overflow-hidden"
                                onClick={() => setShowProfileMenu(!showProfileMenu)}
                            >
                                {profileImage ? (
                                    <img src={profileImage} alt="프로필" className="w-full h-full object-cover" />
                                ) : (
                                    <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                    </svg>
                                )}
                            </button>

                            {/* 드롭다운 메뉴 */}
                            {showProfileMenu && (
                                <div className="absolute right-0 mt-2 w-48 bg-black border border-white rounded-xl shadow-lg overflow-hidden z-50">
                                    {/* 프로필 이미지 */}
                                    <div className="flex justify-center pt-5 pb-3">
                                        <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center overflow-hidden">
                                            {profileImage ? (
                                                <img src={profileImage} alt="프로필" className="w-full h-full object-cover" />
                                            ) : (
                                                <svg className="w-9 h-9 text-white" fill="currentColor" viewBox="0 0 20 20">
                                                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                                </svg>
                                            )}
                                        </div>
                                    </div>

                                    {/* 닉네임 */}
                                    <div className="text-center pb-4">
                                        <p className="text-white text-sm font-medium">{nickname}</p>
                                    </div>

                                    {/* 구분선 */}
                                    <div className="border-t border-white"></div>

                                    {/* 메뉴 버튼들 */}
                                    <div className="py-2">
                                        <button
                                            onClick={handleProfileEdit}
                                            className="w-full px-4 py-2.5 text-center text-white text-sm hover:bg-white/5 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                            프로필 수정
                                        </button>
                                        <button
                                            onClick={handleLogout}
                                            className="w-full px-4 py-2.5 text-center text-white text-sm hover:bg-white/5 transition-colors flex items-center justify-center gap-2"
                                        >
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                            </svg>
                                            로그아웃
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <button
                            onClick={() => openModal('login')}
                            className="px-4 py-1.5 bg-white text-black rounded-full text-xs font-medium hover:bg-gray-100 transition-colors"
                        >
                            로그인
                        </button>
                    )}
                </div>
            </div>
        </nav>
    )
}

export default Navigation
