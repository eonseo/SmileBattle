import { Outlet } from "react-router-dom"
import VideoPreview from "../VideoPreview"

function CheckLayout() {
    return (
        <>
            {/* 왼쪽: 화상 카메라 */}
            <VideoPreview className="w-[92vw] max-w-[600px] aspect-[5/4] md:w-[52vw]" />

            {/* 오른쪽: Random 또는 Room 컴포넌트 */}
            <div className="hidden md:block">
                <Outlet />
            </div>
        </>
    )
}


export default CheckLayout
