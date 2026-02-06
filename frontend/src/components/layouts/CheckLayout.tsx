import { Outlet } from "react-router-dom"
import VideoPreview from "../VideoPreview"

function CheckLayout() {
    return (
        <div className="grid w-full gap-6 md:grid-cols-2 md:items-stretch lg:gap-8">
            {/* 좌측 비디오 확인 - 뷰포트 안에 맞춤 */}
            <div className="w-full">
                <VideoPreview className="w-full aspect-[4/5] max-h-[calc(100dvh-160px)]" />
            </div>

            {/* 우측 Random 혹은 Room 정보 - 비디오와 같은 높이 */}
            <div className="hidden w-full md:flex md:flex-col">
                <Outlet />
            </div>
        </div>
    )
}

export default CheckLayout

