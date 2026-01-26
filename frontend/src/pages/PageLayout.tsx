import { Outlet } from "react-router-dom"
import VideoPreview from "../components/VideoPreview"

function PageLayout() {
    return (
        <div className='flex justify-center gap-6 p-6'>
            {/* 왼쪽: 화상 카메라 */}
            <VideoPreview />

            {/* 오른쪽: Random 또는 Room 컴포넌트 */}
            <Outlet />
        </div>
    )
}


export default PageLayout