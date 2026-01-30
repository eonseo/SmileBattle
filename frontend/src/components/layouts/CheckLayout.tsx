import { Outlet } from "react-router-dom"
import VideoPreview from "../VideoPreview"

function CheckLayout() {
    return (
        <>
            {/* 왼쪽: 화상 카메라 */}
            <VideoPreview />

            {/* 오른쪽: Random 또는 Room 컴포넌트 */}
            <Outlet />
        </>
    )
}


export default CheckLayout