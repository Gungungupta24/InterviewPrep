import { Outlet } from "react-router"
import Navbar from "./Navbar"

/** Shell for signed-in pages: navbar on top, page below. */
const AppLayout = () => (
    <>
        <Navbar />
        <Outlet />
    </>
)

export default AppLayout
