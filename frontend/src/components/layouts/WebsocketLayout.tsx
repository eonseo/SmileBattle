import { useRef, useState, useCallback, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import SockJS from 'sockjs-client';
import Stomp from 'webstomp-client';
import { WebSocketContext } from '../../context/WebsocketContext';
import type { WebSocketContextType } from '../../context/WebsocketContext';

function WebsocketLayout() {
  const stompClient = useRef<ReturnType<typeof Stomp.over> | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const connect = useCallback(() => {
    if (stompClient.current?.connected) {
      setIsConnected(true);
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (!token) {
      console.warn('소켓 연결 실패: 액세스 토큰이 없습니다.');
      return;
    }

    const wsUrl = import.meta.env.VITE_WS_URL || import.meta.env.VITE_API_URL || 'http://localhost:8081';
    const socket = new SockJS(`${wsUrl}/connect`);
    const client = Stomp.over(socket);

    client.connect(
      { Authorization: `Bearer ${token}` },
      () => {
        stompClient.current = client;
        setIsConnected(true);
        console.log('WebSocket 연결 성공');
      },
      (error) => {
        console.error('WebSocket 연결 실패:', error);
        setIsConnected(false);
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

  const contextValue: WebSocketContextType = {
    stompClient,
    isConnected,
    connect,
    disconnect,
  };

  return (
    <WebSocketContext.Provider value={contextValue}>
      {isConnected ? (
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
