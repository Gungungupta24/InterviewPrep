import axios from "axios";

const rawBaseURL =
  import.meta.env.VITE_API_URL ||
  "http://localhost:3000/api";

const api = axios.create({
    baseURL: rawBaseURL,
    withCredentials: true,
})


/**
 * @description Service to generate interview report based on user self description, resume and job description.
 */
export const generateInterviewReport = async ({ jobDescription, selfDescription, resumeFile }) => {

    const formData = new FormData()
    formData.append("jobDescription", jobDescription)
    formData.append("selfDescription", selfDescription)
    if (resumeFile) {
        formData.append("resume", resumeFile)
    }

    const response = await api.post("/api/interview/", formData)

    return response.data

}


/**
 * @description Service to get interview report by interviewId.
 */
export const getInterviewReportById = async (interviewId) => {
    const response = await api.get(`/api/interview/report/${interviewId}`)

    return response.data
}


/**
 * @description Service to get all interview reports of logged in user.
 */
export const getAllInterviewReports = async () => {
    const response = await api.get("/api/interview/")

    return response.data
}


/**
 * @description Service to generate resume pdf based on user self description, resume content and job description.
 */
export const generateResumePdf = async ({ interviewReportId }) => {
    const response = await api.post(`/api/interview/resume/pdf/${interviewReportId}`, null, {
        responseType: "blob"
    })

    return response.data
}


/**
 * @description Service to delete an interview report by interviewId.
 */
export const deleteInterviewReport = async (interviewId) => {
    const response = await api.delete(`/api/interview/report/${interviewId}`)

    return response.data
}


/**
 * @description Tick / untick a roadmap task ("task") or practiced question ("question").
 */
export const updateProgress = async (interviewId, { type, key, done }) => {
    const response = await api.patch(`/api/interview/report/${interviewId}/progress`, { type, key, done })

    return response.data
}


/**
 * @description Get the tailored resume as HTML for preview. regenerate=true asks the AI for a new version.
 */
export const getResumePreview = async (interviewReportId, regenerate = false) => {
    const response = await api.post(`/api/interview/resume/preview/${interviewReportId}`, { regenerate })

    return response.data
}


/**
 * @description Mock interview: get AI feedback on an answer to one question of the report.
 */
export const evaluateAnswer = async (interviewId, { questionType, index, mockQuestionId, answer }) => {
    const response = await api.post(`/api/interview/report/${interviewId}/evaluate`, { questionType, index, mockQuestionId, answer })

    return response.data
}


/**
 * @description Mock interview question bank stored for a report (no AI call).
 */
export const getMockQuestions = async (interviewId) => {
    const response = await api.get(`/api/interview/report/${interviewId}/mock-questions`)

    return response.data
}


/**
 * @description Ask the AI for a new batch of 15-20 mock questions (rate limited on the server).
 */
export const generateMockQuestions = async (interviewId) => {
    const response = await api.post(`/api/interview/report/${interviewId}/mock-questions`)

    return response.data
}
