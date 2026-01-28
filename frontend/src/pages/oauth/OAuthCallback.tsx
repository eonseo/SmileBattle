// src/pages/oauth/OAuthCallback.tsx
import { useEffect } from 'react'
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

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code')
      
      if (!code) {
        alert('인증 코드를 받지 못했습니다.')
        navigate('/', { replace: true })
        return
      }

      try {
        const response = await oauthLogin({
          oauthProvider: provider,
          authorizationCode: code,
          redirectUri: `${window.location.origin}/oauth2/callback/${provider.toLowerCase()}`
        })

        if (response.code === 200 && response.data && 'accessToken' in response.data) {
          const { accessToken, refreshToken, user } = response.data
          
          setLoginData({
            accessToken,
            refreshToken,
            nickname: user.nickname,
            profileImage: user.profileImageUrl,
          })

          navigate('/', { replace: true })
        } else if (response.code === 404) {
          const registerToken = 'registerToken' in response.data! 
            ? response.data.registerToken 
            : ''
          
          sessionStorage.setItem('registerToken', registerToken)
          alert('회원가입이 필요합니다.')
          navigate('/signup', { replace: true })
        } else {
          alert(response.message || '로그인에 실패했습니다.')
          navigate('/', { replace: true })
        }
      } catch (error) {
        console.error('OAuth callback error:', error)
        alert('로그인 처리 중 오류가 발생했습니다.')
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