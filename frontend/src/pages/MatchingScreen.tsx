import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate, useParams, useBlocker } from 'react-router-dom';
import { FaUserCircle, FaSignal } from 'react-icons/fa';
import { userStore } from '../stores/userStore';
import { useWebSocket } from '../context/WebsocketContext';
import { api } from '../lib/axios';
import electronIcon from '../assets/electron-icon.png';

interface ParticipantStats {
  totalGames: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  currentWinStreak: number;
}

interface Participant {
  userId: string;
  nickname: string;
  ready: boolean;
  host: boolean;
  stats?: ParticipantStats;
  profileImageUrl?: string | null;
  electron?: boolean;
}

interface LocationState {
  token: string;
  roomName: string;
  participants: Participant[];
}

interface PlayerData {
  nickname: string;
  wins: number;
  losses: number;
  profileImageUrl?: string | null;
}

interface PlayerScreenProps extends PlayerData {
  isOpponent?: boolean;
  stream?: MediaStream | null;
  isReady: boolean;
  electron?: boolean;
}

/**
 * 개별 플레이어 화면 (내 화면 / 상대 화면)
 */
const PlayerScreen: React.FC<PlayerScreenProps> = ({
  nickname,
  wins,
  losses,
  profileImageUrl,
  isOpponent = false,
  stream,
  isReady,
  electron = false
}) => {
  const [showElectronTooltip, setShowElectronTooltip] = useState(false);
  return (
    <div 
      className={`
        flex-1 rounded-2xl p-8 min-h-[45vh] flex flex-col relative
        transition-all duration-300 bg-black border-[3px] border-[#00ff88]
      `}
    >
      {/* 신호 아이콘 */}
      <div className="flex justify-end mb-5">
        <FaSignal 
          className="text-2xl text-white"
        />
      </div>
      
      {/* 비디오 영역 */}
      <div className="flex-1 flex flex-col items-center justify-center relative">
        {stream ? (
          <div className="text-white">Stream Active</div>
        ) : (
          <>
            <div className={`rounded-full p-3 mb-6 transition-colors ${isReady ? 'bg-neutral-700' : 'bg-white'}`}>
              {profileImageUrl ? (
                <img
                  src={profileImageUrl}
                  alt="프로필"
                  className="w-[120px] h-[120px] rounded-full object-cover"
                />
              ) : (
                <FaUserCircle className={`text-[120px] ${isReady ? 'text-neutral-500' : 'text-black'}`} />
              )}
            </div>
            <div className="relative flex flex-col items-center mb-8">
              <div className="flex items-center gap-2">
                {electron && (
                  <div
                    className="relative"
                    onMouseEnter={() => setShowElectronTooltip(true)}
                    onMouseLeave={() => setShowElectronTooltip(false)}
                  >
                    <img src={electronIcon} alt="Electron" className="w-6 h-6" />
                  </div>
                )}
                <h2 className="text-2xl font-medium m-0 text-white">
                  {nickname}
                </h2>
              </div>
              {electron && showElectronTooltip && (
                <div className="absolute top-full mt-2 bg-black/90 text-white text-sm px-3 py-2 rounded-lg whitespace-nowrap z-10 border border-white/20">
                  {nickname}님은 일렉트론 앱을 사용중입니다.
                </div>
              )}
            </div>
          </>
        )}
        
        {/* 준비 완료 오버레이 */}
        {isReady && (
          <div className="absolute inset-0 flex items-center justify-center rounded-2xl">
            <div className="border-[3px] border-[#00ff88] text-[#00ff88] text-3xl font-bold py-3 px-10 rounded-lg bg-black/80 tracking-[4px] shadow-[0_0_15px_rgba(0,255,136,0.5)]">
              READY
            </div>
          </div>
        )}
      </div>

      {/* 전적 영역 */}
      <div className="flex gap-4 justify-center mt-auto">
        <div className={`py-2 px-6 rounded-full font-medium transition-colors ${isReady ? 'bg-blue-700/60 text-white/80' : 'bg-blue-600 text-white'}`}>
          Win : {wins}
        </div>
        <div className={`py-2 px-6 rounded-full font-medium transition-colors ${isReady ? 'bg-red-800/60 text-white/80' : 'bg-red-600 text-white'}`}>
          Lose : {losses}
        </div>
      </div>
    </div>
  );
};

