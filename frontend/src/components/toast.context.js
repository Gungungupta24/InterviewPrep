import { createContext, useContext } from "react"

export const ToastContext = createContext(null)

/** Returns toast(message, type) where type is "success" | "error" | "info". */
export const useToast = () => {
    const toast = useContext(ToastContext)
    if (!toast) throw new Error("useToast must be used within a ToastProvider")
    return toast
}
