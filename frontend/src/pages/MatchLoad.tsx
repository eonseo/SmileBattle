import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const MatchLoad: React.FC = () => {
  const [seconds, setSeconds] = useState<number>(0);
  const navigate = useNavigate();

  // 5초 후에 매칭 화면으로 이동
  useEffect(() => {
    const timer = setTimeout(() => {
      navigate('/matching-screen');
    }, 5000);

    // 컴포넌트 언마운트 시 타이머 클리어
    return () => clearTimeout(timer);
  }, [navigate]);

  // 경과 시간 표시용
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleCancel = () => {
    navigate('/'); // 메인 페이지 또는 이전 페이지로 이동
  };

  const formatTime = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-black text-white font-sans p-4">
      {/* 타이머 영역 */}
      <div className="text-7xl font-black mb-24 tracking-widest tabular-nums">
        {formatTime(seconds)}
      </div>

      {/* 로딩 원 영역 */}
      <div className="relative w-40 h-40 mb-20">
        {/* 가이드 배경 고리 (24px 두께) */}
        <div className="absolute inset-0 border-[24px] border-white/5 rounded-full" />
        
        {/* 커스텀 스타일이 적용된 스피너 */}
        <div className="mono-spinner" />
      </div>

      {/* TIP 영역 */}
      <div className="max-w-xl w-full text-center space-y-3 mb-12 bg-white/5 p-10 rounded-[2.5rem] backdrop-blur-md border border-white/10 px-14">
        <p className="text-2xl">
          <span className="font-bold text-green-500">TIP:</span> 웃기는 방법을 모르겠다고요?
        </p>
        <p className="text-xl text-white/90 leading-relaxed">
          과일 성대모사를 해보는 건 어때요?
        </p>
      </div>

      {/* 매칭 취소 버튼 */}
      <button 
        className="px-6 py-2.5 bg-white text-black rounded-full font-semibold hover:bg-gray-200 transition-all hover:scale-105 active:scale-95 flex items-center gap-2 text-sm"
        onClick={handleCancel}
      >
        <span className="text-base font-light">✕</span>
        <span>매칭 취소</span>
      </button>

      {/* CSS-in-JS 스타일 (글로벌 CSS에 추가 권장) */}
      <style>{`
        .mono-spinner {
          position: relative;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: conic-gradient(
            from 0deg, 
            rgba(255, 255, 255, 1) 0%, 
            rgba(156, 163, 175, 0.5) 50%, 
            transparent 100%
          );
          -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 24px), black 0);
          mask: radial-gradient(farthest-side, transparent calc(100% - 24px), black 0);
          animation: spin 1.2s linear infinite;
        }

        .mono-spinner::after {
          content: "";
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 24px;
          height: 24px;
          background: #fff;
          border-radius: 50%;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default MatchLoad;