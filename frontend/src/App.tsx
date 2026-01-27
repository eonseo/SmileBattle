import { Outlet } from 'react-router-dom'
import Login from './components/auth/Login'
import Nickname from './components/auth/SignupNickname'
import { useModalRouter } from './hooks/useModalRouter'
import SignupProfile from './components/auth/SignupProfile'
import SignupTerms from './components/auth/SignupTerms'
import SignupSuccess from './components/auth/SignupSuccess'

function App() {
  const { modal } = useModalRouter()

  return (
    <div className="bg-black min-h-screen flex flex-col">

      <Outlet />

      {/* 로그인 모달 */}
      {modal === 'login' && (
        <div className='fixed inset-0 bg-black/40 flex items-center justify-center'>
          <Login />
        </div>
      )}

      {/* 회원가입 닉네임 설정 모달 */}
      {modal === 'signup-nickname' && (
        <div className='fixed inset-0 bg-black/40 flex items-center justify-center'>
          <Nickname />
        </div>
      )}

      {/* 회원가입 프로필 이미지 설정 모달 */}
      {modal === 'signup-profile' && (
        <div className='fixed inset-0 bg-black/40 flex items-center justify-center'>
          <SignupProfile />
        </div>
      )}

      {/* 회원가입 약관 동의 모달 */}
      {modal === 'signup-terms' && (
        <div className='fixed inset-0 bg-black/40 flex items-center justify-center'>
          <SignupTerms />
        </div>
      )}

      {/* 회원가입 성공 모달 */}
      {modal === 'signup-success' && (
        <div className='fixed inset-0 bg-black/40 flex items-center justify-center'>
          <SignupSuccess />
        </div>
      )}
    </div>
  )
}

export default App
