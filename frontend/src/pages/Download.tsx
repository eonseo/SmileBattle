import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface FAQ {
    question: string;
    answer: string;
}

const faqs: FAQ[] = [
    {
        question: '왜 데스크톱 앱을 만들었나요?',
        answer: '웹 브라우저에서는 화면 녹화를 막을 수 없어요. 하지만 데스크톱 앱에서는 시스템 레벨에서 화면 캡쳐와 녹화를 차단할 수 있어서, 여러분의 표정이 인터넷에 유출되는 걸 막아줘요.',
    },
    {
        question: '어떻게 화면 녹화를 막나요?',
        answer: '일렉트론(Electron) 기술을 사용해서, 배틀 중에는 화면 녹화 프로그램이 검은 화면만 캡쳐하도록 처리해요. OBS, 반디캠 등 대부분의 녹화 프로그램에서 작동해요.',
    },
    {
        question: '웹이랑 뭐가 다른가요?',
        answer: '기능은 완전히 동일해요! 다만 화면 보호 기능이 추가되어서, 더 안심하고 배틀할 수 있어요.',
    },
    {
        question: '설치하면 무거워지지 않나요?',
        answer: '앱 용량은 약 100MB 정도이고, 메모리도 크롬 탭 하나 정도만 사용해요. 컴퓨터에 부담 없이 사용할 수 있어요.',
    },
];

function Download() {
    const navigate = useNavigate();
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    const toggleFaq = (index: number) => {
        setOpenIndex(openIndex === index ? null : index);
    };

    const handleDownload = () => {
        // TODO: 실제 다운로드 URL로 변경
        window.open('https://github.com/your-repo/releases/latest', '_blank');
    };

    return (
        <div className="min-h-screen bg-[#0f0f0f] text-white">
            {/* 히어로 섹션 */}
            <section className="relative overflow-hidden px-6 py-20 md:py-32">
                {/* 배경 그라데이션 */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
                    <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-purple-600/15 rounded-full blur-3xl" />
                </div>

                <div className="relative z-10 max-w-3xl mx-auto text-center">
                    {/* 뱃지 */}
                    <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full text-sm mb-8">
                        <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                        <span className="text-gray-300">화면 녹화 차단 기능 탑재</span>
                    </div>

                    {/* 타이틀 */}
                    <h1 className="text-4xl md:text-5xl font-bold mb-6 leading-tight tracking-tight">
                        표정 배틀,<br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                            더 안전하게
                        </span>
                    </h1>

                    <p className="text-lg text-gray-400 mb-10 leading-relaxed">
                        데스크톱 앱에서는 화면 녹화가 차단돼요<br />
                        이제 녹화 걱정 없이 마음껏 웃으세요
                    </p>

                    {/* 다운로드 버튼 */}
                    <button
                        onClick={handleDownload}
                        className="group bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-semibold px-8 py-4 rounded-2xl text-lg transition-all duration-200 shadow-lg shadow-indigo-500/25"
                    >
                        <span className="flex items-center gap-3">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Windows용 다운로드
                        </span>
                    </button>

                    <p className="text-sm text-gray-500 mt-4">
                        macOS 버전은 준비 중이에요
                    </p>
                </div>
            </section>

            {/* FAQ 섹션 */}
            <section className="px-6 py-16 md:py-24">
                <div className="max-w-2xl mx-auto">
                    <h2 className="text-2xl md:text-3xl font-bold text-center mb-12">
                        자주 묻는 질문
                    </h2>

                    <div className="space-y-4">
                        {faqs.map((faq, index) => (
                            <div
                                key={index}
                                className="bg-white/5 rounded-2xl overflow-hidden transition-all duration-200"
                            >
                                <button
                                    onClick={() => toggleFaq(index)}
                                    className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                                >
                                    <span className="font-medium text-lg">{faq.question}</span>
                                    <svg
                                        className={`w-5 h-5 text-gray-400 transition-transform duration-200 ${openIndex === index ? 'rotate-180' : ''}`}
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                    </svg>
                                </button>
                                <div
                                    className={`px-6 overflow-hidden transition-all duration-200 ${openIndex === index ? 'pb-5 max-h-40' : 'max-h-0'}`}
                                >
                                    <p className="text-gray-400 leading-relaxed">
                                        {faq.answer}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* CTA 섹션 */}
            <section className="px-6 py-16 border-t border-white/10">
                <div className="max-w-xl mx-auto text-center">
                    <h3 className="text-xl font-bold mb-4">
                        웹으로 먼저 체험해보세요
                    </h3>
                    <p className="text-gray-400 mb-6">
                        데스크톱 앱과 동일한 기능을 웹에서도 사용할 수 있어요
                    </p>
                    <button
                        onClick={() => navigate('/')}
                        className="bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3 rounded-xl transition-colors"
                    >
                        웹으로 시작하기
                    </button>
                </div>
            </section>
        </div>
    );
}

export default Download;
