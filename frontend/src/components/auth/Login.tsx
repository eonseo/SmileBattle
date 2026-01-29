import { userStore } from "../../stores/userStore"
import { useModalRouter } from "../../hooks/useModalRouter"
import { initiateOAuthLogin } from "../../utils/oauth-utils" 

function Login() {
  const { accessToken } = userStore()
  const { openModal, closeModal } = useModalRouter()

  const handleKakaoLogin = () => {
    closeModal()
    initiateOAuthLogin('KAKAO')
  }

  const handleNaverLogin = () => {
    closeModal()
    initiateOAuthLogin('NAVER')
  }

  const handleGoogleLogin = () => {
    closeModal()
    initiateOAuthLogin('GOOGLE')
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center">
      <div className="relative bg-[#2b2b2b] w-[90vw] max-w-96 h-[600px] rounded-3xl flex flex-col p-8">
        
        <button
          className="absolute top-6 right-6 text-white text-2xl"
          onClick={closeModal}
        >
          ✕
        </button>

        <div className="flex-1 flex flex-col items-center justify-center">
          <p className="text-gray-300 text-sm mb-4">
            친구들과 즐기는 웃음배틀
          </p>
          
          {/* 로고 - 임시 박스 */}
          <div className="flex items-center gap-3 mb-12">
            <div className="w-16 h-16 bg-white rounded-2xl"></div>
            <div className="w-32 h-12 bg-[#00ff88] rounded-lg"></div>
          </div>
        </div>

        {/* 로그인 버튼들 */}
        <div className="w-full px-4 space-y-3 mb-8">
          <button
            onClick={handleKakaoLogin}
            className="w-full bg-[#fee500] hover:bg-[#fdd835] py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <div className="w-5 h-5 bg-black/20 rounded"></div>
            <span className="text-[#3c1e1e] font-medium text-sm">
              카카오 로그인
            </span>
          </button>

          <button
            // onClick={() => openModal('signup-nickname')}
            onClick={handleNaverLogin}
            className="w-full bg-[#03c75a] hover:bg-[#02b350] py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <div className="w-5 h-5 bg-white/20 rounded"></div>
            <span className="text-white font-medium text-sm">
              네이버 로그인
            </span>
          </button>

          <button
            onClick={handleGoogleLogin}
            className="w-full bg-white hover:bg-gray-100 py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <div className="w-5 h-5 bg-gray-300 rounded-full"></div>
            <span className="text-gray-700 font-medium text-sm">
              구글 로그인
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Login