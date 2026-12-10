const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const {zodToJsonSchema} = require("zod-to-json-schema")


const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})

const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job description"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer bheind asking this question"),
        answer: z.string().describe("How to amswer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer bheind asking this question"),
        answer: z.string().describe("How to amswer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum(["low", "medium", "high"]).describe("The severity of this skill gap, i.e. how important skills are")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews"),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book")
    })).length(7).describe("A 7-day, day-wise preparation plan (exactly 7 entries, day 1 to day 7) for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),

})


async function generateInterviewReport({ resume, selfDescription, jobDescription}){
    const prompt = `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}

                    The preparationPlan must cover exactly 7 days (day 1 to day 7), one entry per day.
`
    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config:{
            responseMimeType: "application/json",
          //  responseSchema: zodToJsonSchema(interviewReportSchema),
            responseJsonSchema: z.toJSONSchema(interviewReportSchema)

        }
    })

   // return JSON.parse(response.text)
   //return interviewReportSchema.parse(JSON.parse(response.text))
   const report = JSON.parse(response.text);

   //AI will give report
   return interviewReportSchema.parse(report);

}

module.exports = generateInterviewReport