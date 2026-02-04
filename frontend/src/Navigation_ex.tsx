import { Link, useLocation, useNavigate } from "react-router-dom";
import wootjimaLogo from "../assets/brand/wootjima-logo.png.png";
import { useModalRouter } from "../hooks/useModalRouter";
import { userStore } from "../stores/userStore";
import { useEffect, useRef, useState } from "react";
import { api } from "../lib/axios";

function Navigation() {
  const { openModal } = useModalRouter();
  const { nickname, profileImage, accessToken, logout } = userStore();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const roomIdMatch = location.pathname.match(/\/room\/matching\/(\d+)/);
  const currentRoomId = roomIdMatch ? roomIdMatch[1] : null;

  const handleExitAndNavigate = async (e: React.MouseEvent, to: string) => {
    // 배틀 중일 때만 API 호출 (현재 경로에 'battle' 혹은 'room'이 포함되어 있고 roomId가 있을 때)
    if (
      currentRoomId &&
        location.pathname.includes("/room/matching")
    ) {
      e.preventDefault(); // 일단 링크의 기본 이동을 막음

      try {
        // 저장해두신 지침대로 api(axios 인스턴스) 사용
        await api.post(`/room/${currentRoomId}/exit`);
        console.log(`퇴장 성공: ${currentRoomId}`);
      } catch (error) {
        console.error("퇴장 API 실패:", error);
      }
    }

    // API 호출 후(혹은 해당사항 없을 때) 목적지로 이동
    navigate(to);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };

    if (showProfileMenu) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [showProfileMenu]);

  const handleProfileEdit = () => {
    setShowProfileMenu(false);
    openModal("profile-page");
  };

  const handleLogout = async () => {
    setShowProfileMenu(false);
    try {
      await api.post("/auth/logout");
    } catch (error) {
      console.error("로그아웃 API 실패:", error);
    }
    logout();
  };

  return (
    <nav className="bg-black border-b border-gray-800">
      <div className="w-full px-[clamp(16px,3vw,48px)]">
        <div className="flex h-[clamp(56px,6vh,80px)] items-center justify-between">
          <div className="flex items-center gap-[clamp(12px,2vw,28px)]">
            <div className="flex items-center gap-[clamp(6px,1vw,14px)]">
              <img
                src={wootjimaLogo}
                alt="웃지마 로고"
                className="w-[clamp(28px,2.5vw,44px)] h-[clamp(28px,2.5vw,44px)] rounded-lg object-cover"
              />
              <span
                className="text-[#00FF88] text-[clamp(14px,1.6vw,22px)] font-bold"
                style={{
                  fontFamily: "SBAggroB, sans-serif",
                  letterSpacing: "-0.2em",
                }}
              >
                ㅇㅈㅁ
              </span>
            </div>

            <div className="flex gap-[clamp(12px,1.8vw,28px)]">
              <Link
                to="/"
                onClick={(e) => handleExitAndNavigate(e, '/')}
                className={`text-[clamp(12px,1.1vw,16px)] font-medium transition-colors ${
                  location.pathname === "/"
                    ? "text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Random
              </Link>
              <Link
                to="/room"
                onClick={(e) => handleExitAndNavigate(e, '/room')}
                className={`text-[clamp(12px,1.1vw,16px)] font-medium transition-colors ${
                  location.pathname === "/room"
                    ? "text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Room
              </Link>
            </div>
          </div>

          {accessToken ? (
            <div className="relative" ref={menuRef}>
              <button
                className="w-[clamp(28px,2.5vw,44px)] h-[clamp(28px,2.5vw,44px)] bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-600 transition-colors overflow-hidden"
                onClick={() => setShowProfileMenu(!showProfileMenu)}
              >
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="프로필"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg
                    className="w-[clamp(16px,1.4vw,22px)] h-[clamp(16px,1.4vw,22px)] text-white"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </button>

              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-black border border-white rounded-xl shadow-lg overflow-hidden z-50">
                  <div className="flex justify-center pt-5 pb-3">
                    <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center overflow-hidden">
                      {profileImage ? (
                        <img
                          src={profileImage}
                          alt="프로필"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <svg
                          className="w-9 h-9 text-white"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </div>

                  <div className="text-center pb-4">
                    <p className="text-white text-sm font-medium">{nickname}</p>
                  </div>

                  <div className="border-t border-white"></div>

                  <div className="py-2">
                    <button
                      onClick={handleProfileEdit}
                      className="w-full px-4 py-2.5 text-center text-white text-sm hover:bg-white/5 transition-colors flex items-center justify-center gap-2"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                        />
                      </svg>
                      프로필 설정
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2.5 text-center text-white text-sm hover:bg-white/5 transition-colors flex items-center justify-center gap-2"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      로그아웃
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => openModal("login")}
              className="px-[clamp(12px,1.6vw,20px)] py-[clamp(6px,0.9vw,12px)] bg-white text-black rounded-full text-[clamp(11px,1vw,15px)] font-medium hover:bg-gray-100 transition-colors"
            >
              로그인
            </button>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navigation;
