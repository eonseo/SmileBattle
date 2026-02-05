import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';

const Countdown: React.FC = () => {
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const [count, setCount] = useState<number>(3);
  const [isGameStart, setIsGameStart] = useState<boolean>(false);

  // 랜덤 TIP 리스트
  const tips = [
    "바다에 소를 데려가면 안되는 이유는? (수영해소)",
    "세상에서 가장 무서운 전화기는? (무서워폰)",
    "매칭 대기 중에는 매너를 지켜주세요!",
    "상대방의 얼굴을 보며 환하게 웃어보세요."
  ];

  // 컴포넌트가 마운트될 때 딱 한 번 랜덤하게 팁을 선택합니다.
  const [randomTip] = useState(() => tips[Math.floor(Math.random() * tips.length)]);

  useEffect(() => {
    if (count > 0) {
      const timer = setTimeout(() => setCount(count - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setIsGameStart(true);
      const finishTimer = setTimeout(() => {
        navigate(`/battle/${roomId}`, { state: location.state });
      }, 1500); // 1.5초간 "게임 시작!" 노출
      return () => clearTimeout(finishTimer);
    }
  }, [count, navigate, roomId, location.state]);

  return (
    <div className="fixed inset-0 bg-black z-[2000] flex flex-col items-center justify-center animate-[fadeIn_0.5s_ease-out]">
      {/* 별도 파일 수정 없이 애니메이션을 구현하기 위한 스타일 태그 */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes bounce-updown {
          0% { transform: translateY(60px); opacity: 0; }
          60% { transform: translateY(-20px); opacity: 1; }
          100% { transform: translateY(0); opacity: 1; }
        }
        @keyframes pulse-scale {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.1); opacity: 0.9; }
        }
        @keyframes fadeIn {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
      `}} />

      {/* 중앙 카운트다운 영역 */}
      <div className="flex-1 flex items-center justify-center">
        <h1 
          key={isGameStart ? "start" : count} // key를 변경하여 숫자가 바뀔 때마다 애니메이션 재실행
          className={`text-white font-bold transition-all duration-300 ${
            isGameStart
              ? 'text-[clamp(4rem,8vw,10rem)] text-[#00ff88] animate-[pulse-scale_1s_ease-in-out_infinite]'
              : 'text-[clamp(12rem,15vw,28rem)] animate-[bounce-updown_0.5s_ease-out]'
          }`}
        >
          {isGameStart ? "게임 시작!" : count}
        </h1>
      </div>

      {/* 하단 TIP 영역 */}
      <div className="pb-32 px-10 text-center animate-[fadeIn_1s_ease-in]">
        <p className="text-white text-[clamp(1.25rem,2vw,2.5rem)] font-medium tracking-tight">
          <span className="opacity-60 font-bold">TIP : </span>
          <span className="opacity-90">{randomTip}</span>
        </p>
      </div>
    </div>
  );
};

export default Countdown;