import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf, deleteInterviewReport, updateProgress, getResumePreview, evaluateAnswer, getMockQuestions, generateMockQuestions } from "../services/interview.api"
import { useContext, useEffect, useState } from "react"
import { InterviewContext } from "../interview.context"
import { useParams } from "react-router"
import { useToast } from "../../../components/toast.context"

const errorMessage = (error) => error?.response?.data?.message || "Something went wrong. Please try again."

export const useInterview = () => {

    const context = useContext(InterviewContext)
    const { interviewId } = useParams()
    const toast = useToast()

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    // `loading` = fetching data for the current page. The other flags are per-action,
    // so the page stays on screen while they run.
    const { loading, setLoading, report, setReport, reports, setReports } = context
    const [ error, setError ] = useState("")
    const [ generating, setGenerating ] = useState(false)
    const [ downloading, setDownloading ] = useState(false)

    /** Returns the created report, or null on failure (an error toast is shown). */
    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setGenerating(true)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            setReports(list => [ response.interviewReport, ...list ])
            toast("Your interview plan is ready.", "success")
            return response.interviewReport
        } catch (err) {
            toast(errorMessage(err), "error")
            return null
        } finally {
            setGenerating(false)
        }
    }

    const getReportById = async (id) => {
        setLoading(true)
        setError("")
        setReport(null)
        try {
            const response = await getInterviewReportById(id)
            setReport(response.interviewReport)
            return response.interviewReport
        } catch (err) {
            setError(errorMessage(err))
            return null
        } finally {
            setLoading(false)
        }
    }

    const getReports = async () => {
        setLoading(true)
        try {
            const response = await getAllInterviewReports()
            setReports(response.interviewReports)
            return response.interviewReports
        } catch (err) {
            toast(errorMessage(err), "error")
            return []
        } finally {
            setLoading(false)
        }
    }

    const deleteReport = async (id) => {
        try {
            await deleteInterviewReport(id)
            setReports(list => list.filter(r => r._id !== id))
            toast("Interview plan deleted.", "success")
            return true
        } catch (err) {
            toast(errorMessage(err), "error")
            return false
        }
    }

    const getResumePdf = async (interviewReportId) => {
        setDownloading(true)
        try {
            const blob = await generateResumePdf({ interviewReportId })
            const url = window.URL.createObjectURL(new Blob([ blob ], { type: "application/pdf" }))
            const link = document.createElement("a")
            link.href = url
            link.setAttribute("download", `resume_${interviewReportId}.pdf`)
            document.body.appendChild(link)
            link.click()
            link.remove()
            window.URL.revokeObjectURL(url)
            toast("Tailored resume downloaded.", "success")
        } catch {
            toast("Could not generate the resume. Please try again.", "error")
        } finally {
            setDownloading(false)
        }
    }

    const emptyProgress = { completedTasks: [], practicedQuestions: [] }

    /** Tick/untick a task or question. Updates the UI at once and rolls back if saving fails. */
    const toggleProgress = async (type, key, done) => {
        const field = type === "task" ? "completedTasks" : "practicedQuestions"
        const id = report?._id
        if (!id) return

        const applyLocal = (isDone) => setReport(prev => {
            if (!prev || prev._id !== id) return prev
            const progress = { ...emptyProgress, ...prev.progress }
            const list = progress[ field ].filter(k => k !== key)
            return { ...prev, progress: { ...progress, [ field ]: isDone ? [ ...list, key ] : list } }
        })

        applyLocal(done)
        try {
            await updateProgress(id, { type, key, done })
        } catch (err) {
            applyLocal(!done)
            toast(errorMessage(err), "error")
        }
    }

    /** Returns the resume HTML, or null on failure. */
    const previewResume = async (interviewReportId, regenerate = false) => {
        try {
            const response = await getResumePreview(interviewReportId, regenerate)
            return response.html
        } catch (err) {
            toast(errorMessage(err), "error")
            return null
        }
    }

    /**
     * Grade an answer. Pass { questionType, index } for a report question, or { mockQuestionId }
     * for a generated one. Returns { score, verdict, strengths, improvements }, or null on failure.
     */
    const evaluate = async ({ questionType, index, mockQuestionId, answer }) => {
        const id = report?._id
        try {
            const response = await evaluateAnswer(id, { questionType, index, mockQuestionId, answer })
            if (response.progress) {
                setReport(prev => prev && prev._id === id ? { ...prev, progress: response.progress } : prev)
            }
            return response.evaluation
        } catch (err) {
            toast(errorMessage(err), "error")
            return null
        }
    }

    /** Stored mock question bank (no AI call). Returns [] on failure. */
    const loadMockQuestions = async (id) => {
        try {
            const response = await getMockQuestions(id)
            return response.questions
        } catch (err) {
            toast(errorMessage(err), "error")
            return []
        }
    }

    /** New AI batch. Returns the full updated bank, or null on failure / rate limit. */
    const createMockQuestions = async (id) => {
        try {
            const response = await generateMockQuestions(id)
            toast(response.message, "success")
            return response.questions
        } catch (err) {
            toast(errorMessage(err), "error")
            return null
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else {
            getReports()
        }
    }, [ interviewId ])

    return { loading, error, generating, downloading, report, reports, generateReport, getReportById, getReports, deleteReport, getResumePdf, toggleProgress, previewResume, evaluate, loadMockQuestions, createMockQuestions }

}
