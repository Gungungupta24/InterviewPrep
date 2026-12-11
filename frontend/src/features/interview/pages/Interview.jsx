import { useState } from 'react'
import '../style/interview.scss'
import { useInterview } from '../hooks/useInterview.js'
import { Link, useParams } from 'react-router'
import { useToast } from '../../../components/toast.context'
import ResumeModal from '../components/ResumeModal.jsx'

const NAV_ITEMS = [
    { id: 'technical', label: 'Technical Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>) },
    { id: 'behavioral', label: 'Behavioral Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>) },
    { id: 'roadmap', label: 'Road Map', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>) },
]

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2 }

// ── Sub-components ────────────────────────────────────────────────────────────
const CheckIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
)

const QuestionCard = ({ item, index, open, onToggle, practiced, onTogglePracticed }) => {
    const toast = useToast()

    const copyAnswer = async () => {
        try {
            await navigator.clipboard.writeText(`Q: ${item.question}\n\n${item.answer}`)
            toast("Answer copied to clipboard.", "success")
        } catch {
            toast("Could not copy. Please select the text instead.", "error")
        }
    }

    return (
        <div className={`q-card ${open ? 'q-card--open' : ''} ${practiced ? 'q-card--practiced' : ''}`}>
            <div className='q-card__row'>
                <button
                    className={`q-card__check ${practiced ? 'is-checked' : ''}`}
                    onClick={onTogglePracticed}
                    aria-pressed={practiced}
                    aria-label={practiced ? `Mark question ${index + 1} as not practiced` : `Mark question ${index + 1} as practiced`}
                    title={practiced ? 'Practiced' : 'Mark as practiced'}>
                    {practiced && <CheckIcon />}
                </button>
                <button className='q-card__header' onClick={onToggle} aria-expanded={open}>
                    <span className='q-card__index'>Q{index + 1}</span>
                    <span className='q-card__question'>{item.question}</span>
                    <span className={`q-card__chevron ${open ? 'q-card__chevron--open' : ''}`} aria-hidden='true'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                    </span>
                </button>
            </div>
            {open && (
                <div className='q-card__body'>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--intention'>Intention</span>
                        <p>{item.intention}</p>
                    </div>
                    <div className='q-card__section'>
                        <div className='q-card__section-head'>
                            <span className='q-card__tag q-card__tag--answer'>Model Answer</span>
                            <button className='q-card__copy' onClick={copyAnswer}>Copy</button>
                        </div>
                        <p>{item.answer}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

const QuestionSection = ({ type, title, questions, practicedKeys, onTogglePracticed }) => {
    const [ openSet, setOpenSet ] = useState(() => new Set())
    const allOpen = questions.length > 0 && openSet.size === questions.length

    const toggle = (i) => setOpenSet(prev => {
        const next = new Set(prev)
        if (next.has(i)) next.delete(i)
        else next.add(i)
        return next
    })

    const toggleAll = () => setOpenSet(allOpen ? new Set() : new Set(questions.map((_, i) => i)))

    return (
        <section>
            <div className='content-header'>
                <h2>{title}</h2>
                <span className='content-header__count'>
                    {questions.filter((_, i) => practicedKeys.includes(`${type}-${i}`)).length} / {questions.length} practiced
                </span>
                <button className='content-header__action' onClick={toggleAll}>
                    {allOpen ? 'Collapse all' : 'Expand all'}
                </button>
            </div>
            <div className='q-list'>
                {questions.map((q, i) => (
                    <QuestionCard
                        key={i} item={q} index={i}
                        open={openSet.has(i)} onToggle={() => toggle(i)}
                        practiced={practicedKeys.includes(`${type}-${i}`)}
                        onTogglePracticed={() => onTogglePracticed(`${type}-${i}`, !practicedKeys.includes(`${type}-${i}`))} />
                ))}
            </div>
        </section>
    )
}

const RoadMapDay = ({ day, completedKeys, onToggleTask }) => {
    const keys = day.tasks.map((_, i) => `d${day.day}-t${i}`)
    const dayDone = keys.length > 0 && keys.every(k => completedKeys.includes(k))

    return (
        <div className={`roadmap-day ${dayDone ? 'roadmap-day--done' : ''}`}>
            <div className='roadmap-day__header'>
                <span className='roadmap-day__badge'>Day {day.day}</span>
                <h3 className='roadmap-day__focus'>{day.focus}</h3>
                {dayDone && <span className='roadmap-day__complete'>Done</span>}
            </div>
            <ul className='roadmap-day__tasks'>
                {day.tasks.map((task, i) => {
                    const key = keys[ i ]
                    const done = completedKeys.includes(key)
                    return (
                        <li key={key}>
                            <label className={`roadmap-task ${done ? 'roadmap-task--done' : ''}`}>
                                <input type='checkbox' checked={done} onChange={() => onToggleTask(key, !done)} />
                                <span>{task}</span>
                            </label>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

const InterviewSkeleton = () => (
    <div className='interview-page' aria-busy='true' aria-label='Loading your interview plan'>
        <div className='interview-layout interview-layout--skeleton'>
            <div className='interview-nav'>
                {[ 0, 1, 2 ].map(i => <div key={i} className='skeleton skeleton--line' />)}
            </div>
            <div className='interview-divider' />
            <div className='interview-content'>
                <div className='skeleton skeleton--title' />
                {[ 0, 1, 2, 3, 4 ].map(i => <div key={i} className='skeleton skeleton--card' />)}
            </div>
            <div className='interview-divider' />
            <div className='interview-sidebar'>
                <div className='skeleton skeleton--ring' />
                <div className='skeleton skeleton--line' />
                <div className='skeleton skeleton--line' />
            </div>
        </div>
    </div>
)

// ── Main Component ────────────────────────────────────────────────────────────
const Interview = () => {
    const [ activeNav, setActiveNav ] = useState('technical')
    const [ resumeOpen, setResumeOpen ] = useState(false)
    // useInterview already fetches the report for :interviewId.
    const { report, loading, error, downloading, getResumePdf, toggleProgress, previewResume } = useInterview()
    const { interviewId } = useParams()

    if (!loading && !report) {
        return (
            <main className='loading-screen'>
                <h1>{error || "Interview plan not found."}</h1>
                <Link to='/' className='button primary-button'>Back to home</Link>
            </main>
        )
    }

    if (loading || !report) {
        return <InterviewSkeleton />
    }

    const scoreColor =
        report.matchScore >= 80 ? 'score--high' :
            report.matchScore >= 60 ? 'score--mid' : 'score--low'

    const scoreText =
        report.matchScore >= 80 ? 'Strong match for this role' :
            report.matchScore >= 60 ? 'Good match, with a few gaps' : 'Needs focused preparation'

    const completedTasks = report.progress?.completedTasks || []
    const practicedQuestions = report.progress?.practicedQuestions || []
    const totalTasks = report.preparationPlan.reduce((n, d) => n + d.tasks.length, 0)
    const totalQuestions = report.technicalQuestions.length + report.behavioralQuestions.length
    const totalItems = totalTasks + totalQuestions
    const doneItems = completedTasks.length + practicedQuestions.length
    const progressPercent = totalItems ? Math.round(doneItems / totalItems * 100) : 0

    const onToggleQuestion = (key, done) => toggleProgress('question', key, done)
    const onToggleTask = (key, done) => toggleProgress('task', key, done)

    const sortedGaps = [ ...report.skillGaps ].sort((a, b) => SEVERITY_ORDER[ a.severity ] - SEVERITY_ORDER[ b.severity ])

    return (
        <div className='interview-page'>
            <div className='interview-layout'>

                {/* ── Left Nav (tabs on small screens) ── */}
                <nav className='interview-nav' aria-label='Report sections'>
                    <div className="nav-content">
                        <Link to='/' className='interview-nav__back'>&larr; All plans</Link>
                        <h1 className='interview-nav__title'>{report.title}</h1>
                        <p className='interview-nav__label'>Sections</p>
                        <div className='interview-nav__items' role='tablist'>
                            {NAV_ITEMS.map(item => (
                                <button
                                    key={item.id}
                                    role='tab'
                                    aria-selected={activeNav === item.id}
                                    className={`interview-nav__item ${activeNav === item.id ? 'interview-nav__item--active' : ''}`}
                                    onClick={() => setActiveNav(item.id)}
                                >
                                    <span className='interview-nav__icon'>{item.icon}</span>
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className='interview-nav__actions'>
                        <Link to={`/interview/${interviewId}/practice`} className='interview-nav__mock'>
                            Start Mock Interview
                        </Link>
                        <button
                            onClick={() => setResumeOpen(true)}
                            className='button primary-button interview-nav__download' >
                            <svg height={"0.8rem"} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10.6144 17.7956 11.492 15.7854C12.2731 13.9966 13.6789 12.5726 15.4325 11.7942L17.8482 10.7219C18.6162 10.381 18.6162 9.26368 17.8482 8.92277L15.5079 7.88394C13.7092 7.08552 12.2782 5.60881 11.5105 3.75894L10.6215 1.61673C10.2916.821765 9.19319.821767 8.8633 1.61673L7.97427 3.75892C7.20657 5.60881 5.77553 7.08552 3.97685 7.88394L1.63658 8.92277C.868537 9.26368.868536 10.381 1.63658 10.7219L4.0523 11.7942C5.80589 12.5726 7.21171 13.9966 7.99275 15.7854L8.8704 17.7956C9.20776 18.5682 10.277 18.5682 10.6144 17.7956ZM19.4014 22.6899 19.6482 22.1242C20.0882 21.1156 20.8807 20.3125 21.8695 19.8732L22.6299 19.5353C23.0412 19.3526 23.0412 18.7549 22.6299 18.5722L21.9121 18.2532C20.8978 17.8026 20.0911 16.9698 19.6586 15.9269L19.4052 15.3156C19.2285 14.8896 18.6395 14.8896 18.4628 15.3156L18.2094 15.9269C17.777 16.9698 16.9703 17.8026 15.956 18.2532L15.2381 18.5722C14.8269 18.7549 14.8269 19.3526 15.2381 19.5353L15.9985 19.8732C16.9874 20.3125 17.7798 21.1156 18.2198 22.1242L18.4667 22.6899C18.6473 23.104 19.2207 23.104 19.4014 22.6899Z"></path></svg>
                            Tailored Resume
                        </button>
                    </div>
                </nav>

                <div className='interview-divider' />

                {/* ── Center Content ── */}
                <main className='interview-content'>
                    {activeNav === 'technical' && (
                        <QuestionSection key='technical' type='technical' title='Technical Questions' questions={report.technicalQuestions}
                            practicedKeys={practicedQuestions} onTogglePracticed={onToggleQuestion} />
                    )}

                    {activeNav === 'behavioral' && (
                        <QuestionSection key='behavioral' type='behavioral' title='Behavioral Questions' questions={report.behavioralQuestions}
                            practicedKeys={practicedQuestions} onTogglePracticed={onToggleQuestion} />
                    )}

                    {activeNav === 'roadmap' && (
                        <section>
                            <div className='content-header'>
                                <h2>Preparation Road Map</h2>
                                <span className='content-header__count'>
                                    {completedTasks.length} / {totalTasks} tasks done
                                </span>
                            </div>
                            <div className='roadmap-list'>
                                {report.preparationPlan.map((day) => (
                                    <RoadMapDay key={day.day} day={day} completedKeys={completedTasks} onToggleTask={onToggleTask} />
                                ))}
                            </div>
                        </section>
                    )}
                </main>

                <div className='interview-divider' />

                {/* ── Right Sidebar ── */}
                <aside className='interview-sidebar'>

                    {/* Match Score */}
                    <div className='match-score'>
                        <p className='match-score__label'>Match Score</p>
                        <div className={`match-score__ring ${scoreColor}`}>
                            <span className='match-score__value'>{report.matchScore}</span>
                            <span className='match-score__pct'>%</span>
                        </div>
                        <p className={`match-score__sub ${scoreColor}`}>{scoreText}</p>
                    </div>

                    <div className='sidebar-divider' />

                    {/* Preparation progress */}
                    <div className='prep-progress'>
                        <div className='prep-progress__top'>
                            <p className='prep-progress__label'>Prep Progress</p>
                            <span className='prep-progress__value'>{progressPercent}%</span>
                        </div>
                        <div className='prep-progress__bar' role='progressbar' aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label='Preparation progress'>
                            <span style={{ width: `${progressPercent}%` }} />
                        </div>
                        <p className='prep-progress__detail'>
                            {practicedQuestions.length}/{totalQuestions} questions &middot; {completedTasks.length}/{totalTasks} tasks
                        </p>
                    </div>

                    <div className='sidebar-divider' />

                    {/* Skill Gaps */}
                    <div className='skill-gaps'>
                        <p className='skill-gaps__label'>Skill Gaps</p>
                        {sortedGaps.length === 0 ? (
                            <p className='skill-gaps__empty'>No major gaps found.</p>
                        ) : (
                            <>
                                <div className='skill-gaps__list'>
                                    {sortedGaps.map((gap, i) => (
                                        <span key={i} className={`skill-tag skill-tag--${gap.severity}`} title={`${gap.severity} priority`}>
                                            {gap.skill}
                                        </span>
                                    ))}
                                </div>
                                <ul className='skill-gaps__legend' aria-label='Severity legend'>
                                    <li><span className='legend-dot legend-dot--high' />High</li>
                                    <li><span className='legend-dot legend-dot--medium' />Medium</li>
                                    <li><span className='legend-dot legend-dot--low' />Low</li>
                                </ul>
                            </>
                        )}
                    </div>

                </aside>
            </div>

            {resumeOpen && (
                <ResumeModal
                    interviewId={interviewId}
                    onClose={() => setResumeOpen(false)}
                    previewResume={previewResume}
                    getResumePdf={getResumePdf}
                    downloading={downloading} />
            )}
        </div>
    )
}

export default Interview
