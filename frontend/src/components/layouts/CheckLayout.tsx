import { Outlet } from "react-router-dom"
import VideoPreview from "../VideoPreview"

function CheckLayout() {
    return (
        <div className="grid w-full gap-8 md:grid-cols-2 md:items-stretch md:h-full 2xl:gap-12">
            {/* ?쇱そ: ?붿긽 移대찓??*/}
            <div className="w-full">
                <VideoPreview className="w-full aspect-[5/4] md:aspect-[4/3]" />
            </div>

            {/* ?ㅻⅨ履? Random ?먮뒗 Room 而댄룷?뚰듃 */}
            <div className="hidden w-full md:flex">
                <Outlet />
            </div>
        </div>
    )
}

export default CheckLayout
