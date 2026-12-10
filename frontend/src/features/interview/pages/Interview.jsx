import { useEffect, useState } from "react"
import { useLocation, useNavigate, useParams } from "react-router"
import { getInterviewReport } from "../services/interview.api"
import "../style/interview.scss"

const sections = [
  { id: "technical", label: "Technical questions" },
  { id: "behavioral", label: "Behavioral questions" },
  { id: "roadmap", label: "Road Map" },
]

const isReport = (value) => value && (
  Array.isArray(value.technicalQuestions) ||
  Array.isArray(value.behavioralQuestions) ||
  Array.isArray(value.preparationPlan) ||
  Array.isArray(value.skillGaps)
)

const Interview = () => {
  const { state } = useLocation()
  const { interviewId } = useParams()
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState("roadmap")
  const [reloadToken, setReloadToken] = useState(0)
  const [requestState, setRequestState] = useState({
    interviewId: null,
    reloadToken: -1,
    report: null,
    error: "",
  })
  const stateReport = state?.interviewReport ?? state?.report ?? state?.data?.interviewReport ?? state
  const hasStateReport = isReport(stateReport) &&
    (!interviewId || !stateReport._id || String(stateReport._id) === interviewId)
  const requestIsCurrent = requestState.interviewId === interviewId &&
    requestState.reloadToken === reloadToken
  const report = hasStateReport ? stateReport : requestIsCurrent ? requestState.report : null
  const loading = !hasStateReport && Boolean(interviewId) &&
    (!requestIsCurrent || requestState.loading)
  const loadError = !interviewId && !hasStateReport
    ? "The interview report ID is missing from this URL."
    : hasStateReport || !requestIsCurrent
      ? ""
      : requestState.error
  const hasReport = isReport(report)

  useEffect(() => {
    let isCurrent = true

    if (hasStateReport || !interviewId) return

    getInterviewReport(interviewId)
      .then((response) => {
        const fetchedReport = response?.interviewReport ?? response?.report ?? response
        if (!isReport(fetchedReport)) {
          throw new Error("The server response did not contain an interview report.")
        }
        if (isCurrent) {
          setRequestState({
            interviewId,
            reloadToken,
            report: fetchedReport,
            error: "",
            loading: false,
          })
        }
      })
      .catch((error) => {
        if (isCurrent) {
          const message = error?.response?.data?.message ||
            (error?.response?.status === 404
              ? "The running backend does not have the report endpoint loaded. Restart the backend and try again."
              : error.message || "Unable to load the interview report.")
          setRequestState({
            interviewId,
            reloadToken,
            report: null,
            error: message,
            loading: false,
          })
        }
      })

    return () => {
      isCurrent = false
    }
  }, [hasStateReport, interviewId, reloadToken])

  const questions = activeSection === "technical"
    ? report?.technicalQuestions
    : report?.behavioralQuestions

  return (
    <main className="interview-report">
      <div className="report-layout">
        <aside className="report-sidebar" aria-label="Report sections">
          <span className="sidebar-kicker">Sections</span>
          <nav className="report-nav">
            {sections.map((section) => (
              <button
                key={section.id}
                className={`report-nav-button${activeSection === section.id ? " is-active" : ""}`}
                type="button"
                aria-current={activeSection === section.id ? "page" : undefined}
                onClick={() => setActiveSection(section.id)}
              >
                {section.label}
              </button>
            ))}
          </nav>
          <button className="back-button" type="button" onClick={() => navigate("/")}>
            <span aria-hidden="true">←</span> Back to home
          </button>
        </aside>

        <section className="report-content" aria-live="polite">
          {loading ? (
            <div className="report-empty" role="status">
              <span className="empty-icon" aria-hidden="true">✦</span>
              <h1>Loading interview report</h1>
              <p>Fetching your questions, skill gaps, and preparation plan.</p>
            </div>
          ) : loadError ? (
            <div className="report-empty" role="alert">
              <span className="empty-icon" aria-hidden="true">!</span>
              <h1>Unable to load report</h1>
              <p>{loadError}</p>
              <button className="report-primary-button" type="button" onClick={() => setReloadToken((token) => token + 1)}>
                Try again
              </button>
            </div>
          ) : !hasReport ? (
            <div className="report-empty">
              <span className="empty-icon" aria-hidden="true">✦</span>
              <h1>Interview strategy</h1>
              <p>There’s no report to display yet. Generate an interview strategy to see your questions, skill gaps, and preparation plan here.</p>
              <button className="report-primary-button" type="button" onClick={() => navigate("/")}>
                Create an interview plan
              </button>
            </div>
          ) : activeSection === "roadmap" ? (
            <div className="section-view">
              <div className="roadmap-heading">
                <h1>Preparation Road Map</h1>
                <span className="plan-tag">{report.preparationPlan?.length || 7}-day plan</span>
              </div>
              {report.preparationPlan?.length ? (
                <ol className="roadmap-list">
                  {report.preparationPlan.map((day, index) => (
                    <li className="roadmap-day" key={`${day.day}-${day.focus}`}>
                      <span className="timeline-node" aria-hidden="true" />
                      <div className="day-content">
                        <div className="roadmap-day-heading">
                          <span className="day-pill">Day {day.day ?? index + 1}</span>
                          <h2>{day.focus}</h2>
                        </div>
                        <ul>
                          {day.tasks?.map((task) => <li key={task}>{task}</li>)}
                        </ul>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="section-empty">No preparation plan is available.</p>
              )}
            </div>
          ) : (
            <div className="section-view">
              <div className="content-heading">
                <span className="eyebrow">{activeSection === "technical" ? "CORE KNOWLEDGE" : "WORKING WITH OTHERS"}</span>
                <h1>{activeSection === "technical" ? "Technical questions" : "Behavioral questions"}</h1>
                <p>Review what an interviewer is looking for and how you can shape your answer.</p>
              </div>
              {questions?.length ? (
                <div className="question-list">
                  {questions.map((item, index) => (
                    <details className="question-card" key={`${item.question}-${index}`} open={index === 0}>
                      <summary>
                        <span className="question-number">{String(index + 1).padStart(2, "0")}</span>
                        <span>{item.question}</span>
                        <span className="disclosure-icon" aria-hidden="true">⌄</span>
                      </summary>
                      <div className="question-details">
                        {item.intention && (
                          <div className="detail-block">
                            <h3>What they’re assessing</h3>
                            <p>{item.intention}</p>
                          </div>
                        )}
                        {item.answer && (
                          <div className="detail-block answer-block">
                            <h3>Answer guide</h3>
                            <p>{item.answer}</p>
                          </div>
                        )}
                      </div>
                    </details>
                  ))}
                </div>
              ) : (
                <p className="section-empty">No {activeSection} questions are available.</p>
              )}
            </div>
          )}
        </section>

        <aside className="skill-sidebar" aria-labelledby="skill-gaps-heading">
          <div className="match-score-panel">
            <span className="sidebar-kicker">Match score</span>
            {Number.isFinite(report?.matchScore) ? (
              <>
                <div
                  className="score-ring"
                  role="meter"
                  aria-label="Match score"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  aria-valuenow={Math.min(100, Math.max(0, report.matchScore))}
                  style={{ "--score": `${Math.min(100, Math.max(0, report.matchScore))}%` }}
                >
                  <strong>{report.matchScore}<small>%</small></strong>
                </div>
                <p className="score-caption">
                  {report.matchScore >= 75 ? "Strong match for this role" : report.matchScore >= 50 ? "Good match for this role" : "Room to strengthen your match"}
                </p>
              </>
            ) : (
              <p className="score-caption">No match score available.</p>
            )}
          </div>
          <div className="skill-gaps-heading">
            <span className="sidebar-kicker">Focus areas</span>
            <h2 id="skill-gaps-heading">Skill gaps</h2>
          </div>
          {report?.skillGaps?.length ? (
            <ul className="skill-gap-list">
              {report.skillGaps.map((gap, index) => {
                const severity = ["high", "medium", "low"].includes(gap.severity?.toLowerCase())
                  ? gap.severity.toLowerCase()
                  : "medium"
                return (
                  <li className={`skill-gap skill-gap-${severity}`} key={`${gap.skill}-${index}`}>
                    <span className="skill-name">{gap.skill}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="section-empty">No skill gaps to show.</p>
          )}
        </aside>
      </div>
    </main>
  )
}

export default Interview
