import { useContext } from "react";
import { AuthContext } from "../auth.context";
import { login, register, logout } from "../services/auth.api";

const errorMessage = (err) => err?.response?.data?.message || "Something went wrong. Please try again."

export const useAuth = () => {
    const { user, setUser, loading } = useContext(AuthContext)

    // Each handler returns null on success, or an error message the UI can show.

    const handleLogin = async ({ email, password }) => {
        try {
            const data = await login({ email, password })
            setUser(data.user)
            return null
        } catch (err) {
            return errorMessage(err)
        }
    }

    const handleRegister = async ({ username, email, password }) => {
        try {
            const data = await register({ username, email, password })
            setUser(data.user)
            return null
        } catch (err) {
            return errorMessage(err)
        }
    }

    const handleLogout = async () => {
        try {
            await logout()
            setUser(null)
            return null
        } catch (err) {
            return errorMessage(err)
        }
    }

    return { user, loading, handleRegister, handleLogin, handleLogout }
}