/**
 * 메인 매칭 화면
 */
const MatchingScreen: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();
  const { participants, token, roomName } = (location.state as LocationState) || {};
  const { id: myId, nickname, totalWins, totalLosses, profileImage } = userStore();

  // WebSocket
  const { stompClient, isConnected } = useWebSocket();

  // 상대방 퇴장 모달
  const [showOpponentLeftModal, setShowOpponentLeftModal] = useState(false);

  // exit API 호출 여부 추적: 언마운트 시 STOMP UNSUBSCRIBE 즉시 전송을 방지
  const exitCalledRef = useRef(false);

  // Nav 클릭 시 방 퇴장 처리: exit API 호출 후 네비게이션 진행 (WebSocket 연결 유지)
  const blocker = useBlocker(({ nextLocation }) => {
    if (showOpponentLeftModal) return false;
    if (!userStore.getState().accessToken) return false;
    if (nextLocation.pathname.startsWith('/countdown/')) return false;
    if (nextLocation.pathname.startsWith('/battle/')) return false;
    if (nextLocation.pathname === '/battle-result') return false;
    if (nextLocation.pathname === '/match-load') return false;
    return true;
  });

  useEffect(() => {
    if (blocker.state === 'blocked') {
      exitCalledRef.current = true;
      if (roomId) {
        api.post(`/room/${roomId}/exit`)
          .catch((err) => console.error('퇴장 API 실패:', err))
          .finally(() => blocker.proceed());
      } else {
        blocker.proceed();
      }
    }
  }, [blocker, roomId]);

  // 내 데이터 (userStore에서)
  const myData: PlayerData = {
    nickname: nickname || '나',
    wins: totalWins,
    losses: totalLosses,
    profileImageUrl: profileImage,
  };

  // 참가자 정보 찾기
  const myParticipant = participants?.find(p => p.userId === myId);
  const opponent = participants?.find(p => p.userId !== myId);
  const opponentData: PlayerData = {
    nickname: opponent?.nickname || '상대방',
    wins: opponent?.stats?.totalWins ?? 0,
    losses: opponent?.stats?.totalLosses ?? 0,
    profileImageUrl: opponent?.profileImageUrl ?? null,
  };

  const [isMyReady, setIsMyReady] = useState<boolean>(false);
  const [isOpponentReady, setIsOpponentReady] = useState<boolean>(false);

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

  // WebSocket 메세지 처리
  const handleSocketMessage = useCallback((payload: { type: string; message: string; data: Record<string, unknown> | null }) => {
    console.log('매칭 화면 메세지 수신:', payload);

    switch (payload.type) {
      case 'RESPONSE_READY_CHANGE': {
        if (payload.data) {
          const { userId, isReady: ready } = payload.data as { userId: string; isReady: boolean };
          if (userId === myId) {
            setIsMyReady(ready);
          } else {
            setIsOpponentReady(ready);
          }
        }
        break;
      }
      case 'RESPONSE_BATTLE_START': {
        // 게임 시작 → CountDown으로 이동
        navigate(`/countdown/${roomId}`, {
          state: {
            token,
            roomName,
            participants,
            battleStartData: payload.data,
          },
        });
        break;
      }
      case 'RESPONSE_PARTICIPANT_LEFT': {
        // 상대방 퇴장 모달 표시
        setShowOpponentLeftModal(true);
        break;
      }
      case 'RESPONSE_ROOM_DESTROYED': {
        // 방 파괴 → 상대방 퇴장 모달 표시 (WebSocket 유지)
        setShowOpponentLeftModal(true);
        break;
      }
      default:
        console.log('알 수 없는 메세지:', payload);
        break;
    }
  }, [myId, roomId, token, roomName, participants, navigate]);

  // /topic/${roomId} 구독
  useEffect(() => {
    if (!isConnected || !stompClient?.current?.connected || !roomId) return;

    console.log(`매칭 화면: ${roomId}번 방 구독 시작`);
    let active = true;

    const subscription = stompClient.current.subscribe(`/topic/${roomId}`, (msg) => {
      if (!active) return;
      handleSocketMessage(JSON.parse(msg.body));
    });

    const errorSubscription = stompClient.current.subscribe(
      `/user/queue/errors/${roomId}`,
      (message) => {
        if (!active) return;
        const errorData = JSON.parse(message.body);
        console.error('오류:', errorData.message);
      },
    );

    return () => {
      active = false;
      if (!exitCalledRef.current && stompClient.current?.connected) {
        // 일반 cleanup (의존성 변경 등): 즉시 구독 해지
        subscription.unsubscribe();
        errorSubscription.unsubscribe();
      }
      // exit API로 나가는 경우: STOMP UNSUBSCRIBE를 보내지 않음
      // → 백엔드 이중 퇴장 방지, 구독은 WebSocket 연결 종료 시 자동 정리
    };
  }, [isConnected, roomId, stompClient, handleSocketMessage]);

  // 준비 토글
  const handleReady = () => {
    const next = !isMyReady;
    setIsMyReady(next);
    sendGameEvent('REQUEST_READY_CHANGE', null, { isReady: next });
  };

  // 건너뛰기: exit API 호출 후 재매칭
  const handleSkip = async () => {
    if (roomId) {
      exitCalledRef.current = true;
      try {
        await api.post(`/room/${roomId}/exit`);
      } catch (err) {
        console.error('퇴장 API 실패:', err);
      }
    }
    navigate('/match-load');
  };

  return (
    <>
      {/* 플레이어 화면 + 컨트롤 섹션 */}
      <div className="w-full max-w-[90vw] mb-16">
        {/* 플레이어 화면 컨테이너 */}
        <div className="flex flex-col lg:flex-row gap-6 mb-8">
          {/* 내 화면 */}
          <PlayerScreen
            nickname={myData.nickname}
            wins={myData.wins}
            losses={myData.losses}
            profileImageUrl={myData.profileImageUrl}
            isReady={isMyReady}
            electron={myParticipant?.electron}
          />

          {/* 상대 화면 */}
          <PlayerScreen
            nickname={opponentData.nickname}
            wins={opponentData.wins}
            losses={opponentData.losses}
            profileImageUrl={opponentData.profileImageUrl}
            isOpponent={true}
            isReady={isOpponentReady}
            electron={opponent?.electron}
          />
        </div>

        {/* 컨트롤 바 */}
        <div className="flex items-center justify-center relative">
          <button
            className={`
              py-3.5 px-10 text-lg font-bold rounded-lg cursor-pointer
              transition-all duration-300 hover:scale-105
              ${isMyReady
                ? 'border-[3px] border-[#00ff88] bg-[#00ff88] text-black hover:bg-[#00dd77]'
                : 'border-[3px] border-[#00ff88] bg-transparent text-[#00ff88]'
              }
            `}
            onClick={handleReady}
          >
            {isMyReady ? '취소' : 'READY'}
          </button>
          <button
            onClick={handleSkip}
            className="absolute right-0 py-2.5 px-5 text-sm font-medium rounded-lg border border-gray-600 text-gray-400 hover:text-white hover:border-gray-400 transition-colors"
          >
            건너뛰기 &rarr;
          </button>
        </div>
      </div>

      {/* 양쪽 모두 준비 완료 시 표시 */}
      {isMyReady && isOpponentReady && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000] animate-fadeIn">
          <h1 className="text-[#00ff88] text-7xl animate-pulse">
            게임 시작!
          </h1>
        </div>
      )}

      {/* 상대방 퇴장 모달 */}
      {showOpponentLeftModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000]">
          <div className="bg-[#1a1a1a] p-10 rounded-3xl text-center max-w-md">
            <div className="text-2xl font-bold mb-4">상대방이 나갔습니다</div>
            <div className="text-gray-400 mb-8 leading-relaxed">
              상대방이 매칭을 떠났습니다.<br />
              새로운 상대를 찾아볼까요?
            </div>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => navigate('/')}
                className="px-8 py-3 bg-[#333] hover:bg-[#444] text-white rounded-lg font-bold transition-colors"
              >
                로비로
              </button>
              <button
                onClick={() => navigate('/match-load')}
                className="px-8 py-3 bg-[#00ff88] hover:bg-[#00dd77] text-black rounded-lg font-bold transition-colors"
              >
                재매칭
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MatchingScreen;
