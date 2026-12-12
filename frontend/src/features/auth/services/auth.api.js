import axios from "axios"

const rawBaseURL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

const api = axios.create({
    baseURL: rawBaseURL,
    withCredentials: true
})

// Errors are not caught here: callers read err.response.data.message to show it.

export async function register({ username, email, password }) {
    const response = await api.post('/api/auth/register', { username, email, password })
    return response.data
}

export async function login({ email, password }) {
    const response = await api.post("/api/auth/login", { email, password })
    return response.data
}

export async function logout() {
    const response = await api.get("/api/auth/logout")
    return response.data
}

export async function getMe() {
    const response = await api.get("/api/auth/get-me")
    return response.data
}
