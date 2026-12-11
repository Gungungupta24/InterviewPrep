import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useInterview } from '../hooks/useInterview.js'
import { useSpeechInput } from '../hooks/useSpeechInput.js'
import '../style/mock.scss'

const MAX_ANSWER = 5000

const shuffle = (list) => {
    const copy = [ ...list ]
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ copy[ i ], copy[ j ] ] = [ copy[ j ], copy[ i ] ]
    }
    return copy
}

/**
 * One list of every practice question: the report's own questions plus the generated bank.
 * Item: { key, source: 'report' | 'bank', type, index?, id?, question, intention, answer, practiced }
 */
const buildPool = (report, bank) => {
    const practicedKeys = report.progress?.practicedQuestions || []
    const fromReport = (type) => report[ `${type}Questions` ].map((q, index) => ({
        key: `${type}-${index}`, source: 'report', type, index,
        question: q.question, intention: q.intention, answer: q.answer,
        practiced: practicedKeys.includes(`${type}-${index}`)
    }))
    const fromBank = (bank || []).map(q => ({
        key: `bank-${q._id}`, source: 'bank', type: q.type, id: q._id,
        question: q.question, intention: q.intention, answer: q.answer,
        practiced: q.practiced
    }))
    return [ ...fromReport('technical'), ...fromReport('behavioral'), ...fromBank ]
}

const candidatesFor = (pool, mode, includePracticed) => pool.filter(q =>
    (mode === 'mixed' || q.type === mode) && (includePracticed || !q.practiced))

/** Unpracticed questions first; mixed rounds alternate technical / behavioral like a real interview. */
const buildQueue = (candidates, mode, count) => {
    const fresh = (list) => [ ...shuffle(list.filter(q => !q.practiced)), ...shuffle(list.filter(q => q.practiced)) ]
    let ordered
    if (mode === 'mixed') {
        const t = fresh(candidates.filter(q => q.type === 'technical'))
        const b = fresh(candidates.filter(q => q.type === 'behavioral'))
        ordered = []
        while (t.length || b.length) {
            if (t.length) ordered.push(t.shift())
            if (b.length) ordered.push(b.shift())
        }
    } else {
        ordered = fresh(candidates)
    }
    return count === 'all' ? ordered : ordered.slice(0, count)
}

const scoreClass = (score) => score >= 8 ? 'score--high' : score >= 5 ? 'score--mid' : 'score--low'

// ── Setup ─────────────────────────────────────────────────────────────────────
const Setup = ({ pool, bankLoading, generatingBank, onGenerate, onStart }) => {
    const [ mode, setMode ] = useState('mixed')
    const [ count, setCount ] = useState(5)
    const [ includePracticed, setIncludePracticed ] = useState(false)

    const unpracticed = (type) => pool.filter(q => !q.practiced && (type === 'mixed' || q.type === type)).length
    const total = (type) => pool.filter(q => type === 'mixed' || q.type === type).length

    const modes = [
        { id: 'mixed', label: 'Mixed', detail: 'Technical and behavioral, alternating' },
        { id: 'technical', label: 'Technical' },
        { id: 'behavioral', label: 'Behavioral' },
    ]

    const available = candidatesFor(pool, mode, includePracticed).length
    const needsNewBatch = available === 0 && !includePracticed
    const busy = bankLoading || generatingBank

    return (
        <div className='mock-card'>
            <h1>Mock Interview</h1>
            <p className='mock-card__sub'>
                Answer one question at a time, by typing or speaking, and get instant AI feedback.
                Questions you answer are marked as practiced, so each round brings questions you haven't done yet.
            </p>

            <div className='mock-bank'>
                <div className='mock-bank__stats'>
                    <strong>{bankLoading ? '...' : unpracticed('mixed')}</strong> unpracticed
                    <span className='mock-bank__dot' aria-hidden='true'>&middot;</span>
                    {bankLoading ? '...' : total('mixed')} total questions
                </div>
                <button className='mock-bank__new' onClick={onGenerate} disabled={busy}>
                    {generatingBank && <span className='spinner spinner--small' aria-hidden='true' />}
                    {generatingBank ? 'Generating 15-20 questions...' : 'New Questions'}
                </button>
            </div>

            <fieldset className='mock-options'>
                <legend>Question type</legend>
                {modes.map(m => (
                    <label key={m.id} className={`mock-option ${mode === m.id ? 'is-selected' : ''}`}>
                        <input type='radio' name='mode' value={m.id} checked={mode === m.id} onChange={() => setMode(m.id)} />
                        <span className='mock-option__label'>{m.label}</span>
                        <span className='mock-option__detail'>
                            {m.detail || `${bankLoading ? '...' : unpracticed(m.id)} unpracticed of ${bankLoading ? '...' : total(m.id)}`}
                        </span>
                    </label>
                ))}
            </fieldset>

            <fieldset className='mock-options mock-options--inline'>
                <legend>Number of questions</legend>
                {[ 3, 5, 'all' ].map(c => (
                    <label key={c} className={`mock-chip ${count === c ? 'is-selected' : ''}`}>
                        <input type='radio' name='count' checked={count === c} onChange={() => setCount(c)} />
                        {c === 'all' ? 'All' : c}
                    </label>
                ))}
            </fieldset>

            <label className='mock-toggle'>
                <input type='checkbox' checked={includePracticed} onChange={(e) => setIncludePracticed(e.target.checked)} />
                Also include questions I've already practiced
            </label>

            {needsNewBatch && !busy && (
                <p className='mock-bank__note'>
                    You've practiced every {mode === 'mixed' ? '' : `${mode} `}question. Starting will generate a new set of 15-20 questions.
                </p>
            )}

            <button
                className='button primary-button mock-card__start'
                onClick={() => onStart({ mode, count, includePracticed })}
                disabled={busy}>
                {needsNewBatch ? 'Generate questions & start' : 'Start interview'}
            </button>
        </div>
    )
}

