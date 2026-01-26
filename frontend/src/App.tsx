import { Link, Outlet } from 'react-router-dom'
import Login from './components/auth/Login'
import { useModalRouter } from './hooks/useModalRouter'

function App() {
  const { modal, openModal, closeModal } = useModalRouter()

  return (
    <div className="bg-black">
      <nav className="text-emerald-400 border-b">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex h-16 items-center justify-between">
            <div>
              {/* Logo */}
              <span className="text-xl font-bold">
                웃지마 게임
              </span>

              {/* navigation */}
              <span className="space-x-6">
                <Link to='/'>Random</Link>
                <Link to='/room'>Room</Link>
                
              </span>
            </div>
            <button
                onClick={() => openModal('login')}
            >
                로그인
            </button>
          </div>
        </div>
      </nav>
      
      <Outlet />

      <footer className='flex flex-col justify-center items-center bg-zinc-800 text-white'>
        <h3>SSAFY E207 - 휴면 굴림체</h3>
        <div>
          <a href="">footer에</a>|
          <a href="">넣을</a>|
          <a href="">링크</a>|
          <a href="">추후</a>|
          <a href="">추가</a>
        </div>
        <div>
          <span>footer에</span>|
          <span>넣을</span>|
          <span>정보</span>|
          <span>추후</span>|
          <span>추가</span>
        </div>
        <div>
          <p>저작권 정보</p>
        </div>
      </footer>

      {modal === 'login' && (
        <div className='fixed inset-0 bg-black/40 flex items-center justify-center'>
          <Login onClose={closeModal} />
        </div>
      )}
    </div>
  )
}

export default App
