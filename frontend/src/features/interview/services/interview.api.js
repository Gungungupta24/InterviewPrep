import axios from "axios"

const api = axios.create({
  baseURL: "http://localhost:3000",
  withCredentials: true,
})

// export async function getInterviewReport(interviewId) {
//   const response = await api.get(`/api/interview/${interviewId}`)
//   return response.data
// }

/**
 * @description Service to generate interview report based on user self description, resume and job description.
 */

export const generateInterviewReport = async ({jobDescription, selfDescription, resumeFile}) => {
  const formData = new FormData()
  formData.append("jobDescription", jobDescription)
  formData.append("selfDescription", selfDescription)
  formData.append("resume", resumeFile)

  const response = await api.post("/api/interview/", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  })
  return response.data
}


/**
 * @description Service to get interview report by interviewId. 
 */
export const getInterviewReport = async (interviewId) => {
  const response = await api.get(`/api/interview/report/${interview}`)

  return response.data
}

/**
 * @description Service to get all interview reports of logged in user. 
 */
export const getAllInterviewReports = async ()=>{
  const response = await api.get("api/interview/")

  return response.data
}
