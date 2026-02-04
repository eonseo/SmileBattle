import { useRef, useState, useCallback, useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import SockJS from 'sockjs-client';
import Stomp from 'webstomp-client';
import { WebSocketContext } from '../../context/WebsocketContext';
import type { WebSocketContextType } from '../../context/WebsocketContext';
import { userStore } from '../../stores/userStore';

function WebsocketLayout() {
  const stompClient = useRef<ReturnType<typeof Stomp.over> | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isAttempted, setIsAttempted] = useState(false);
  const navigate = useNavigate();
  const accessToken = userStore((state) => state.accessToken);

  const connect = useCallback(() => {
    const token = localStorage.getItem('accessToken');
    console.log('[WS] connect() 호출 | 토큰:', token ? '있음' : '없음', '| 이미 연결:', !!stompClient.current?.connected);

    if (stompClient.current?.connected) {
      setIsConnected(true);
      setIsAttempted(true);
      return;
    }

    if (!token) {
      console.warn('[WS] 소켓 연결 생략: 로그인되지 않은 사용자');
      setIsAttempted(true);
      return;
    }

    const wsUrl = import.meta.env.VITE_WS_URL || import.meta.env.VITE_API_URL || 'http://localhost:8081';
    console.log('[WS] 연결 시도:', `${wsUrl}/connect`);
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
        setIsAttempted(true);
      },
    );
  }, []);

  const disconnect = useCallback(() => {
    if (stompClient.current) {
      stompClient.current.disconnect();
      stompClient.current = null;
      setIsConnected(false);
      console.log('WebSocket 연결 해제');
    }
  }, []);

  // 레이아웃 마운트 시 자동 연결, 언마운트 시 연결 해제
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  // 페이지 리로드/닫기 시 WebSocket 즉시 정리
  // → 백엔드가 구 세션 끊김을 즉시 감지하여, 재접속 후 지연 퇴장 방지
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (stompClient.current) {
        try {
          stompClient.current.disconnect();
        } catch (e) { /* ignore */ }
        stompClient.current = null;
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  // 로그아웃 시(accessToken 제거) 즉시 WebSocket 연결 해제
  useEffect(() => {
    if (!accessToken) {
      if (stompClient.current?.connected) {
        disconnect();
      }
      setIsAttempted(true);
    }
  }, [accessToken, disconnect]);

  // 매칭 알림 채널 구독 (/user/queue/match)
  useEffect(() => {
    if (!isConnected || !stompClient.current?.connected) return;

    const subscription = stompClient.current.subscribe('/user/queue/match', (message) => {
      const response = JSON.parse(message.body);
      if (response.type === 'RESPONSE_MATCHMAKING_SUCCESS') {
        console.log('매칭 성공:', response);
        const { id, name, participants, token: openviduToken } = response.data;
        navigate(`/matching-screen/${id}`, {
          state: {
            token: openviduToken,
            roomName: name,
            participants,
          },
        });
      }
    });

    return () => {
      if (stompClient.current?.connected) {
        subscription.unsubscribe();
      }
    };
  }, [isConnected, navigate]);

  const contextValue: WebSocketContextType = {
    stompClient,
    isConnected,
    connect,
    disconnect,
  };

  return (
    <WebSocketContext.Provider value={contextValue}>
      {isConnected || isAttempted ? (
        <Outlet />
      ) : (
        <div className="flex items-center justify-center min-h-[50vh] text-white text-lg">
          서버에 연결하는 중...
        </div>
      )}
    </WebSocketContext.Provider>
  );
}

export default WebsocketLayout;
