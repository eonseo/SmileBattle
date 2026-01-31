import React, { useState, useEffect, useRef } from 'react';

const BattleGame = () => {
  const [gameState, setGameState] = useState({
    isMyTurn: false,
    turnType: 'wait', // 'wait', 'attack', 'defense'
    timeRemaining: 60,
    isConnected: false,
    showCountdown: false,
    countdownNumber: 3,
  });

  const [showQuitModal, setShowQuitModal] = useState(false);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // 카메라 초기화
  useEffect(() => {
    initCamera();
    return () => {
      // 컴포넌트 언마운트 시 스트림 정리
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track: MediaStreamTrack) => track.stop());
      }
      if (timerIntervalRef.current) {
        window.clearInterval(timerIntervalRef.current);
      }
    };
  }, []);

  const initCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: true
      });

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localStreamRef.current = stream;
      }

      setGameState(prev => ({ ...prev, isConnected: true }));

      // 3초 후 게임 시작
      setTimeout(() => {
        startNewTurn('attack', true);
      }, 3000);
    } catch (error) {
      console.error('카메라 접근 오류:', error);
      alert('카메라 접근 권한이 필요합니다.');
    }
  };

  // 새 턴 시작 (카운트다운과 함께)
  const startNewTurn = (type: string, isMyTurn: boolean) => {
    // 카운트다운 표시
    setGameState(prev => ({
      ...prev,
      showCountdown: true,
      countdownNumber: 3,
      turnType: type,
      isMyTurn: isMyTurn,
      timeRemaining: 60
    }));

    // 카운트다운 애니메이션
    let count = 3;
    const countdownInterval = window.setInterval(() => {
      count--;
      if (count === 0) {
        window.clearInterval(countdownInterval);
        setGameState(prev => ({
          ...prev,
          showCountdown: false
        }));
        startTimer();
      } else {
        setGameState(prev => ({
          ...prev,
          countdownNumber: count
        }));
      }
    }, 1000);
  };

  // 타이머 시작
  const startTimer = () => {
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
    }

    timerIntervalRef.current = window.setInterval(() => {
      setGameState(prev => {
        const newTime = prev.timeRemaining - 1;

        if (newTime <= 0) {
          if (timerIntervalRef.current) {
            window.clearInterval(timerIntervalRef.current);
          }
          // 시간 종료 시 턴 전환
          setTimeout(() => {
            switchTurn();
          }, 500);
          return { ...prev, timeRemaining: 0 };
        }

        return { ...prev, timeRemaining: newTime };
      });
    }, 1000);
  };

  // 턴 전환
  const switchTurn = () => {
    // 타이머 정리
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
    }

    setGameState(prev => {
      // 현재가 attack이면 다음은 defense, 현재가 defense면 다음은 attack
      // (BE가 없어도 로컬 상태에서 반대로 뒤집어줌)
      const nextType = prev.turnType === 'attack' ? 'defense' : 'attack';
      const nextIsMyTurn = !prev.isMyTurn;

      // 새 턴 시작 (항상 60초로 리셋)
      setTimeout(() => {
        startNewTurn(nextType, nextIsMyTurn);
      }, 100);

      return {
        ...prev,
        timeRemaining: 0
      };
    });
  };

  // 턴 넘기기 버튼
  const handleEndTurn = () => {
    if (gameState.isMyTurn && gameState.timeRemaining > 0) {
      if (timerIntervalRef.current) {
        window.clearInterval(timerIntervalRef.current);
      }
      switchTurn();
    }
  };

  // 게임 종료
  const handleQuit = () => {
    if (timerIntervalRef.current) {
      window.clearInterval(timerIntervalRef.current);
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track: MediaStreamTrack) => track.stop());
    }
    alert('게임이 종료되었습니다.');
  };

  const getTurnText = () => {
    if (!gameState.isConnected) return '연결 중...';
    if (gameState.showCountdown) return '준비';

    // 내 턴일 때 = 공격 / 내 턴이 아닐 때 = 방어
    if (gameState.isMyTurn) return '공격';
    return '방어';
  };

  const getGameInfo = () => {
    if (!gameState.isConnected) return '상대를 기다리는 중...';
    if (gameState.showCountdown) return '곧 시작됩니다!';

    if (gameState.isMyTurn) {
      return '공격 차례입니다! 상대를 제압하세요!';
    } else {
      return '방어 차례입니다! 공격을 막아내세요!';
    }
  };

  /**
   * [수정된 핵심 로직 1] 내 비디오 테두리
   * - 내 턴(공격) -> 빨간색 (Active)
   * - 상대 턴(방어) -> 초록색 (Safe/Defense)
   */
  const getMyVideoBorderStyle = () => {
    if (gameState.showCountdown) return '';

    if (gameState.isMyTurn) {
      // 내가 공격: 빨강
      return 'shadow-[0_0_0_4px_#ff4444]';
    } else {
      // 내가 방어(상대가 공격): 초록
      return 'shadow-[0_0_0_4px_#44ff44]';
    }
  };

  /**
   * [수정된 핵심 로직 2] 상대 비디오 테두리
   * - 내 턴(상대가 방어) -> 초록색 (Target)
   * - 상대 턴(상대가 공격) -> 빨간색 (Danger)
   */
  const getOpponentVideoBorderStyle = () => {
    if (gameState.showCountdown) return '';

    if (gameState.isMyTurn) {
      // 내가 공격 중이므로, 상대는 방어 상태: 초록
      return 'shadow-[0_0_0_4px_#44ff44]';
    } else {
      // 상대가 공격 중(내 턴 아님): 빨강
      return 'shadow-[0_0_0_4px_#ff4444]';
    }
  };

  const getTurnIndicatorStyle = () => {
    if (gameState.showCountdown) return 'border-gray-600 text-gray-600';

    // 턴 주인에 따라 색상 변경
    return gameState.isMyTurn
      ? 'border-red-500 text-red-500'   // 내 공격 턴
      : 'border-green-500 text-green-500'; // 내 방어 턴
  };

  return (
    <div className="bg-black text-white min-h-screen font-sans">
      <div className="flex justify-center items-center px-10 py-10 gap-8 min-h-[calc(100vh-200px)]">
        {/* 내 비디오 */}
        <div className={`relative w-[600px] h-[450px] rounded-3xl overflow-hidden transition-all duration-300 ${getMyVideoBorderStyle()}`}
          style={{ background: 'linear-gradient(45deg, #2a2a2a 25%, #3a3a3a 25%, #3a3a3a 50%, #2a2a2a 50%, #2a2a2a 75%, #3a3a3a 75%, #3a3a3a)', backgroundSize: '40px 40px' }}>
          <video
            ref={localVideoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-cover scale-x-[-1]"
          />
          <div className="absolute bottom-5 left-5 w-12 h-12 bg-white rounded-xl flex items-center justify-center cursor-pointer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6 text-black">
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path>
              <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
              <line x1="12" y1="19" x2="12" y2="23"></line>
              <line x1="8" y1="23" x2="16" y2="23"></line>
            </svg>
          </div>
          <div className="absolute top-5 right-5 flex gap-1">
            <div className="w-1 h-2 bg-white rounded-sm"></div>
            <div className="w-1 h-3 bg-white rounded-sm"></div>
            <div className="w-1 h-4 bg-white rounded-sm"></div>
          </div>
        </div>

        {/* 중앙 점수 섹션 */}
        <div className="text-center min-w-[200px]">
          <div className="text-7xl font-bold mb-2">{gameState.timeRemaining}</div>
          <div className={`inline-block px-6 py-2 rounded-full text-lg font-bold border-2 transition-colors duration-300 ${getTurnIndicatorStyle()}`}>
            {getTurnText()}
          </div>
          <div className="text-sm text-gray-500 mt-2">남은 시간: {gameState.timeRemaining}초</div>
          <div className="text-lg font-bold mt-5 h-10 flex items-center justify-center">
            {getGameInfo()}
          </div>
        </div>

        {/* 상대 비디오 */}
        <div className={`relative w-[600px] h-[450px] rounded-3xl overflow-hidden transition-all duration-300 ${getOpponentVideoBorderStyle()}`}
          style={{ background: 'linear-gradient(45deg, #2a2a2a 25%, #3a3a3a 25%, #3a3a3a 50%, #2a2a2a 50%, #2a2a2a 75%, #3a3a3a 75%, #3a3a3a)', backgroundSize: '40px 40px' }}>
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 flex items-center justify-center text-gray-600 text-lg">
            <h3>상대방 영상 연결 대기...</h3>
          </div>
          <div className="absolute top-5 right-5 flex gap-1">
            <div className="w-1 h-2 bg-white rounded-sm"></div>
            <div className="w-1 h-3 bg-white rounded-sm"></div>
            <div className="w-1 h-4 bg-white rounded-sm"></div>
          </div>
        </div>
      </div>

      {/* 하단 컨트롤 */}
      <div className="fixed bottom-10 left-1/2 -translate-x-1/2 flex gap-5 z-[100]">
        <button
          onClick={() => setShowQuitModal(true)}
          className="px-6 py-3 bg-red-500 hover:bg-red-600 rounded-lg text-white text-sm font-bold flex items-center gap-2 transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"></circle>
            <path d="M9 9h6v6H9z"></path>
          </svg>
          게임 종료
        </button>
        <button
          onClick={handleEndTurn}
          disabled={!gameState.isMyTurn || gameState.timeRemaining <= 0}
          className={`px-6 py-3 rounded-lg text-sm font-bold transition-colors ${gameState.isMyTurn && gameState.timeRemaining > 0
            ? 'bg-green-500 hover:bg-green-600 text-black'
            : 'bg-gray-600 text-white opacity-50 cursor-not-allowed'
            }`}
        >
          턴 넘기기
        </button>
      </div>

      {/* 게임 종료 모달 */}
      {showQuitModal && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowQuitModal(false);
          }}
        >
          <div className="bg-[#1a1a1a] p-10 rounded-3xl text-center max-w-md">
            <div className="text-2xl font-bold mb-4">게임을 종료하시겠습니까?</div>
            <div className="text-gray-400 mb-8 leading-relaxed">
              게임을 종료하면 이번 매칭에서 패배하게 됩니다.<br />
              정말 종료하시겠습니까?
            </div>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => setShowQuitModal(false)}
                className="px-8 py-3 bg-[#333] hover:bg-[#444] text-white rounded-lg font-bold transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleQuit}
                className="px-8 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg font-bold transition-colors"
              >
                종료하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 카운트다운 모달 */}
      {gameState.showCountdown && (
        <div className="fixed inset-0 bg-black/90 flex flex-col items-center justify-center z-[2000]">
          <div className="text-[120px] font-bold text-white animate-pulse">
            {gameState.countdownNumber === 0 ? '시작!' : gameState.countdownNumber}
          </div>
          <div className="text-3xl text-gray-400 mt-5">
            {gameState.isMyTurn
              ? '공격 차례입니다!'
              : '상대방의 공격입니다!'}
          </div>
        </div>
      )}
    </div>
  );
};

export default BattleGame;