import { createBrowserRouter } from 'react-router-dom';
import App from '../App';
import Random from '../pages/Random';
import Room from '../pages/Room';
import NotFound from '../pages/NotFound';
import MainLayout from '../components/layouts/MainLayout';
import OAuthCallback from '../pages/oauth/OAuthCallback';
import MatchLoad from '../pages/MatchLoad';
import MatchingScreen from '../pages/MatchingScreen';
import MatchingScreenFriend from '../pages/MatchingScreen_friend';
import Countdown from '../pages/CountDown';
import CheckLayout from '../components/layouts/CheckLayout';
import WebsocketLayout from '../components/layouts/WebsocketLayout';
import BattleGame from '../pages/battleScreen1';
import BattleResult from '../pages/battleResult';
import RoomInvite from '../pages/RoomInvite';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <NotFound />,
    children: [
      {
        element: <MainLayout />,
        children: [
          {
            // 웹소켓을 최상위로
            element: <WebsocketLayout />,
            children: [
              {
                // 카메라 프리뷰가 필요한 페이지만
                element: <CheckLayout />,
                children: [
                  { index: true, element: <Random /> },
                  { path: 'room', element: <Room /> },
                ]
              },
              // 카메라 프리뷰 없이 웹소켓만 필요한 페이지
              { path: 'match-load', element: <MatchLoad /> },
              { path: 'room/invite', element: <RoomInvite /> },
              { path: 'matching-screen/:roomId', element: <MatchingScreen /> },
              { path: 'room/matching/:roomId', element: <MatchingScreenFriend /> },
              { path: 'countdown/:roomId', element: <Countdown /> },
              { path: 'battle/:roomId', element: <BattleGame /> },
              { path: 'battle-result', element: <BattleResult /> },
            ],
          },
        ],
      },
    ],
  },
  // OAuth 콜백
  { path: '/oauth2/callback/kakao', element: <OAuthCallback provider="KAKAO" /> },
  { path: '/oauth2/callback/naver', element: <OAuthCallback provider="NAVER" /> },
  { path: '/oauth2/callback/google', element: <OAuthCallback provider="GOOGLE" /> },
]);
