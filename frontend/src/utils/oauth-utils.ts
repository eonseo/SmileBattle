// OAuth 설정
const OAUTH_CONFIG = {
  KAKAO: {
    clientId: import.meta.env.NEXT_PUBLIC_KAKAO_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/oauth2/callback/kakao`,
    authUrl: 'https://kauth.kakao.com/oauth/authorize',
  },
  NAVER: {
    clientId: import.meta.env.NEXT_PUBLIC_NAVER_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/oauth2/callback/naver`,
    authUrl: 'https://nid.naver.com/oauth2.0/authorize',
  },
  GOOGLE: {
    clientId: import.meta.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
    redirectUri: `${window.location.origin}/oauth2/callback/google`,
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  },
}

// OAuth 로그인 시작
export const initiateOAuthLogin = (provider: 'KAKAO' | 'NAVER' | 'GOOGLE') => {
  const config = OAUTH_CONFIG[provider]
  
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: config.redirectUri,
    response_type: 'code',
  })

  // 각 플랫폼별 추가 파라미터
  if (provider === 'KAKAO') {
    // 카카오는 추가 파라미터 없음
  } else if (provider === 'NAVER') {
    params.append('state', generateRandomState())
  } else if (provider === 'GOOGLE') {
    params.append('scope', 'email profile')
    params.append('access_type', 'offline')
  }

  window.location.href = `${config.authUrl}?${params.toString()}`
}

// 랜덤 state 생성 (CSRF 방지)
const generateRandomState = () => {
  return Math.random().toString(36).substring(2, 15)
}

// OAuth 콜백 처리
export interface OAuthLoginRequest {
  oauthProvider: 'KAKAO' | 'NAVER' | 'GOOGLE'
  authorizationCode: string
  redirectUri: string
}

export interface OAuthLoginResponse {
  code: number
  message: string
  data?: {
    accessToken: string
    refreshToken: string
    user: {
      id: string
      nickname: string
      profileImageUrl: string
    }
  } | {
    registerToken: string
  }
}

// 백엔드 OAuth 로그인 API 호출
export const oauthLogin = async (
  request: OAuthLoginRequest
): Promise<OAuthLoginResponse> => {
  const response = await fetch('/api/oauth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  })

  const data = await response.json()
  return data
}