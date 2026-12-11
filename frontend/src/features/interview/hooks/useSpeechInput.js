import { useEffect, useRef, useState } from "react"

const SpeechRecognition = typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null

/**
 * Browser speech-to-text (Chrome / Edge / Safari). onText receives each finished phrase.
 * `supported` is false in browsers without the Web Speech API (e.g. Firefox).
 */
export const useSpeechInput = (onText) => {
    const [ listening, setListening ] = useState(false)
    const recognitionRef = useRef(null)
    const onTextRef = useRef(onText)

    useEffect(() => { onTextRef.current = onText }, [ onText ])

    const stop = () => {
        recognitionRef.current?.stop()
        recognitionRef.current = null
        setListening(false)
    }

    const start = () => {
        if (!SpeechRecognition || recognitionRef.current) return
        const recognition = new SpeechRecognition()
        recognition.continuous = true
        recognition.interimResults = false
        recognition.lang = navigator.language || "en-US"
        recognition.onresult = (event) => {
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[ i ].isFinal) onTextRef.current(event.results[ i ][ 0 ].transcript.trim())
            }
        }
        recognition.onend = () => {
            recognitionRef.current = null
            setListening(false)
        }
        recognition.onerror = () => stop()
        recognitionRef.current = recognition
        recognition.start()
        setListening(true)
    }

    useEffect(() => () => recognitionRef.current?.stop(), [])

    return { supported: Boolean(SpeechRecognition), listening, start, stop }
}
