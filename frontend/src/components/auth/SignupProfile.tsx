// components/SignupProfileModal.tsx
import { useState, useEffect } from 'react'
import { signupStore } from '../../stores/signupStore'
import { useModalRouter } from '../../hooks/useModalRouter'

function SignupProfile() {
    const {
        nickname,
        isNicknameComplete,
        profileImage,
        setProfileImage,
        completeProfile
    } = signupStore()
    const { openModal, closeModal } = useModalRouter()
    const [preview, setPreview] = useState<string | null>(null)
    const [fileError, setFileError] = useState(false)

    // 권한 검증
    useEffect(() => {
        if (!isNicknameComplete) {
            openModal('signup-nickname')
        }
    }, [isNicknameComplete, openModal])

    // 미리보기 복원
    useEffect(() => {
        if (profileImage && !preview) {
            const reader = new FileReader()
            reader.onloadend = () => {
                setPreview(reader.result as string)
            }
            reader.readAsDataURL(profileImage)
        }
    }, [profileImage, preview])

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']

            if (!allowedTypes.includes(file.type)) {
                setFileError(true)
                e.target.value = ''
                return
            }

            setFileError(false)
            setProfileImage(file)

            const reader = new FileReader()
            reader.onloadend = () => {
                setPreview(reader.result as string)
            }
            reader.readAsDataURL(file)
        }
    }

    const handleNext = () => {
        completeProfile()
        openModal('signup-terms')
    }

    const handleSkip = () => {
        setProfileImage(null)
        setPreview(null)
        completeProfile()
        openModal('signup-terms')
    }

    if (!isNicknameComplete) return null

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
            <div className="relative bg-[#2b2b2b] w-[90vw] max-w-96 h-[600px] rounded-3xl flex flex-col p-8">

                <button
                    className="absolute top-6 right-6 text-white text-2xl"
                    onClick={closeModal}
                >
                    ✕
                </button>

                {/* 상단 - 안내문구 */}
                <div className="pt-12">
                    <h2 className="text-2xl font-bold text-white mb-2">
                        {nickname}님의 프로필 이미지를
                    </h2>
                    <h2 className="text-2xl font-bold text-white mb-4">
                        등록해주세요.
                    </h2>
                    <p className="text-sm text-gray-400 mb-2">
                        상대를 웃길 수 있는 프로필 사진을 등록하면 더 좋아요!
                    </p>
                    
                    {/* 에러 메시지 고정 높이 */}
                    <div className="h-5">
                        {fileError && (
                            <p className="text-sm text-[#ff6b6b]">
                                jpg, jpeg, png, webp 형식만 사용 가능합니다.
                            </p>
                        )}
                    </div>
                </div>

                {/* 중앙 - 이미지 */}
                <div className="flex-1 flex items-center justify-center">
                    <label className="relative cursor-pointer">
                        <div className="w-32 h-32 rounded-full bg-gray-700 flex items-center justify-center overflow-hidden">
                            {preview ? (
                                <img src={preview} alt="Profile" className="w-full h-full object-cover" />
                            ) : (
                                <svg className="w-16 h-16 text-[#00ff88]" fill="currentColor" viewBox="0 0 20 20">
                                    <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                                </svg>
                            )}
                        </div>
                        
                        {/* 편집 아이콘 */}
                        <div className="absolute bottom-0 right-0 w-10 h-10 bg-[#00ff88] rounded-full flex items-center justify-center border-4 border-[#2b2b2b]">
                            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                            </svg>
                        </div>
                        
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                    </label>
                </div>

                {/* 하단 - 버튼 (고정 높이) */}
                <div className="h-[100px] flex flex-col justify-end gap-2">
                    {profileImage ? (
                        <>
                            <button
                                onClick={handleSkip}
                                className="
                                    w-full
                                    py-3
                                    rounded-full
                                    font-medium
                                    bg-gray-600
                                    text-white
                                    hover:bg-gray-500
                                    transition-colors
                                "
                            >
                                건너뛰기
                            </button>
                            <button
                                onClick={handleNext}
                                className="
                                    w-full
                                    py-3
                                    rounded-full
                                    font-medium
                                    bg-[#00d9a3]
                                    text-white
                                    hover:bg-[#00c090]
                                    transition-colors
                                "
                            >
                                다음
                            </button>
                        </>
                    ) : (
                        <button
                            onClick={handleSkip}
                            className="
                                w-full
                                py-3
                                rounded-full
                                font-medium
                                bg-gray-600
                                text-white
                                hover:bg-gray-500
                                transition-colors
                            "
                        >
                            건너뛰기
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

export default SignupProfile