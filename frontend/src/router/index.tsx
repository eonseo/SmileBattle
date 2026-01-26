import { createBrowserRouter } from 'react-router-dom';
import App from '../App';
import Random from '../pages/Random';
import Room from '../pages/Room';
import NotFound from '../pages/NotFound';
import PageLayout from '../components/layouts/PageLayout';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <NotFound />,
    children: [
      {
        element: <PageLayout />,
        children: [
          { index: true, element: <Random /> },
          { path: 'room', element: <Room /> },
        ],
      },
    ],
  },
]);

export const pageRoutes = [
  { path: '/', element: <Random /> },
  { path: '/room', element: <Room /> },
]