// ── One question ──────────────────────────────────────────────────────────────
const QuestionStep = ({ item, position, total, evaluate, onPracticed, onDone }) => {
    const [ answer, setAnswer ] = useState('')
    const [ result, setResult ] = useState(null)
    const [ submitting, setSubmitting ] = useState(false)
    const [ showModel, setShowModel ] = useState(false)

    const speech = useSpeechInput((text) =>
        setAnswer(prev => (prev ? `${prev} ${text}` : text).slice(0, MAX_ANSWER)))

    const submit = async () => {
        speech.stop()
        setSubmitting(true)
        const evaluation = await evaluate(item.source === 'bank'
            ? { mockQuestionId: item.id, answer }
            : { questionType: item.type, index: item.index, answer })
        setSubmitting(false)
        if (evaluation) {
            setResult(evaluation)
            onPracticed(item)
        }
    }

    const isLast = position === total

    return (
        <div className='mock-card'>
            <div className='mock-step__meta'>
                <span>Question {position} of {total}</span>
                <span className={`mock-tag mock-tag--${item.type}`}>{item.type}</span>
            </div>
            <div className='mock-step__bar' aria-hidden='true'>
                <span style={{ width: `${((position - 1) + (result ? 1 : 0)) / total * 100}%` }} />
            </div>

            <h2 className='mock-step__question'>{item.question}</h2>

            {!result ? (
                <>
                    <label htmlFor='mock-answer' className='visually-hidden'>Your answer</label>
                    <textarea
                        id='mock-answer'
                        className='mock-step__answer'
                        value={answer}
                        onChange={(e) => setAnswer(e.target.value)}
                        maxLength={MAX_ANSWER}
                        disabled={submitting}
                        placeholder={item.type === 'behavioral'
                            ? 'Answer as you would in the interview. Tip: describe the situation, your task, what you did, and the result.'
                            : 'Answer as you would in the interview. Explain your reasoning, not just the final answer.'} />
                    <div className='mock-step__tools'>
                        {speech.supported ? (
                            <button
                                className={`mock-mic ${speech.listening ? 'is-listening' : ''}`}
                                onClick={speech.listening ? speech.stop : speech.start}
                                disabled={submitting}
                                aria-pressed={speech.listening}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0" /><line x1="12" y1="17" x2="12" y2="22" /></svg>
                                {speech.listening ? 'Stop recording' : 'Speak answer'}
                            </button>
                        ) : <span className='mock-step__hint'>Voice input works in Chrome, Edge and Safari.</span>}
                        <span className='mock-step__count'>{answer.length} / {MAX_ANSWER}</span>
                    </div>
                    <div className='mock-step__actions'>
                        <button className='mock-link' onClick={() => onDone(null)} disabled={submitting}>Skip</button>
                        <button className='button primary-button mock-submit' onClick={submit} disabled={submitting || !answer.trim()}>
                            {submitting && <span className='spinner spinner--small' aria-hidden='true' />}
                            {submitting ? 'Reviewing your answer...' : 'Get feedback'}
                        </button>
                    </div>
                </>
            ) : (
                <div className='mock-feedback' aria-live='polite'>
                    <div className='mock-feedback__head'>
                        <span className={`mock-score ${scoreClass(result.score)}`}>{Math.round(result.score)}<small>/10</small></span>
                        <p>{result.verdict}</p>
                    </div>

                    {result.strengths.length > 0 && (
                        <div className='mock-feedback__block'>
                            <h3 className='mock-feedback__title mock-feedback__title--good'>What worked</h3>
                            <ul>{result.strengths.map((t, i) => <li key={i}>{t}</li>)}</ul>
                        </div>
                    )}
                    {result.improvements.length > 0 && (
                        <div className='mock-feedback__block'>
                            <h3 className='mock-feedback__title mock-feedback__title--improve'>To make it stronger</h3>
                            <ul>{result.improvements.map((t, i) => <li key={i}>{t}</li>)}</ul>
                        </div>
                    )}

                    <details className='mock-feedback__yours'>
                        <summary>Your answer</summary>
                        <p>{answer}</p>
                    </details>

                    <button className='mock-link' onClick={() => setShowModel(s => !s)} aria-expanded={showModel}>
                        {showModel ? 'Hide model answer' : 'Show model answer'}
                    </button>
                    {showModel && <p className='mock-feedback__model'>{item.answer}</p>}

                    <div className='mock-step__actions'>
                        <button className='button primary-button mock-submit' onClick={() => onDone(result)}>
                            {isLast ? 'See summary' : 'Next question'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    )
}

// ── Summary ───────────────────────────────────────────────────────────────────
const Summary = ({ queue, results, interviewId, onRestart }) => {
    const scored = results.filter(Boolean)
    const average = scored.length ? scored.reduce((n, r) => n + r.score, 0) / scored.length : null

    return (
        <div className='mock-card'>
            <h1>Interview complete</h1>
            {average === null ? (
                <p className='mock-card__sub'>No answers were submitted this round. Try again when you're ready.</p>
            ) : (
                <div className='mock-summary__score'>
                    <span className={`mock-score mock-score--large ${scoreClass(average)}`}>{average.toFixed(1)}<small>/10</small></span>
                    <p>Average across {scored.length} answered {scored.length === 1 ? 'question' : 'questions'}</p>
                </div>
            )}

            <ol className='mock-summary__list'>
                {queue.map((item, i) => (
                    <li key={item.key}>
                        <span className='mock-summary__q'>{item.question}</span>
                        {results[ i ]
                            ? <span className={`mock-summary__s ${scoreClass(results[ i ].score)}`}>{Math.round(results[ i ].score)}/10</span>
                            : <span className='mock-summary__s mock-summary__s--skipped'>Skipped</span>}
                    </li>
                ))}
            </ol>

            <div className='mock-step__actions'>
                <Link to={`/interview/${interviewId}`} className='mock-link'>Back to plan</Link>
                <button className='button primary-button mock-submit' onClick={onRestart}>Practice again</button>
            </div>
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────
const MockInterview = () => {
    const { interviewId } = useParams()
    const { report, loading, error, evaluate, loadMockQuestions, createMockQuestions } = useInterview()
    const [ bank, setBank ] = useState(null)
    const [ generatingBank, setGeneratingBank ] = useState(false)
    const [ queue, setQueue ] = useState(null)
    const [ position, setPosition ] = useState(0)
    const [ results, setResults ] = useState([])

    // Stored questions only; the AI is called later, and only when needed.
    useEffect(() => {
        let cancelled = false
        loadMockQuestions(interviewId).then(questions => { if (!cancelled) setBank(questions) })
        return () => { cancelled = true }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ interviewId ])

    if (!loading && !report) {
        return (
            <main className='loading-screen'>
                <h1>{error || "Interview plan not found."}</h1>
                <Link to='/' className='button primary-button'>Back to home</Link>
            </main>
        )
    }

    if (loading || !report) {
        return (
            <main className='loading-screen'>
                <span className='spinner' aria-hidden='true' />
                <h1>Loading your questions...</h1>
            </main>
        )
    }

    const pool = buildPool(report, bank)

    /** One AI call for a new batch. Returns the updated bank, or null. */
    const generateBatch = async () => {
        setGeneratingBank(true)
        const questions = await createMockQuestions(interviewId)
        setGeneratingBank(false)
        if (questions) setBank(questions)
        return questions
    }

    const start = async ({ mode, count, includePracticed }) => {
        let candidates = candidatesFor(pool, mode, includePracticed)
        if (candidates.length === 0) {
            // Out of unpracticed questions: this is the only automatic AI call.
            const questions = await generateBatch()
            if (!questions) return
            candidates = candidatesFor(buildPool(report, questions), mode, includePracticed)
            if (candidates.length === 0) return
        }
        setQueue(buildQueue(candidates, mode, count))
        setPosition(0)
        setResults([])
    }

    // Keep the bank's practiced flags current (report questions are updated by the hook).
    const markPracticed = (item) => {
        if (item.source !== 'bank') return
        setBank(prev => prev?.map(q => q._id === item.id ? { ...q, practiced: true } : q))
    }

    const restart = () => {
        setQueue(null)
        setPosition(0)
        setResults([])
    }

    const handleDone = (result) => {
        setResults(prev => [ ...prev, result ])
        setPosition(p => p + 1)
    }

    return (
        <div className='mock-page'>
            <div className='mock-page__top'>
                <Link to={`/interview/${interviewId}`} className='mock-back'>&larr; {report.title}</Link>
                {queue && position < queue.length && (
                    <button className='mock-link' onClick={() => setPosition(queue.length)}>End interview</button>
                )}
            </div>

            {!queue && (
                <Setup
                    pool={pool}
                    bankLoading={bank === null}
                    generatingBank={generatingBank}
                    onGenerate={generateBatch}
                    onStart={start} />
            )}

            {queue && position < queue.length && (
                <QuestionStep
                    key={position}
                    item={queue[ position ]}
                    position={position + 1}
                    total={queue.length}
                    evaluate={evaluate}
                    onPracticed={markPracticed}
                    onDone={handleDone} />
            )}

            {queue && position >= queue.length && (
                <Summary queue={queue.slice(0, results.length)} results={results} interviewId={interviewId} onRestart={restart} />
            )}
        </div>
    )
}

export default MockInterview
