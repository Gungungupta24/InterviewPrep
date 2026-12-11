import { useEffect, useState } from "react"

// The API gives no real progress, so the steps advance on a timer that roughly
// matches a typical ~30s generation. The last step stays active until it finishes.
const STEPS = [
    { label: "Reading your resume and profile", at: 0 },
    { label: "Analyzing the job description", at: 4000 },
    { label: "Finding skill gaps", at: 10000 },
    { label: "Writing interview questions and answers", at: 16000 },
    { label: "Building your 7-day preparation plan", at: 24000 },
]

const GeneratingScreen = () => {
    const [ active, setActive ] = useState(0)

    useEffect(() => {
        const timers = STEPS.slice(1).map((step, i) =>
            setTimeout(() => setActive(i + 1), step.at))
        return () => timers.forEach(clearTimeout)
    }, [])

    return (
        <main className="generating" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <h1>Creating your interview plan</h1>
            <p className="generating__hint">This usually takes about 30 seconds. Please keep this tab open.</p>
            <ol className="generating__steps">
                {STEPS.map((step, i) => (
                    <li
                        key={step.label}
                        className={`generating__step ${i < active ? 'is-done' : i === active ? 'is-active' : ''}`}>
                        <span className="generating__marker" aria-hidden="true">{i < active ? "✓" : i + 1}</span>
                        {step.label}
                    </li>
                ))}
            </ol>
        </main>
    )
}

export default GeneratingScreen
