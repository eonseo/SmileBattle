import { userStore } from "../../stores/userStore"
import { useModalRouter } from "../../hooks/useModalRouter"
import { initiateOAuthLogin } from "../../utils/oauth-utils"
import { RiKakaoTalkFill } from "react-icons/ri"
import { SiNaver } from "react-icons/si"
import googleLogo from "../../assets/brand/google-logo.png.png"

function Login() {
  const { accessToken } = userStore()
  const { closeModal } = useModalRouter()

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
          <p className="text-gray-300 text-lg font-bold mb-4">
            친구들과 즐기는 웃음배틀
          </p>

          {/* 로고 */}
          <div className="mb-12">
            <span
              className="text-7xl font-bold text-[#00FF88]"
              style={{ fontFamily: 'SBAggroB, sans-serif', letterSpacing: '-0.2em' }}
            >
              ㅇㅈㅁ
            </span>
          </div>
        </div>

        {/* 로그인 버튼들 */}
        <div className="w-full px-4 space-y-3 mb-8">
          {/* 카카오 로그인 - 공식 가이드: 배경 #FEE500, 텍스트 #000000 85%, radius 12px */}
          <button
            onClick={handleKakaoLogin}
            className="w-full h-12 bg-[#FEE500] hover:brightness-95 rounded-[12px] flex items-center justify-center gap-2 transition-all"
          >
            <RiKakaoTalkFill className="text-xl text-black" />
            <span className="text-black/85 font-medium text-sm">
              카카오 로그인
            </span>
          </button>

          {/* 네이버 로그인 - 공식 가이드: 배경 #03C75A, 텍스트/아이콘 흰색 */}
          <button
            onClick={handleNaverLogin}
            className="w-full h-12 bg-[#03C75A] hover:brightness-95 rounded-[12px] flex items-center justify-center gap-2 transition-all"
          >
            <SiNaver className="text-sm text-white" />
            <span className="text-white font-medium text-sm">
              네이버 로그인
            </span>
          </button>

          {/* 구글 로그인 - 공식 가이드: 배경 #FFFFFF, 테두리 #747775, 텍스트 #1F1F1F, 폰트 Roboto Medium 14px */}
          <button
            onClick={handleGoogleLogin}
            className="w-full h-12 bg-white hover:bg-gray-50 rounded-[12px] flex items-center justify-center gap-2 transition-colors border border-[#747775]"
            style={{ fontFamily: 'Roboto, sans-serif' }}
          >
            <img src={googleLogo} alt="Google" className="w-5 h-5" />
            <span className="text-[#1F1F1F] font-medium text-sm">
              Google로 로그인
            </span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Login
