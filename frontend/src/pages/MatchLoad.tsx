import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/axios';

const MatchLoad: React.FC = () => {
  const [seconds, setSeconds] = useState<number>(0);
  const navigate = useNavigate();
  const hasStarted = useRef(false);

  // 매칭 시작 API 호출
  useEffect(() => {
    if (hasStarted.current) return;
    hasStarted.current = true;

    const startMatchmaking = async () => {
      try {
        const res = await api.post('/matchmaking/start');
        console.log('매칭 대기열 진입 성공:', res.data);
      } catch (error) {
        console.error('매칭 시작 실패:', error);
        alert('매칭을 시작할 수 없습니다.');
        navigate('/');
      }
    };

    startMatchmaking();
  }, [navigate]);

  // 경과 시간 표시용
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // 매칭 취소
  const handleCancel = async () => {
    try {
      const res = await api.post('/matchmaking/cancel');
      console.log('매칭 취소 성공:', res.data);
      navigate('/');
    } catch (error) {
      console.error('매칭 취소 실패:', error);
      navigate('/');
    }
  };

  const formatTime = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-black text-white font-sans p-4 overflow-hidden">
      {/* 타이머 영역 */}
      <div className="text-[clamp(3rem,5vw,8rem)] font-black mb-6 tracking-widest tabular-nums">
        {formatTime(seconds)}
      </div>

      {/* 로딩 원 영역 */}
      <div className="relative w-[clamp(7rem,8vw,14rem)] h-[clamp(7rem,8vw,14rem)] mb-6">
        {/* 가이드 배경 고리 (16px 두께) */}
        <div className="absolute inset-0 border-[16px] border-white/5 rounded-full" />

        {/* 커스텀 스타일이 적용된 스피너 */}
        <div className="mono-spinner" />
      </div>

      {/* TIP 영역 */}
      <div className="max-w-3xl w-full text-center space-y-2 mb-6 bg-white/5 p-5 rounded-2xl backdrop-blur-md border border-white/10 px-8">
        <p className="text-[clamp(1.125rem,1.5vw,1.75rem)]">
          <span className="font-bold text-green-500">TIP:</span> 웃기는 방법을 모르겠다고요?
        </p>
        <p className="text-[clamp(1rem,1.2vw,1.5rem)] text-white/90 leading-relaxed">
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
          -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 16px), black 0);
          mask: radial-gradient(farthest-side, transparent calc(100% - 16px), black 0);
          animation: spin 1.2s linear infinite;
        }

        .mono-spinner::after {
          content: "";
          position: absolute;
          top: 0;
          left: 50%;
          transform: translateX(-50%);
          width: 16px;
          height: 16px;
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