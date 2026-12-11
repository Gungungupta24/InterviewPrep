import { useEffect, useRef, useState } from "react"
import "../style/modal.scss"

/**
 * Preview of the AI-tailored resume, with Regenerate and Download PDF.
 * The HTML is AI-written, so it renders in a fully sandboxed iframe (no scripts, no same-origin access).
 */
const ResumeModal = ({ interviewId, onClose, previewResume, getResumePdf, downloading }) => {
    const [ html, setHtml ] = useState(null)
    const [ busy, setBusy ] = useState(true)
    const dialogRef = useRef(null)

    const load = async (regenerate) => {
        setBusy(true)
        const result = await previewResume(interviewId, regenerate)
        if (result) setHtml(result)
        setBusy(false)
    }

    // First load: use the cached resume when there is one. previewResume is read
    // through a ref because the parent passes a new function on every render.
    const previewRef = useRef(previewResume)
    useEffect(() => { previewRef.current = previewResume })
    useEffect(() => {
        let cancelled = false
        previewRef.current(interviewId, false).then(result => {
            if (cancelled) return
            if (result) setHtml(result)
            setBusy(false)
        })
        return () => { cancelled = true }
    }, [ interviewId ])

    // Escape closes; lock page scroll while open.
    const onCloseRef = useRef(onClose)
    useEffect(() => { onCloseRef.current = onClose })
    useEffect(() => {
        dialogRef.current?.focus()
        const onKey = (e) => { if (e.key === "Escape") onCloseRef.current() }
        document.addEventListener("keydown", onKey)
        document.body.style.overflow = "hidden"
        return () => {
            document.removeEventListener("keydown", onKey)
            document.body.style.overflow = ""
        }
    }, [])

    return (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
            <div className="modal" role="dialog" aria-modal="true" aria-labelledby="resume-modal-title" tabIndex={-1} ref={dialogRef}>
                <header className="modal__header">
                    <div>
                        <h2 id="resume-modal-title">Tailored Resume</h2>
                        <p className="modal__sub">Written for this job from your resume and profile. Check every detail before you send it.</p>
                    </div>
                    <button className="modal__close" onClick={onClose} aria-label="Close">&times;</button>
                </header>

                <div className="modal__body">
                    {busy && (
                        <div className="modal__loading">
                            <span className="spinner" aria-hidden="true" />
                            <p>{html ? "Writing a new version..." : "Writing your tailored resume... this can take up to a minute the first time."}</p>
                        </div>
                    )}
                    {!busy && !html && (
                        <div className="modal__loading">
                            <p>Could not create the resume.</p>
                            <button className="button primary-button" onClick={() => load(false)}>Try again</button>
                        </div>
                    )}
                    {html && (
                        <iframe
                            className={`resume-frame ${busy ? 'resume-frame--dim' : ''}`}
                            title="Tailored resume preview"
                            sandbox=""
                            srcDoc={html} />
                    )}
                </div>

                <footer className="modal__footer">
                    <button className="modal__secondary" onClick={() => load(true)} disabled={busy || downloading}>
                        Regenerate
                    </button>
                    <button
                        className="button primary-button modal__primary"
                        onClick={() => getResumePdf(interviewId)}
                        disabled={busy || !html || downloading}>
                        {downloading && <span className="spinner spinner--small" aria-hidden="true" />}
                        {downloading ? "Preparing PDF..." : "Download PDF"}
                    </button>
                </footer>
            </div>
        </div>
    )
}

export default ResumeModal
