import { Outlet } from "react-router-dom"
import VideoPreview from "../VideoPreview"
import Navigation from "../Navigation"
import Footer from "../Footer"

function MainLayout() {
    return (
        <>
            <Navigation />
            <div className='flex-1 flex justify-center items-center gap-[2.5vw] px-[2.5vw]'>
                {/* 왼쪽: 화상 카메라 */}
                <VideoPreview />

                {/* 오른쪽: Random 또는 Room 컴포넌트 */}
                <Outlet />
            </div>
            <Footer />
        </>
    )
}


export default MainLayout