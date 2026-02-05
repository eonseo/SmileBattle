// components/SignupSuccessModal.tsx
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useModalRouter } from '../../hooks/useModalRouter'
import { signupStore } from '../../stores/signupStore'
import { userStore } from '../../stores/userStore'

function SignupSuccess() {
  const { nickname } = userStore()
  const { closeModal } = useModalRouter()
  const { reset } = signupStore()
  const navigate = useNavigate()

  // 모달이 열릴 때 reset
  useEffect(() => {
    reset()
  }, [reset])

  const handleStart = () => {
    closeModal()
    const redirectPath = sessionStorage.getItem('postLoginRedirect')
    if (redirectPath) {
      sessionStorage.removeItem('postLoginRedirect')
      navigate(redirectPath)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="relative bg-[#2b2b2b] w-[90vw] max-w-96 h-[600px] rounded-3xl flex flex-col p-8">
        
        <button
          className="absolute top-6 right-6 text-white text-2xl"
          onClick={closeModal}
        >
          ✕
        </button>

        {/* 상단 - 환영 메시지 */}
        <div className="pt-12 mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">
            {nickname}님 환영합니다!
          </h2>
          <p className="text-sm text-gray-400">
            서비스 소개~~
          </p>
        </div>

        {/* 중앙 - 여백 */}
        <div className="flex-1"></div>

        {/* 하단 - 버튼 */}
        <button
          onClick={handleStart}
          className="
            w-full
            py-3
            rounded-full
            font-medium
            bg-[#00d9a3]
            text-white
            hover:bg-[#00c090]
            transition-colors
          "
        >
          시작하기
        </button>
      </div>
    </div>
  )
}

export default SignupSuccess
