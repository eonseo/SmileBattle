import { userStore } from "../../stores/userStore"

function Login({ onClose }: { onClose: () => void }) {
  const { accessToken, kakaoLogin } = userStore()

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center">
      <div className="relative bg-zinc-800 w-96 p-6 rounded-lg">
        
        <button
          className="absolute top-3 right-3 text-white"
          onClick={onClose}
        >
          ✕
        </button>

        <div className="text-center">
          <p className="text-gray-400">
            친구들과 즐기는 웃음 배틀
          </p>
          <h2 className="text-xl font-bold text-white mb-6">
            웃지마 게임
          </h2>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => {
              kakaoLogin()
              onClose()
              console.log(accessToken)
            }}
            className="bg-yellow-400 py-2 rounded">
            카카오 로그인
          </button>
          <button
            onClick={() => {}}
            className="bg-green-500 py-2 rounded text-white">
            네이버 로그인
          </button>
          <button
            onClick={() => {}}
            className="bg-white py-2 rounded">
            구글 로그인
          </button>
        </div>
      </div>
    </div>
  )
}

export default Login
