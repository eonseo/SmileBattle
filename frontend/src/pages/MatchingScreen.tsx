import React, { useState, useEffect } from 'react';
import { FaUserCircle, FaSignal, FaArrowRight } from 'react-icons/fa';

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
  isReady 
}) => {
  return (
    <div 
      className={`
        flex-1 rounded-2xl p-8 min-h-[450px] flex flex-col relative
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
            <h2 className="text-2xl font-medium m-0 text-white mb-8">
              {nickname}
            </h2>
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
  const [myData, setMyData] = useState<PlayerData>({
    nickname: '닉네임',
    wins: 12,
    losses: 5
  });

  const [opponentData, setOpponentData] = useState<PlayerData>({
    nickname: '닉네임',
    wins: 8,
    losses: 10
  });

  const [isMyReady, setIsMyReady] = useState<boolean>(false);
  const [isOpponentReady, setIsOpponentReady] = useState<boolean>(false);

  // 양쪽 모두 준비 완료 감지
  useEffect(() => {
    if (isMyReady && isOpponentReady) {
      console.log("Both players ready! Starting game in 3 seconds...");
      
      const timer = setTimeout(() => {
        handleGameStart();
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isMyReady, isOpponentReady]);

  const handleReady = () => {
    setIsMyReady((prev) => !prev);
    console.log("My ready status:", !isMyReady);
    // socket.emit('ready', { ready: !isMyReady });
  };

  // WebSocket으로 상대방 준비 상태 수신 (예시)
  // useEffect(() => {
  //   socket.on('opponent_ready', (data) => {
  //     setIsOpponentReady(data.ready);
  //   });
  //   return () => socket.off('opponent_ready');
  // }, []);

  // 테스트용: 상대방 준비 상태 토글
  const handleOpponentReadyTest = () => {
    setIsOpponentReady((prev) => !prev);
    console.log("Opponent ready status (test):", !isOpponentReady);
  };

  const handleGameStart = () => {
    console.log("Game starting!");
    // navigate('/game');
  };

  const handleNextMatch = () => {
    console.log("Finding next match...");
    setIsMyReady(false);
    setIsOpponentReady(false);
    // socket.emit('next_match');
  };

  return (
    <>
      {/* 플레이어 화면 + 컨트롤 섹션 */}
      <div className="w-full max-w-[1400px] mb-16">
        {/* 플레이어 화면 컨테이너 */}
        <div className="flex flex-col lg:flex-row gap-6 mb-8">
          {/* 내 화면 */}
          <PlayerScreen 
            nickname={myData.nickname} 
            wins={myData.wins} 
            losses={myData.losses}
            isReady={isMyReady}
          />
          
          {/* 상대 화면 */}
          <PlayerScreen 
            nickname={opponentData.nickname} 
            wins={opponentData.wins} 
            losses={opponentData.losses} 
            isOpponent={true}
            isReady={isOpponentReady}
          />
        </div>

        {/* 컨트롤 바 - 캠 레이아웃 바로 아래 배치 */}
        <div className="relative flex items-center justify-center gap-4">
          {/* 좌측: 테스트용 버튼 (필요 없으면 제거) */}
          <div className="hidden lg:flex absolute left-0">
            <button 
              className="py-2 px-4 bg-neutral-600 border-none rounded cursor-pointer text-white hover:bg-neutral-500 transition-colors"
              onClick={handleOpponentReadyTest}
            >
              [테스트] 상대 준비
            </button>
          </div>

          {/* 중앙: READY 버튼 */}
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

          {/* 우측: 다음 매칭 */}
          <div className="hidden lg:flex absolute right-0">
            <button 
              className="bg-neutral-200 text-black border-none py-2.5 px-5 text-sm rounded-lg cursor-pointer flex items-center transition-all hover:bg-neutral-300"
              onClick={handleNextMatch}
            >
              다음 매칭 <FaArrowRight className="ml-2" />
            </button>
          </div>
        </div>

        {/* 모바일용 버튼 정렬 */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3 lg:hidden">
          <button 
            className="py-2 px-4 bg-neutral-600 border-none rounded cursor-pointer text-white hover:bg-neutral-500 transition-colors"
            onClick={handleOpponentReadyTest}
          >
            [테스트] 상대 준비
          </button>
          <button 
            className="bg-neutral-200 text-black border-none py-2.5 px-5 text-sm rounded-lg cursor-pointer flex items-center transition-all hover:bg-neutral-300"
            onClick={handleNextMatch}
          >
            다음 매칭 <FaArrowRight className="ml-2" />
          </button>
        </div>
      </div>

      {/* 양쪽 모두 준비 완료 시 카운트다운 표시 */}
      {isMyReady && isOpponentReady && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000] animate-fadeIn">
          <h1 className="text-[#00ff88] text-7xl animate-pulse">
            게임 시작!
          </h1>
        </div>
      )}
    </>
  );
};

export default MatchingScreen;
