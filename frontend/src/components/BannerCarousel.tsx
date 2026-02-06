import { useState, useEffect } from 'react';

interface BannerSlide {
    id: number;
    gradient: string;
    title: string;
    description: string;
    buttonText?: string;
    buttonLink?: string;
    icon: string;
}

// 토스 스타일 - 깔끔하고 모던한 배너
const bannerSlides: BannerSlide[] = [
    {
        id: 1,
        gradient: 'from-[#6B5CE7] to-[#A855F7]',
        title: '더 안전하게 배틀하세요',
        description: '데스크톱 앱은 화면 녹화를 차단해요',
        buttonText: '무료 다운로드',
        buttonLink: '/download',
        icon: '🔒',
    },
    {
        id: 2,
        gradient: 'from-[#0EA5E9] to-[#06B6D4]',
        title: '승률을 높이는 꿀팁',
        description: '자연스러운 표정이 승리의 비결이에요',
        icon: '💡',
    },
    {
        id: 3,
        gradient: 'from-[#F97316] to-[#EAB308]',
        title: '연승 기록에 도전하세요',
        description: '최고 기록을 갱신하고 랭킹에 올라보세요',
        icon: '🔥',
    },
];

function BannerCarousel() {
    const [currentSlide, setCurrentSlide] = useState(0);

    // 자동 슬라이드 (5초마다)
    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % bannerSlides.length);
        }, 5000);
        return () => clearInterval(timer);
    }, []);

    const goToSlide = (index: number) => {
        setCurrentSlide(index);
    };

    const nextSlide = () => {
        setCurrentSlide((prev) => (prev + 1) % bannerSlides.length);
    };

    const prevSlide = () => {
        setCurrentSlide((prev) => (prev - 1 + bannerSlides.length) % bannerSlides.length);
    };

    const slide = bannerSlides[currentSlide];

    return (
        <div className="relative">
            {/* 배너 컨테이너 - 고정 높이 */}
            <div
                className={`relative overflow-hidden bg-gradient-to-br ${slide.gradient} rounded-2xl h-[160px] transition-all duration-500 ease-out`}
            >
                {/* 배경 패턴 (토스 스타일 - 미니멀한 원형 그라데이션) */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute -right-8 -top-8 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
                    <div className="absolute right-16 bottom-0 w-24 h-24 bg-white/5 rounded-full blur-xl" />
                </div>

                {/* 우측 아이콘 */}
                <div className="absolute right-6 top-1/2 -translate-y-1/2 text-5xl opacity-20">
                    {slide.icon}
                </div>

                {/* 컨텐츠 */}
                <div className="relative z-10 h-full flex flex-col justify-center px-6 py-5">
                    <h3 className="text-white text-lg font-bold mb-1 tracking-tight">
                        {slide.title}
                    </h3>
                    <p className="text-white/80 text-sm mb-3">
                        {slide.description}
                    </p>
                    {slide.buttonText && slide.buttonLink && (
                        <a
                            href={slide.buttonLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 bg-white/95 hover:bg-white text-gray-900 text-xs font-semibold py-2 px-4 rounded-lg transition-all w-fit shadow-sm"
                        >
                            {slide.buttonText}
                            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                        </a>
                    )}
                </div>

                {/* 좌우 네비게이션 */}
                <button
                    onClick={prevSlide}
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-black/10 hover:bg-black/20 rounded-full flex items-center justify-center text-white/80 transition-colors text-sm"
                >
                    ‹
                </button>
                <button
                    onClick={nextSlide}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 bg-black/10 hover:bg-black/20 rounded-full flex items-center justify-center text-white/80 transition-colors text-sm"
                >
                    ›
                </button>

                {/* 하단 인디케이터 */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
                    {bannerSlides.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => goToSlide(index)}
                            className={`h-1 rounded-full transition-all duration-300 ${index === currentSlide
                                ? 'w-5 bg-white'
                                : 'w-1 bg-white/40 hover:bg-white/60'
                                }`}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}

export default BannerCarousel;
