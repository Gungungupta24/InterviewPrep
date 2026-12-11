import { Link, NavLink, useNavigate } from "react-router"
import { useAuth } from "../features/auth/hooks/useAuth"
import { useToast } from "./toast.context"
import "./navbar.scss"

const Navbar = () => {
    const { user, handleLogout } = useAuth()
    const toast = useToast()
    const navigate = useNavigate()

    const onLogout = async () => {
        const error = await handleLogout()
        if (error) {
            toast(error, "error")
            return
        }
        navigate("/login")
    }

    return (
        <header className="navbar">
            <Link to="/" className="navbar__brand">
                Interview<span className="highlight">Prep</span>
            </Link>

            <nav className="navbar__actions">
                <NavLink to="/" end className="navbar__link">New plan</NavLink>
                {user && (
                    <span className="navbar__user" title={user.email}>
                        <span className="navbar__avatar" aria-hidden="true">
                            {user.username?.[ 0 ]?.toUpperCase() || "?"}
                        </span>
                        <span className="navbar__username">{user.username}</span>
                    </span>
                )}
                <button className="navbar__logout" onClick={onLogout}>Log out</button>
            </nav>
        </header>
    )
}

export default Navbar
