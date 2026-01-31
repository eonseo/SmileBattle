import { useState, useEffect, useRef, useContext, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { OpenVidu } from 'openvidu-browser';
import type { Session, Publisher, Subscriber } from 'openvidu-browser';
import { WebSocketContext } from '../context/WebsocketContext';
import VideoElement from '../components/VideoElement';

interface Participant {
  userId: string;
  nickname: string;
  ready: boolean;
  host: boolean;
}

interface LocationState {
  token: string;
  roomName: string;
  participants: Participant[];
}

interface GameScores {
  [userId: string]: number;
}

interface GameState {
  phase: 'waiting' | 'playing' | 'ended';
  attackerId: string | null;
  currentTurn: number;
  currentRound: number;
  currentScores: GameScores;
  winnerId: string | null;
  finalScores: GameScores | null;
  message: string;
}

export default function MatchPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { token, roomName, participants: initialParticipants } = (location.state as LocationState) || {};
  const { roomId } = useParams<{ roomId: string }>();

  // 준비 상태
  const [isReady, setIsReady] = useState(false);
  const [battleInfo, setBattleInfo] = useState('');

  // 게임 상태
  const [gameState, setGameState] = useState<GameState>({
    phase: 'waiting',
    attackerId: null,
    currentTurn: 0,
    currentRound: 0,
    currentScores: {},
    winnerId: null,
    finalScores: null,
    message: '',
  });

  // 참가자 정보
  const [participantList, setParticipantList] = useState<Participant[]>(initialParticipants || []);

  // 웹소켓 관련
  const wsContext = useContext(WebSocketContext);
  const stompClient = wsContext?.stompClient;
  const isConnected = wsContext?.isConnected ?? false;
  const wsConnect = wsContext?.connect;

  // OpenVidu 관련
  const [publisher, setPublisher] = useState<Publisher | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const OV = useRef<OpenVidu | null>(null);
  const session = useRef<Session | null>(null);
  const isJoining = useRef(false);

  // 1. OpenVidu 토큰을 통해 OpenVidu 세션 연결
  useEffect(() => {
    if (!token) {
      alert('잘못된 접근입니다.');
      navigate('/');
      return;
    }
    if (!isConnected && wsConnect) {
      console.log('새로고침 감지: 소켓 재연결 시도...');
      wsConnect();
    }
    if (!isJoining.current) {
      isJoining.current = true;
      connectToSession(token);
    }

    return () => {
      if (session.current) {
        session.current.disconnect();
      }
    };
  }, []);

  // OpenVidu 세션 연결
  const connectToSession = async (openviduToken: string) => {
    OV.current = new OpenVidu();
    session.current = OV.current.initSession();

    // 다른 사람 들어왔을 때 스트림 처리
    session.current.on('streamCreated', (event) => {
      const subscriber = session.current!.subscribe(event.stream, undefined);
      setSubscribers((prev) => [...prev, subscriber]);
    });

    // 다른 사람 나갔을 때 스트림 처리
    session.current.on('streamDestroyed', (event) => {
      setSubscribers((prev) =>
        prev.filter((s) => s !== event.stream.streamManager),
      );
    });

    try {
      await session.current.connect(openviduToken);
      const publisherObj = await OV.current.initPublisherAsync(undefined, {
        publishAudio: true,
        publishVideo: true,
        resolution: '640x480',
        mirror: true,
      });
      session.current.publish(publisherObj);
      setPublisher(publisherObj);
    } catch (error) {
      console.error('OpenVidu 연결 실패:', error);
      navigate('/');
    }
  };

  // 2. 웹소켓 경로 추가 구독 (/topic/${roomId}, /user/queue/errors/${roomId})
  useEffect(() => {
    if (!isConnected || !stompClient?.current?.connected || !roomId) return;

    console.log(`${roomId}번 방 구독 시작`);
    const subscription1 = stompClient.current.subscribe(`/topic/${roomId}`, (msg) =>
      handleSocketMessage(JSON.parse(msg.body)),
    );

    console.log('방 내 개인 오류 메세지 구독 시작');
    const subscription2 = stompClient.current.subscribe(
      `/user/queue/errors/${roomId}`,
      (message) => {
        const errorData = JSON.parse(message.body);
        console.error('게임 오류:', errorData.message);
        setBattleInfo(errorData.message);
      },
    );

    return () => {
      if (stompClient.current?.connected) {
        console.log('방 구독 해제');
        subscription1.unsubscribe();
        console.log('방 내 개인 오류 메세지 구독 해제');
        subscription2.unsubscribe();
      }
    };
  }, [isConnected, roomId]);

  // 게임 이벤트 전송
  const sendGameEvent = useCallback((type: string, extraMessage: string | null = null, data: unknown = null) => {
    if (stompClient?.current?.connected && roomId) {
      console.log('sending:', type);
      stompClient.current.send(
        `/publish/${roomId}`,
        JSON.stringify({ type, message: extraMessage, data }),
      );
    }
  }, [roomId, stompClient]);

  // 웹소켓 메세지 처리
  const handleSocketMessage = (payload: { type: string; message: string; data: Record<string, unknown> | null }) => {
    console.log('게임 메세지 수신:', payload);

    switch (payload.type) {
      case 'RESPONSE_READY_CHANGE': {
        setBattleInfo(payload.message);
        if (payload.data) {
          const { userId, isReady: ready } = payload.data as { userId: string; isReady: boolean };
          setParticipantList((prev) =>
            prev.map((p) => (p.userId === userId ? { ...p, ready } : p)),
          );
        }
        break;
      }

      case 'RESPONSE_BATTLE_START': {
        setBattleInfo('게임 시작!');
        const startData = payload.data as {
          currentScores: GameScores;
          attackerId: string;
          currentTurn: number;
          currentRound: number;
        };
        setGameState({
          phase: 'playing',
          attackerId: startData.attackerId,
          currentTurn: startData.currentTurn,
          currentRound: startData.currentRound,
          currentScores: startData.currentScores,
          winnerId: null,
          finalScores: null,
          message: payload.message,
        });
        break;
      }

      case 'RESPONSE_TURN_SWAP': {
        const swapData = payload.data as {
          currentScores: GameScores;
          attackerId: string;
          currentTurn: number;
          currentRound: number;
        };
        setBattleInfo(payload.message);
        setGameState((prev) => ({
          ...prev,
          attackerId: swapData.attackerId,
          currentTurn: swapData.currentTurn,
          currentRound: swapData.currentRound,
          currentScores: swapData.currentScores,
          message: payload.message,
        }));
        break;
      }

      case 'RESPONSE_ROUND_END': {
        const roundData = payload.data as {
          currentScores: GameScores;
          attackerId: string;
          currentTurn: number;
          currentRound: number;
        };
        setBattleInfo(payload.message);
        setGameState((prev) => ({
          ...prev,
          attackerId: roundData.attackerId,
          currentTurn: roundData.currentTurn,
          currentRound: roundData.currentRound,
          currentScores: roundData.currentScores,
          message: payload.message,
        }));
        break;
      }

      case 'RESPONSE_BATTLE_END': {
        const endData = payload.data as {
          winnerId: string;
          finalScores: GameScores;
          finalTurn: number;
          finalRound: number;
        };
        setBattleInfo(payload.message);
        setGameState((prev) => ({
          ...prev,
          phase: 'ended',
          winnerId: endData.winnerId,
          finalScores: endData.finalScores,
          message: payload.message,
        }));
        break;
      }

      case 'RESPONSE_PARTICIPANT_JOINED': {
        if (payload.data) {
          const { userId, nickname } = payload.data as { userId: string; nickname: string };
          setParticipantList((prev) => {
            if (prev.some((p) => p.userId === userId)) return prev;
            return [...prev, { userId, nickname, ready: false, host: false }];
          });
          setBattleInfo(payload.message);
        }
        break;
      }

      case 'RESPONSE_PARTICIPANT_LEFT': {
        if (payload.data) {
          const { leftUserId } = payload.data as { leftUserId: string };
          setParticipantList((prev) => prev.filter((p) => p.userId !== leftUserId));
        }
        setBattleInfo(payload.message);
        break;
      }

      case 'RESPONSE_HOST_CHANGED': {
        if (payload.data) {
          const { nextHostId } = payload.data as { prevHostId: string; nextHostId: string };
          setParticipantList((prev) =>
            prev.map((p) => ({ ...p, host: p.userId === nextHostId })),
          );
        }
        setBattleInfo(payload.message);
        break;
      }

      case 'RESPONSE_ROOM_DESTROYED': {
        alert(payload.message);
        leaveSession();
        break;
      }

      default:
        console.log('알 수 없는 메세지:', payload);
        break;
    }
  };

  // 세션 퇴장
  const leaveSession = () => {
    if (session.current) {
      session.current.disconnect();
    }
    setPublisher(null);
    setSubscribers([]);
    navigate('/');
  };

  // 준비 토글
  const handleReadyToggle = () => {
    const next = !isReady;
    setIsReady(next);
    sendGameEvent('REQUEST_READY_CHANGE', null, { isReady: next });
  };

  // 연결 중 화면
  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-white">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-white mb-4" />
        <h4>실시간 게임 서버에 연결 중입니다...</h4>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1200px] mx-auto py-6 px-4 text-white">
      {/* 방 정보 */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold">
          {roomName} <span className="text-gray-400 text-base">(ID: {roomId})</span>
        </h2>
        {gameState.phase === 'playing' && (
          <p className="text-sm text-gray-300 mt-1">
            라운드 {gameState.currentRound} / 턴 {gameState.currentTurn}
          </p>
        )}
      </div>

      {/* 알림 메세지 */}
      {battleInfo && (
        <div className="bg-blue-900/50 border border-blue-500/30 text-center py-3 px-4 rounded-lg mb-6 text-lg">
          {battleInfo}
        </div>
      )}

      {/* 비디오 영역 */}
      <div className="flex flex-wrap justify-center gap-4 mb-8">
        {publisher && <VideoElement streamManager={publisher} />}
        {subscribers.map((sub) => (
          <VideoElement
            key={sub.stream.connection.connectionId}
            streamManager={sub}
          />
        ))}
      </div>

      {/* 점수 표시 (게임 중) */}
      {gameState.phase === 'playing' && (
        <div className="flex justify-center gap-6 mb-6">
          {Object.entries(gameState.currentScores).map(([uid, score]) => {
            const participant = participantList.find((p) => p.userId === uid);
            const isAttacker = uid === gameState.attackerId;
            return (
              <div
                key={uid}
                className={`px-4 py-2 rounded-lg text-center ${
                  isAttacker ? 'bg-red-900/50 border border-red-500/50' : 'bg-green-900/50 border border-green-500/50'
                }`}
              >
                <p className="text-sm text-gray-300">{participant?.nickname || uid.slice(0, 8)}</p>
                <p className="text-xl font-bold">{score as number}점</p>
                <p className="text-xs mt-1">{isAttacker ? '공격' : '수비'}</p>
              </div>
            );
          })}
        </div>
      )}

      {/* 컨트롤 버튼 */}
      <div className="flex flex-wrap justify-center gap-3">
        {/* 대기 상태 - 준비 버튼 */}
        {gameState.phase === 'waiting' && (
          <button
            className={`px-6 py-3 rounded-lg font-bold transition-all ${
              isReady
                ? 'bg-[#00ff88] text-black border-2 border-[#00ff88]'
                : 'bg-transparent text-[#00ff88] border-2 border-[#00ff88] hover:bg-[#00ff88]/10'
            }`}
            onClick={handleReadyToggle}
          >
            {isReady ? '준비 완료' : '준비하기'}
          </button>
        )}

        {/* 게임 중 - 게임 컨트롤 버튼 */}
        {gameState.phase === 'playing' && (
          <>
            <button
              className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 text-white rounded-lg font-bold transition-colors"
              onClick={() => sendGameEvent('REQUEST_TURN_SWAP')}
            >
              턴 넘기기
            </button>
            <button
              className="px-6 py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-bold transition-colors"
              onClick={() => sendGameEvent('REQUEST_LAUGHED')}
            >
              웃었음
            </button>
            <button
              className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold transition-colors"
              onClick={() => sendGameEvent('REQUEST_SURRENDER')}
            >
              기권
            </button>
          </>
        )}

        {/* 게임 종료 */}
        {gameState.phase === 'ended' && (
          <div className="text-center">
            <p className="text-xl mb-4">{gameState.message}</p>
            {gameState.finalScores && (
              <div className="flex justify-center gap-4 mb-4">
                {Object.entries(gameState.finalScores).map(([uid, score]) => {
                  const participant = participantList.find((p) => p.userId === uid);
                  const isWinner = uid === gameState.winnerId;
                  return (
                    <div
                      key={uid}
                      className={`px-4 py-2 rounded-lg ${
                        isWinner ? 'bg-yellow-600/50 border border-yellow-400' : 'bg-gray-700/50 border border-gray-500'
                      }`}
                    >
                      <p className="text-sm">{participant?.nickname || uid.slice(0, 8)}</p>
                      <p className="text-lg font-bold">{score as number}점</p>
                      {isWinner && <p className="text-yellow-400 text-xs">승리</p>}
                    </div>
                  );
                })}
              </div>
            )}
            <button
              className="px-6 py-3 bg-white text-black rounded-lg font-bold hover:bg-gray-200 transition-colors"
              onClick={leaveSession}
            >
              나가기
            </button>
          </div>
        )}

        {/* 나가기 버튼 (항상 표시) */}
        {gameState.phase !== 'ended' && (
          <button
            className="px-6 py-3 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-bold transition-colors"
            onClick={leaveSession}
          >
            나가기
          </button>
        )}
      </div>
    </div>
  );
}
