import { Outlet } from "react-router-dom"
import Navigation from "../Navigation"
import Footer from "../Footer"

function MainLayout() {
    return (
        <div className="min-h-screen">
            <Navigation />
            <div className="w-full px-[clamp(16px,3vw,48px)] pt-[clamp(12px,2vh,24px)] pb-[clamp(12px,2vh,24px)] min-h-[calc(100vh-64px)] md:h-[calc(100vh-64px)]">
                <Outlet />
            </div>
            <Footer />
        </div>
    )
}


export default MainLayout
