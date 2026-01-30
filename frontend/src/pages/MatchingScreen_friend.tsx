import React, { useState, useEffect } from 'react';
import { FaUserCircle, FaSignal, FaUserPlus, FaTimes, FaCopy, FaCheck } from 'react-icons/fa';

interface PlayerData {
  nickname: string;
  wins: number;
  losses: number;
}

interface PlayerScreenProps {
  nickname?: string;
  wins?: number;
  losses?: number;
  isHost?: boolean;
  isReady: boolean;
  isEmpty?: boolean;
}

/**
 * 개별 플레이어 카드 컴포넌트
 */
const PlayerScreen: React.FC<PlayerScreenProps> = ({ 
  nickname, 
  wins, 
  losses, 
  isHost = false, 
  isReady, 
  isEmpty = false 
}) => {
  const borderStyle = isEmpty 
    ? 'border-white/10' 
    : isReady 
      ? 'border-[#00ff88]' 
      : 'border-red-600';

  return (
    <div className={`flex-1 rounded-2xl p-8 min-h-[450px] flex flex-col relative border-[3px] ${borderStyle} transition-all duration-300 bg-black`}>
      <div className="flex justify-end mb-5">
        <FaSignal className="text-white text-2xl" />
      </div>
      
      <div className="flex-1 flex flex-col items-center justify-center relative">
        {isEmpty ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-32 h-32 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center">
              <FaUserPlus className="text-white/20 text-5xl" />
            </div>
            <div className="text-white/40 text-xl font-medium animate-pulse">상대방 대기 중...</div>
          </div>
        ) : (
          <>
            <div className={`rounded-full p-8 mb-6 transition-colors duration-300 relative ${isReady ? 'bg-neutral-700' : 'bg-white'}`}>
              <FaUserCircle className={`text-[120px] ${isReady ? 'text-neutral-500' : 'text-black'}`} />
              {isHost && (
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-4xl">👑</div>
              )}
            </div>

            <h2 className="text-2xl font-medium text-white mb-8 tracking-wide">{nickname}</h2>
            
            {/* READY 오버레이 */}
            {isReady && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl">
                <div className="border-[3px] border-[#00ff88] text-[#00ff88] text-3xl font-bold py-3 px-10 rounded-lg bg-black/80 tracking-[4px] shadow-[0_0_15px_rgba(0,255,136,0.5)]">
                  READY
                </div>
              </div>
            )}

            <div className="flex gap-4 mt-auto">
              <div className={`py-2 px-6 rounded-full font-medium transition-colors ${isReady ? 'bg-blue-700/60 text-white/80' : 'bg-blue-600 text-white'}`}>
                Win : {wins}
              </div>
              <div className={`py-2 px-6 rounded-full font-medium transition-colors ${isReady ? 'bg-red-800/60 text-white/80' : 'bg-red-600 text-white'}`}>
                Lose : {losses}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/**
 * 초대 모달 컴포넌트
 */
const InviteModal: React.FC<{ isOpen: boolean; onClose: () => void; roomLink: string }> = ({ 
  isOpen, 
  onClose, 
  roomLink 
}) => {
  const [copied, setCopied] = useState(false);
  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(roomLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[2000] p-4 backdrop-blur-sm">
      <div className="bg-neutral-900 rounded-2xl p-8 max-w-md w-full relative border-[3px] border-[#00ff88] shadow-[0_0_30px_rgba(0,255,136,0.2)]">
        <button onClick={onClose} className="absolute top-4 right-4 text-white/40 hover:text-[#00ff88] transition-colors">
          <FaTimes className="text-2xl" />
        </button>

        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-white mb-2">링크 공유하기</h2>
          <p className="text-white/40 text-sm">함께 웃음 참기 대결을 펼칠 친구를 부르세요!</p>
        </div>

        <div className="bg-black rounded-xl p-4 mb-6 border border-white/10 group hover:border-[#00ff88]/50 transition-colors text-center">
          <p className="text-[#00ff88] text-[10px] mb-2 font-bold uppercase tracking-widest">Room Link</p>
          <p className="text-white text-sm break-all font-mono opacity-80">{roomLink}</p>
        </div>

        <button 
          onClick={handleCopy} 
          className={`w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-3 transition-all transform active:scale-95 ${copied ? 'bg-white text-black' : 'bg-[#00ff88] text-black hover:bg-[#00dd77]'}`}
        >
          {copied ? <FaCheck /> : <FaCopy />}
          {copied ? '복사 완료!' : '링크 복사하기'}
        </button>
      </div>
    </div>
  );
};

/**
 * 메인 룸 매칭 화면
 */
const RoomMatchingScreen: React.FC = () => {
  const [roomId] = useState(() => Math.random().toString(36).substring(2, 10));
  const roomLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/room/${roomId}`;
  
  const [hostData] = useState<PlayerData>({ nickname: 'Gamer_Me (Host)', wins: 12, losses: 4 });
  const [guestData, setGuestData] = useState<PlayerData | null>(null);
  const [isHostReady, setIsHostReady] = useState(false);
  const [isGuestReady, setIsGuestReady] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  // 양쪽 모두 준비 완료 감지
  useEffect(() => {
    if (guestData && isHostReady && isGuestReady) {
      console.log("Both players ready! Starting game in 3 seconds...");
      
      const timer = setTimeout(() => {
        console.log("Game starting!");
        // navigate('/game');
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [isHostReady, isGuestReady, guestData]);

  // 게스트가 나갔을 때 모든 준비 상태 초기화
  useEffect(() => {
    if (!guestData) {
      setIsHostReady(false);
      setIsGuestReady(false);
    }
  }, [guestData]);

  const handleHostReady = () => {
    if (!guestData) return; // 게스트가 없으면 클릭 불가
    setIsHostReady((prev) => !prev);
  };

  const handleGuestJoin = () => {
    setGuestData({ nickname: 'Player_Guest', wins: 5, losses: 8 });
  };

  const handleGuestLeave = () => {
    setGuestData(null);
  };

  const handleGuestReadyTest = () => {
    setIsGuestReady((prev) => !prev);
  };

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center p-6 relative">
        <div className="text-center mb-10">
          <h2 className="text-[#00ff88] font-bold tracking-[0.3em] uppercase text-sm mb-2">Matchmaking Room</h2>
          <p className="text-white/40 font-medium">상대방이 준비되면 대결이 시작됩니다.</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 mb-12 max-w-[1400px] w-full items-stretch">
          <PlayerScreen {...hostData} isHost={true} isReady={isHostReady} />
          <PlayerScreen {...(guestData || {})} isEmpty={!guestData} isReady={isGuestReady} />
        </div>

        <div className="flex gap-6 items-center w-full max-w-[1400px] justify-center relative flex-wrap">
          <button 
            onClick={handleHostReady}
            disabled={!guestData}
            className={`py-5 px-20 text-xl font-bold rounded-xl border-[3px] transition-all transform active:scale-95
              ${guestData 
                ? isHostReady
                  ? 'border-[#00ff88] text-[#00ff88] cursor-pointer hover:bg-[#00ff88]/10'
                  : 'border-[#00ff88] bg-[#00ff88] text-black cursor-pointer hover:bg-[#00dd77]'
                : 'border-white/10 text-white/10 cursor-not-allowed'}`}
          >
            {isHostReady ? '취소' : 'READY'}
          </button>

          <button 
            onClick={() => setIsInviteModalOpen(true)} 
            className="md:absolute md:right-0 bg-white text-black py-4 px-8 rounded-xl flex items-center gap-3 font-bold hover:bg-neutral-200 transition-all transform hover:-translate-y-1"
          >
            <FaUserPlus /> 친구 초대
          </button>
        </div>

        {/* 디버그용 테스트 버튼 (개발 완료 후 제거) */}
        <div className="mt-16 flex gap-4 opacity-20 hover:opacity-100 transition-opacity">
          <button 
            onClick={guestData ? handleGuestLeave : handleGuestJoin}
            className="text-[10px] bg-white/10 px-3 py-1 rounded uppercase tracking-tighter hover:bg-white/20"
          >
            [Debug] {guestData ? 'Kick' : 'Join'}
          </button>
          {guestData && (
            <button 
              onClick={handleGuestReadyTest}
              className="text-[10px] bg-white/10 px-3 py-1 rounded uppercase tracking-tighter hover:bg-white/20"
            >
              [Debug] Guest Ready
            </button>
          )}
        </div>

        {/* 게임 시작 오버레이 */}
        {guestData && isHostReady && isGuestReady && (
          <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-[3000]">
            <h1 className="text-[#00ff88] text-7xl font-bold animate-pulse">
              게임 시작!
            </h1>
          </div>
        )}
      </main>

      <InviteModal 
        isOpen={isInviteModalOpen} 
        onClose={() => setIsInviteModalOpen(false)} 
        roomLink={roomLink} 
      />
    </div>
  );
};

export default RoomMatchingScreen;