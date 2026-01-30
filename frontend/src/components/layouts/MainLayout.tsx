import { Outlet } from "react-router-dom"
import VideoPreview from "../VideoPreview"
import Navigation from "../Navigation"
import Footer from "../Footer"

function MainLayout() {
    return (
        <>
            <Navigation />
            <div className='flex-1 flex justify-center items-center gap-[2.5vw] px-[2.5vw] pt-10 pb-48'>
                <Outlet />
            </div>
            <Footer />
        </>
    )
}


export default MainLayout
