// Navigation.tsx
import { Link } from "react-router-dom"
import { useModalRouter } from "../hooks/useModalRouter"
import { userStore } from "../stores/userStore"

function Navigation() {
    const { openModal } = useModalRouter()
    const { accessToken } = userStore()

    return (
        <nav className="bg-black border-b border-gray-800">
            <div className="max-w-7xl mx-auto px-6">
                <div className="flex h-16 items-center justify-between">
                    {/* 왼쪽 - 로고 + 메뉴 */}
                    <div className="flex items-center gap-8">
                        {/* 로고 */}
                        <div className="flex items-center gap-2">
                            <div className="w-10 h-10 bg-white rounded-lg"></div>
                            <span className="text-[#ff6b6b] text-xl font-bold">
                                웃지마
                            </span>
                        </div>

                        {/* 메뉴 */}
                        <div className="flex gap-6">
                            <Link 
                                to='/' 
                                className="text-white font-medium hover:text-[#ff6b6b] transition-colors"
                            >
                                Random
                            </Link>
                            <Link 
                                to='/room' 
                                className="text-gray-400 font-medium hover:text-white transition-colors"
                            >
                                Room
                            </Link>
                        </div>
                    </div>

                    {/* 오른쪽 - 로그인/프로필 */}
                    {accessToken ? (
                        <button className="w-10 h-10 bg-gray-700 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                            </svg>
                        </button>
                    ) : (
                        <button
                            onClick={() => openModal('login')}
                            className="px-6 py-2 bg-white text-black rounded-full font-medium hover:bg-gray-100 transition-colors"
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