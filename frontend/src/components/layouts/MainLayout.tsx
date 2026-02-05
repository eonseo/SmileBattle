import { Outlet } from "react-router-dom"
import Navigation from "../Navigation"
import Footer from "../Footer"

function MainLayout() {
    return (
        <div className="min-h-dvh flex flex-col">
            <Navigation />
            <div className="flex-1 w-full flex flex-col items-center justify-start px-[clamp(16px,3vw,48px)] py-[clamp(24px,4vh,48px)]">
                <Outlet />
            </div>
            <Footer />
        </div>
    )
}


export default MainLayout
