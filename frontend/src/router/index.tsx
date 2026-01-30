import { createBrowserRouter } from 'react-router-dom';
import App from '../App';
import Random from '../pages/Random';
import Room from '../pages/Room';
import NotFound from '../pages/NotFound';
import MainLayout from '../components/layouts/MainLayout';
import OAuthCallback from '../pages/oauth/OAuthCallback';
import MatchLoad from '../pages/MatchLoad';
import MatchingScreen from '../pages/MatchingScreen';
import CheckLayout from '../components/layouts/CheckLayout';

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
            element: <CheckLayout />,
            children: [
              { index: true, element: <Random /> },
              { path: 'room', element: <Room /> },
            ]
          },
          { path: 'match-load', element: <MatchLoad /> },
          { path: 'matching-screen', element: <MatchingScreen /> },
        ],
      },
    ],
  },
  // OAuth 콜백 라우트 (Layout 없이)
  {
    path: '/oauth2/callback/kakao',
    element: <OAuthCallback provider="KAKAO" />,
  },
  {
    path: '/oauth2/callback/naver',
    element: <OAuthCallback provider="NAVER" />,
  },
  {
    path: '/oauth2/callback/google',
    element: <OAuthCallback provider="GOOGLE" />,
  },
]);