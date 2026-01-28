// components/ProfilePage.tsx
import { useState, useEffect } from 'react'
import { userStore } from '../stores/userStore'
import { useModalRouter } from '../hooks/useModalRouter'

function ProfilePage() {
  const { closeModal } = useModalRouter()
  const { nickname: currentNickname, profileImage: currentProfileImage } = userStore()
  
  const [profileImage, setProfileImage] = useState(currentProfileImage || '')
  const [nickname, setNickname] = useState(currentNickname || '')
  const [marketingConsent, setMarketingConsent] = useState(false)
  
  const maxLength = 10
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [nicknameError, setNicknameError] = useState<string | null>(null)
  const [imageError, setImageError] = useState(false)

  const isValid = nickname.trim().length >= 2 && nickname.length <= maxLength
  const hasChanges = 
    nickname !== currentNickname || 
    profileImage !== currentProfileImage

  const handleNicknameChange = (value: string) => {
    const regex = /^[a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ가-힣]*$/
    
    if (!regex.test(value)) {
      setNicknameError('닉네임은 한글, 영어, 숫자만 사용가능합니다.')
      return
    }
    
    setNickname(value)
    setNicknameError(null)
  }

  useEffect(() => {
    if (nickname.length > maxLength) {
      setNicknameError('닉네임은 최대 10자 입니다.')
    } else if (nickname.length > 0 && nicknameError === '닉네임은 최대 10자 입니다.') {
      setNicknameError(null)
    }
  }, [nickname.length, maxLength, nicknameError])

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

      if (!allowedTypes.includes(file.type)) {
        setImageError(true)
        e.target.value = ''
        return
      }

      setImageError(false)
      const reader = new FileReader()
      reader.onloadend = () => {
        setProfileImage(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleSubmit = async () => {
    if (!isValid) return

    setIsSubmitting(true)
    try {
      // API 호출
      // await updateProfile({
      //   nickname,
      //   profileImage,
      //   marketingConsent,
      // })

      // userStore 업데이트
      // updateUserProfile({ nickname, profileImage })
      
      closeModal()
    } catch (error) {
      console.error('프로필 수정 실패:', error)
      setNicknameError('프로필 수정에 실패했습니다.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="relative bg-[#2b2b2b] w-[90vw] max-w-md rounded-3xl flex flex-col p-8 max-h-[90vh] overflow-y-auto">
        
        <button
          className="absolute top-6 right-6 text-white text-2xl hover:text-gray-300 transition-colors"
          onClick={closeModal}
        >
          ✕
        </button>

        {/* 상단 - 제목 */}
        <div className="pt-8 pb-6">
          <h2 className="text-2xl font-bold text-white text-center">
            프로필 수정
          </h2>
        </div>

        {/* 프로필 이미지 */}
        <div className="flex flex-col items-center mb-2">
          <div className="relative">
            <div className="w-24 h-24 bg-gray-700 rounded-full flex items-center justify-center overflow-hidden">
              {profileImage ? (
                <img src={profileImage} alt="프로필" className="w-full h-full object-cover" />
              ) : (
                <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                </svg>
              )}
            </div>
            <label
              htmlFor="profile-upload"
              className="absolute bottom-0 right-0 w-8 h-8 bg-[#00d9a3] rounded-full flex items-center justify-center cursor-pointer hover:bg-[#00c090] transition-colors"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </label>
            <input
              id="profile-upload"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
          </div>
          <p className="text-gray-400 text-sm mt-3">프로필 이미지 변경</p>
        </div>

        {/* 이미지 에러 메시지 - 고정 높이 */}
        <div className="h-5 mb-6 text-center">
          {imageError && (
            <p className="text-sm text-[#ff6b6b]">
              jpg, jpeg, png, webp 형식만 사용 가능합니다.
            </p>
          )}
        </div>

        {/* 닉네임 입력 */}
        <div className="mb-2">
          <label className="block text-white text-sm font-medium mb-2">
            닉네임
          </label>
          <div className="relative">
            <input
              type="text"
              value={nickname}
              onChange={(e) => handleNicknameChange(e.target.value)}
              placeholder="닉네임을 입력해주세요."
              className={`
                w-full 
                bg-transparent 
                border-0 
                border-b-2 
                ${nickname.length > maxLength || nicknameError 
                  ? 'border-[#ff6b6b]' 
                  : 'border-gray-600'}
                pb-2
                text-base
                outline-none
                ${nickname.length > maxLength || nicknameError 
                  ? 'focus:border-[#ff6b6b]' 
                  : 'focus:border-[#00d9a3]'}
                transition-colors
                placeholder:text-gray-500
                text-white
              `}
            />
            <span className={`absolute right-0 bottom-2 text-sm ${
              nickname.length > maxLength ? 'text-[#ff6b6b]' : 'text-gray-500'
            }`}>
              {nickname.length} / {maxLength}
            </span>
          </div>
        </div>

        {/* 닉네임 에러 메시지 - 고정 높이 */}
        <div className="h-5 mb-6">
          {nicknameError && (
            <p className="text-sm text-[#ff6b6b]">
              {nicknameError}
            </p>
          )}
        </div>

        {/* 선택 약관 */}
        <div className="mb-8 space-y-3">
          <label className="block text-white text-sm font-medium mb-3">
            선택 약관
          </label>
          
          <label className="flex items-center gap-3 cursor-pointer group">
            <input
              type="checkbox"
              checked={marketingConsent}
              onChange={(e) => setMarketingConsent(e.target.checked)}
              className="w-5 h-5 rounded border-2 border-gray-600 bg-transparent checked:bg-[#00d9a3] checked:border-[#00d9a3] cursor-pointer"
            />
            <span className="text-white text-sm group-hover:text-gray-300 transition-colors">
              마케팅 정보 수신 동의
            </span>
          </label>
        </div>

        {/* 저장 버튼 */}
        <button
          onClick={handleSubmit}
          disabled={!isValid || !hasChanges || isSubmitting}
          className={`
            w-full
            py-3
            rounded-full
            font-medium
            transition-all
            ${isValid && hasChanges && !isSubmitting
              ? 'bg-[#00d9a3] text-white hover:bg-[#00c090]' 
              : 'bg-gray-600 text-gray-400 cursor-not-allowed'
            }
          `}
        >
          {isSubmitting ? '저장 중...' : '저장'}
        </button>
      </div>
    </div>
  )
}

export default ProfilePage