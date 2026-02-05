# WebSocket 연결 실패 원인 분석 및 해결 가이드

## 📌 문제 상황

로그인 후 오래 지난 뒤 페이지 재접속 시 WebSocket 연결 실패 발생.

콘솔 로그:

    [WS] connect() 호출 | 토큰: 있음 | 이미 연결: false
    [WS] 연결 시도: /dev/api/connect
    WebSocket is closed before the connection is established
    Whoops! Lost connection
    [WS] 연결 실패: CloseEvent

새로 로그인하면 정상 연결됨.

------------------------------------------------------------------------

# 🔥 핵심 원인 (1순위)

## accessToken 만료 + WebSocket은 refresh 로직을 타지 않음

현재 구조:

-   axios 요청 → 401 발생 시 refreshToken으로 accessToken 재발급 ✔
-   WebSocket → accessToken 만료 시 그냥 연결 실패 ❌
-   refresh interceptor 전혀 안 탐

즉:

> 오래 지나면 accessToken 만료\
> → websocket handshake 실패\
> → 연결 불가

새 로그인 시:

> 새로운 accessToken 발급\
> → websocket 정상 연결

------------------------------------------------------------------------

# 📌 왜 axios는 되고 websocket은 안되는가

axios 구조:

    요청 → 401 → refresh → 새 accessToken → 재요청 성공

websocket 구조:

    connect 시 accessToken 사용
    → 만료 토큰이면 handshake 실패
    → refresh 시도 없음
    → 그냥 종료

WebSocket은 HTTP interceptor 구조가 아니기 때문에\
자동 refresh 로직이 작동하지 않는다.

------------------------------------------------------------------------

# 🔥 해결 방법 (정석)

## 방법 1: WebSocket 연결 전 accessToken 유효성 보장 (추천 ⭐)

웹소켓 connect 전에:

1.  accessToken 유효 확인
2.  만료 시 refreshToken으로 재발급
3.  재발급 성공 후 websocket connect

### 예시 코드

``` ts
const ensureValidToken = async () => {
  try {
    await api.get('/auth/check');
    return true;
  } catch (err: any) {
    if (err.response?.status === 401) {
      try {
        await api.post('/auth/refresh', {
          refreshToken: localStorage.getItem('refreshToken'),
        });
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }
};
```

### connect 수정

``` ts
const connect = useCallback(async () => {
  const valid = await ensureValidToken();
  if (!valid) {
    console.log('[WS] 토큰 만료 → 로그인 필요');
    return;
  }

  const token = localStorage.getItem('accessToken');
  if (!token) return;

  const socket = new SockJS(`${wsUrl}/connect`);
  const client = Stomp.over(socket);

  client.connect(
    { Authorization: `Bearer ${token}` },
    () => {
      stompClient.current = client;
      setIsConnected(true);
      console.log('[WS] 연결 성공');
    },
    (error) => {
      console.error('[WS] 연결 실패:', error);
      setIsConnected(false);
    }
  );
}, []);
```

------------------------------------------------------------------------

# 📌 추가로 확인할 것 (매우 중요)

## WebSocket URL이 프론트 서버로 향하는 문제

로그:

    ws://localhost:5173/dev/api/connect

5173 = vite dev 서버\
즉 현재 websocket이 **백엔드가 아니라 프론트로 날아감**

그래서 발생:

-   404 에러
-   X-frame-options deny
-   jsonp 404
-   mime type 오류

### 반드시 확인

.env 파일:

    VITE_WS_URL=http://localhost:8081

코드:

``` ts
const wsUrl =
  import.meta.env.VITE_WS_URL ||
  import.meta.env.VITE_API_URL ||
  'http://localhost:8081';
```

그리고 로그 찍기:

``` ts
console.log('WS URL:', import.meta.env.VITE_WS_URL);
```

------------------------------------------------------------------------

# 📌 최종 원인 정리

## 원인 1 (확정)

accessToken 만료\
→ websocket refresh 없음\
→ handshake 실패

## 원인 2 (높은 확률)

ws 주소가 프론트 서버(5173)로 감\
→ 404\
→ 연결 실패

------------------------------------------------------------------------

# 🔥 실무 권장 구조 (베스트)

WebSocket connect 흐름:

    페이지 진입
    → accessToken 유효 체크
    → 만료 시 refresh
    → refresh 성공
    → websocket connect
    → 실패 시 로그인 이동

------------------------------------------------------------------------

# 📌 디버깅 방법

### 1. 토큰 만료 확인

localStorage accessToken 복사\
→ https://jwt.io\
→ exp 확인

### 2. WS 주소 확인

console:

    console.log(import.meta.env.VITE_WS_URL)

### 3. Network → WS 탭 확인

연결 대상:

    localhost:8081

이 아니라

    localhost:5173

이면 환경변수 문제.

------------------------------------------------------------------------

# 🎯 결론

> 이 문제는 WebSocket 구조상 매우 흔한 문제\
> 해결은 "connect 전에 토큰 refresh"가 정석

프론트에서 refresh 후 connect 구조로 만들면\
카카오/디스코드 수준 안정성 확보 가능.
