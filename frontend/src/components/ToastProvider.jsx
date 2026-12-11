import { useCallback, useRef, useState } from "react"
import { ToastContext } from "./toast.context"
import "./toast.scss"

const DURATION_MS = 4000

const ToastProvider = ({ children }) => {
    const [ toasts, setToasts ] = useState([])
    const nextId = useRef(0)

    const dismiss = useCallback((id) => {
        setToasts(list => list.filter(t => t.id !== id))
    }, [])

    const toast = useCallback((message, type = "info") => {
        const id = nextId.current++
        setToasts(list => [ ...list.slice(-2), { id, message, type } ])
        setTimeout(() => dismiss(id), DURATION_MS)
    }, [ dismiss ])

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div className="toast-stack" role="status" aria-live="polite">
                {toasts.map(t => (
                    <div key={t.id} className={`toast toast--${t.type}`}>
                        <span>{t.message}</span>
                        <button className="toast__close" onClick={() => dismiss(t.id)} aria-label="Dismiss">&times;</button>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    )
}

export default ToastProvider
