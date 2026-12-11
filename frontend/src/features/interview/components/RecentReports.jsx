import { useState } from "react"
import { Link } from "react-router"

const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" })

/** "today", "yesterday", "3 days ago", "2 weeks ago"... */
const relativeDate = (iso) => {
    const days = Math.round((new Date(iso) - new Date()) / 86400000)
    if (Math.abs(days) < 7) return rtf.format(days, "day")
    if (Math.abs(days) < 30) return rtf.format(Math.round(days / 7), "week")
    if (Math.abs(days) < 365) return rtf.format(Math.round(days / 30), "month")
    return rtf.format(Math.round(days / 365), "year")
}

const scoreClass = (score) => score >= 80 ? 'score--high' : score >= 60 ? 'score--mid' : 'score--low'

const RecentReports = ({ reports, loading, onDelete }) => {
    const [ query, setQuery ] = useState("")
    const [ deletingId, setDeletingId ] = useState(null)

    const visible = reports.filter(r =>
        (r.title || "Untitled Position").toLowerCase().includes(query.trim().toLowerCase()))

    const handleDelete = async (e, report) => {
        e.preventDefault()
        if (!window.confirm(`Delete the plan for "${report.title || 'Untitled Position'}"? This can't be undone.`)) return
        setDeletingId(report._id)
        await onDelete(report._id)
        setDeletingId(null)
    }

    return (
        <section className='recent-reports'>
            <div className='recent-reports__header'>
                <h2>My Recent Interview Plans</h2>
                {reports.length > 3 && (
                    <input
                        type='search'
                        className='recent-reports__search'
                        placeholder='Search by job title...'
                        aria-label='Search interview plans'
                        value={query}
                        onChange={(e) => setQuery(e.target.value)} />
                )}
            </div>

            {loading && reports.length === 0 ? (
                <ul className='reports-list'>
                    {[ 0, 1, 2 ].map(i => <li key={i} className='report-item report-item--skeleton' aria-hidden='true' />)}
                </ul>
            ) : reports.length === 0 ? (
                <p className='recent-reports__empty'>No plans yet. Your generated interview plans will appear here.</p>
            ) : visible.length === 0 ? (
                <p className='recent-reports__empty'>No plans match "{query}".</p>
            ) : (
                <ul className='reports-list'>
                    {visible.map(report => (
                        <li key={report._id}>
                            <Link to={`/interview/${report._id}`} className='report-item'>
                                <div className='report-item__top'>
                                    <h3>{report.title || 'Untitled Position'}</h3>
                                    <button
                                        className='report-item__delete'
                                        onClick={(e) => handleDelete(e, report)}
                                        disabled={deletingId === report._id}
                                        aria-label={`Delete plan for ${report.title || 'Untitled Position'}`}
                                        title='Delete plan'>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                                    </button>
                                </div>
                                <p className='report-meta' title={new Date(report.createdAt).toLocaleString()}>
                                    Generated {relativeDate(report.createdAt)}
                                </p>
                                <p className={`report-score ${scoreClass(report.matchScore)}`}>Match Score: {report.matchScore}%</p>
                                {typeof report.progressPercent === 'number' && (
                                    <div className='report-item__progress'>
                                        <span className='bar'><span style={{ width: `${report.progressPercent}%` }} /></span>
                                        {report.progressPercent}% prepared
                                    </div>
                                )}
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}

export default RecentReports
