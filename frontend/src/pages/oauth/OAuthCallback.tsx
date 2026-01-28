// src/pages/oauth/OAuthCallback.tsx
import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { oauthLogin } from '../../utils/oauth-utils'
import { userStore } from '../../stores/userStore'

interface OAuthCallbackProps {
  provider: 'KAKAO' | 'NAVER' | 'GOOGLE'
}

function OAuthCallback({ provider }: OAuthCallbackProps) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { setLoginData } = userStore()
  const processed = useRef(false)

  useEffect(() => {
    // StrictMode 이중 실행 방지
    if (processed.current) return
    processed.current = true

    const code = searchParams.get('code')

    if (!code) {
      alert('인증 코드를 받지 못했습니다.')
      navigate('/', { replace: true })
      return
    }

    const handleCallback = async () => {
      try {
        const response = await oauthLogin(provider, code)

        if (response.data && 'accessToken' in response.data) {
          const { accessToken, refreshToken } = response.data

          setLoginData({
            accessToken,
            refreshToken: refreshToken || '',
            nickname: response.data.user?.nickname || '',
            profileImage: response.data.user?.profileImageUrl || '',
          })

          navigate('/', { replace: true })
        } else if (response.data && 'registerToken' in response.data) {
          sessionStorage.setItem('registerToken', response.data.registerToken)
          navigate('/?modal=signup-nickname', { replace: true })
        } else {
          alert(response.message || '로그인에 실패했습니다.')
          navigate('/', { replace: true })
        }
      } catch (error: any) {
        console.error('OAuth callback error:', error)
        const message = error.response?.data?.message || '로그인 처리 중 오류가 발생했습니다.'
        alert(message)
        navigate('/', { replace: true })
      }
    }

    handleCallback()
  }, [searchParams, navigate, setLoginData, provider])

  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

export default OAuthCallback
