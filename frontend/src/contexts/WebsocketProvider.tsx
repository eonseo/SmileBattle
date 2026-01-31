import React, { createContext, useState, useRef, useCallback, useContext } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import SockJS from "sockjs-client";
import Stomp from "webstomp-client";
import type { Client, Message, Frame } from "webstomp-client";

// WebSocket Context의 타입 정의
interface WebSocketContextType {
  stompClient: React.MutableRefObject<Client | null>;
  connect: () => void;
  disconnect: () => void;
  isConnected: boolean;
}

// 매칭 응답 데이터 타입
interface MatchResponseData {
  id: string;
  name: string;
  participants: string[];
  token: string;
}

interface MatchResponse {
  type: string;
  data: MatchResponseData;
}

// Provider Props 타입
interface WebSocketProviderProps {
  children: ReactNode;
}

// Context 생성
export const WebSocketContext = createContext<WebSocketContextType | null>(null);

// WebSocket Provider 컴포넌트
export const WebSocketProvider: React.FC<WebSocketProviderProps> = ({ children }) => {
  const stompClient = useRef<Client | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const navigate = useNavigate();

  // 소켓 연결 함수
  const connect = useCallback(() => {
    // 1. 연결 상태 관련 설정
    if (stompClient.current?.connected) {
      setIsConnected(true);
      return;
    }
    
    // 2. JWT access 토큰을 서버에 주면서 웹소켓 연결
    // 2-1. 액세스토큰 추출
    const rawToken = localStorage.getItem("token");
    if (!rawToken) {
      console.warn("소켓 연결 실패: 토큰이 로컬 스토리지에 없습니다.");
      return;
    }
    const token = rawToken.replace(/\s/g, "");
    
    // 2-2. 액세스토큰으로 자신을 증명하고, 웹소켓 연결
    const socket = new SockJS("https://localhost:8080/connect");
    const client = Stomp.over(socket);
    
    client.connect(
      { Authorization: "Bearer " + token },
      (frame?: Frame) => {
        console.log("STOMP Connected: ", frame);
        stompClient.current = client;
        setIsConnected(true);
        
        // 2-3. 매칭 알림 채널 구독
        client.subscribe("/user/queue/match", (message: Message) => {
          const response: MatchResponse = JSON.parse(message.body);
          
          // 매칭 성공 시 매칭 알림 채널에 메세지가 오게 되는데,
          // 그때 openvidu 토큰과 방 제목을 대결 페이지로 넘겨주는 코드입니다.
          if (response.type === "RESPONSE_MATCHMAKING_SUCCESS") {
            console.log(response);
            const { id, name, token: openviduToken } = response.data;
            navigate(`/match/${id}`, {
              state: {
                token: openviduToken,
                roomName: name,
              },
            });
          }
        });
      },
      (error?: Frame | CloseEvent) => {
        console.error("STOMP Error:", error);
        setIsConnected(false);
      }
    );
  }, [navigate]);

  // 3. 웹소켓 연결 해제 함수
  const disconnect = useCallback(() => {
    if (stompClient.current) {
      stompClient.current.disconnect();
      stompClient.current = null;
      setIsConnected(false);
      console.log("Disconnected from WebSocket");
    }
  }, []);

  return (
    <WebSocketContext.Provider
      value={{ stompClient, connect, disconnect, isConnected }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

// Custom Hook - 다른 컴포넌트에서 쉽게 사용하기 위함
export const useWebSocket = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
};