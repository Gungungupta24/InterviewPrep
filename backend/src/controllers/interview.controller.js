const pdfParse = require("pdf-parse")
const mammoth = require("mammoth")
const mongoose = require("mongoose")
const { generateInterviewReport, generateResumeHtml, generatePdfFromHtml, evaluateAnswer, generateMockQuestions } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"

/**
 * @description Extract plain text from an uploaded resume (PDF or DOCX). Returns "" when no file.
 */
async function extractResumeText(file) {
    if (!file) return ""

    const isPdf = file.mimetype === "application/pdf" || file.originalname?.toLowerCase().endsWith(".pdf")
    const isDocx = file.mimetype === DOCX_MIME || file.originalname?.toLowerCase().endsWith(".docx")

    if (isPdf) {
        const result = await (new pdfParse.PDFParse(Uint8Array.from(file.buffer))).getText()
        return result.text
    }
    if (isDocx) {
        const result = await mammoth.extractRawText({ buffer: file.buffer })
        return result.value
    }

    const error = new Error("Unsupported file type. Please upload a PDF or DOCX resume.")
    error.status = 400
    throw error
}

/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
async function generateInterViewReportController(req, res) {

    const jobDescription = req.body.jobDescription?.trim()
    const selfDescription = req.body.selfDescription?.trim() || ""

    if (!jobDescription) {
        return res.status(400).json({ message: "Job description is required." })
    }
    if (!req.file && !selfDescription) {
        return res.status(400).json({ message: "Please upload a resume or add a self description." })
    }

    const resumeText = await extractResumeText(req.file)

    const interViewReportByAi = await generateInterviewReport({
        resume: resumeText,
        selfDescription,
        jobDescription
    })

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        resume: resumeText,
        selfDescription,
        jobDescription,
        ...interViewReportByAi
    })

    res.status(201).json({
        message: "Interview report generated successfully.",
        interviewReport
    })

}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {

    const { interviewId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


/**
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    // Only light fields, plus a progress percentage computed in the database.
    const interviewReports = await interviewReportModel.aggregate([
        { $match: { user: new mongoose.Types.ObjectId(String(req.user.id)) } },
        { $sort: { createdAt: -1 } },
        {
            $project: {
                title: 1,
                matchScore: 1,
                createdAt: 1,
                updatedAt: 1,
                totalItems: {
                    $add: [
                        { $size: { $ifNull: [ "$technicalQuestions", [] ] } },
                        { $size: { $ifNull: [ "$behavioralQuestions", [] ] } },
                        { $sum: { $map: { input: { $ifNull: [ "$preparationPlan", [] ] }, as: "d", in: { $size: { $ifNull: [ "$$d.tasks", [] ] } } } } }
                    ]
                },
                doneItems: {
                    $add: [
                        { $size: { $ifNull: [ "$progress.completedTasks", [] ] } },
                        { $size: { $ifNull: [ "$progress.practicedQuestions", [] ] } }
                    ]
                }
            }
        },
        {
            $addFields: {
                progressPercent: {
                    $cond: [ { $gt: [ "$totalItems", 0 ] }, { $round: [ { $multiply: [ { $divide: [ "$doneItems", "$totalItems" ] }, 100 ] }, 0 ] }, 0 ]
                }
            }
        },
        { $project: { totalItems: 0, doneItems: 0 } }
    ])

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    })
}


/**
 * @description Controller to delete an interview report of the logged in user.
 */
async function deleteInterviewReportController(req, res) {
    const { interviewId } = req.params

    const deleted = await interviewReportModel.findOneAndDelete({ _id: interviewId, user: req.user.id })

    if (!deleted) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report deleted successfully."
    })
}


/**
 * @description Return the cached tailored resume HTML, generating it when missing or when regenerate=true.
 */
async function getOrCreateResumeHtml(interviewReport, regenerate) {
    if (interviewReport.resumeHtml && !regenerate) return interviewReport.resumeHtml

    const { resume, jobDescription, selfDescription } = interviewReport
    const html = await generateResumeHtml({ resume, jobDescription, selfDescription })
    await interviewReportModel.updateOne({ _id: interviewReport._id }, { resumeHtml: html })
    return html
}

async function findOwnReportWithResume(req) {
    return interviewReportModel
        .findOne({ _id: req.params.interviewReportId, user: req.user.id })
        .select("+resumeHtml")
}

/**
 * @description Controller to preview the tailored resume as HTML (cached; body.regenerate forces a new one).
 */
async function getResumePreviewController(req, res) {
    const interviewReport = await findOwnReportWithResume(req)

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const html = await getOrCreateResumeHtml(interviewReport, req.body?.regenerate === true)

    res.status(200).json({
        message: "Resume preview generated successfully.",
        html
    })
}

/**
 * @description Controller to download the tailored resume as PDF (uses the cached HTML when there is one).
 */
async function generateResumePdfController(req, res) {
    const interviewReport = await findOwnReportWithResume(req)

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const html = await getOrCreateResumeHtml(interviewReport, false)
    const pdfBuffer = await generatePdfFromHtml(html)

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReport._id}.pdf`
    })

    res.send(pdfBuffer)
}


const TASK_KEY = /^d\d{1,2}-t\d{1,2}$/
const QUESTION_KEY = /^(technical|behavioral)-\d{1,3}$/

/**
 * @description Controller to tick / untick a roadmap task or practiced question.
 * Body: { type: "task" | "question", key, done: boolean }
 */
async function updateProgressController(req, res) {
    const { interviewId } = req.params
    const { type, key, done } = req.body || {}

    const field = type === "task" ? "progress.completedTasks" : type === "question" ? "progress.practicedQuestions" : null
    const validKey = type === "task" ? TASK_KEY.test(key) : QUESTION_KEY.test(key)

    if (!field || typeof key !== "string" || !validKey || typeof done !== "boolean") {
        return res.status(400).json({ message: "Invalid progress update." })
    }

    const update = done ? { $addToSet: { [ field ]: key } } : { $pull: { [ field ]: key } }

    const interviewReport = await interviewReportModel
        .findOneAndUpdate({ _id: interviewId, user: req.user.id }, update, { returnDocument: "after" })
        .select("progress")

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    res.status(200).json({
        message: "Progress updated.",
        progress: interviewReport.progress
    })
}


const MAX_ANSWER_LENGTH = 5000

/**
 * @description Mock interview: evaluate the user's answer to one question of the report.
 * Body: { questionType: "technical" | "behavioral", index, answer }
 * A graded answer also marks the question as practiced.
 */
async function evaluateAnswerController(req, res) {
    const { interviewId } = req.params
    const { questionType, index, mockQuestionId } = req.body || {}
    const answer = typeof req.body?.answer === "string" ? req.body.answer.trim() : ""
    const fromBank = mockQuestionId !== undefined

    if (fromBank ? !mongoose.isValidObjectId(mockQuestionId)
        : (![ "technical", "behavioral" ].includes(questionType) || !Number.isInteger(index) || index < 0)) {
        return res.status(400).json({ message: "Invalid question." })
    }
    if (!answer) {
        return res.status(400).json({ message: "Please write an answer first." })
    }
    if (answer.length > MAX_ANSWER_LENGTH) {
        return res.status(400).json({ message: `Answer is too long (max ${MAX_ANSWER_LENGTH} characters).` })
    }

    const interviewReport = await interviewReportModel
        .findOne({ _id: interviewId, user: req.user.id })
        .select(fromBank ? "+mockQuestions" : "")

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    const question = fromBank
        ? interviewReport.mockQuestions.id(mockQuestionId)
        : interviewReport[ `${questionType}Questions` ][ index ]
    if (!question) {
        return res.status(400).json({ message: "Invalid question." })
    }

    const evaluation = await evaluateAnswer({
        question: question.question,
        intention: question.intention,
        modelAnswer: question.answer,
        answer,
        jobDescription: interviewReport.jobDescription,
        questionType: fromBank ? question.type : questionType
    })

    // A graded answer counts as practiced.
    if (fromBank) {
        await interviewReportModel.updateOne(
            { _id: interviewId, user: req.user.id, "mockQuestions._id": mockQuestionId },
            { $set: { "mockQuestions.$.practiced": true } }
        )
        return res.status(200).json({ message: "Answer evaluated.", evaluation })
    }

    const progress = await interviewReportModel.findOneAndUpdate(
        { _id: interviewId, user: req.user.id },
        { $addToSet: { "progress.practicedQuestions": `${questionType}-${index}` } },
        { returnDocument: "after" }
    ).select("progress")

    res.status(200).json({
        message: "Answer evaluated.",
        evaluation,
        progress: progress?.progress
    })
}

const MAX_BANK_SIZE = 200

const bankView = (questions) => questions.map(q => ({
    _id: q._id,
    type: q.type,
    question: q.question,
    intention: q.intention,
    answer: q.answer,
    practiced: q.practiced,
    batch: q.batch
}))

/**
 * @description Mock interview: the stored question bank of a report (no AI call).
 */
async function getMockQuestionsController(req, res) {
    const interviewReport = await interviewReportModel
        .findOne({ _id: req.params.interviewId, user: req.user.id })
        .select("+mockQuestions")

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }

    res.status(200).json({
        message: "Mock questions fetched successfully.",
        questions: bankView(interviewReport.mockQuestions)
    })
}

/**
 * @description Mock interview: ask the AI for a new batch of 15-20 questions and add them to the bank.
 * Rate limited per user (see interview.routes.js).
 */
async function generateMockQuestionsController(req, res) {
    const interviewReport = await interviewReportModel
        .findOne({ _id: req.params.interviewId, user: req.user.id })
        .select("+mockQuestions")

    if (!interviewReport) {
        return res.status(404).json({ message: "Interview report not found." })
    }
    if (interviewReport.mockQuestions.length >= MAX_BANK_SIZE) {
        return res.status(400).json({ message: `This plan already has ${MAX_BANK_SIZE} practice questions. Create a new plan for more.` })
    }

    // Tell the AI what already exists so the new batch doesn't repeat it (most recent 80 is plenty).
    const existingQuestions = [
        ...interviewReport.technicalQuestions,
        ...interviewReport.behavioralQuestions,
        ...interviewReport.mockQuestions
    ].map(q => q.question).slice(-80)

    const generated = await generateMockQuestions({
        resume: interviewReport.resume,
        selfDescription: interviewReport.selfDescription,
        jobDescription: interviewReport.jobDescription,
        skillGaps: interviewReport.skillGaps,
        existingQuestions
    })

    const batch = (interviewReport.mockQuestions.at(-1)?.batch || 0) + 1
    const room = MAX_BANK_SIZE - interviewReport.mockQuestions.length
    const newQuestions = generated.slice(0, room).map(q => ({ ...q, batch }))

    const updated = await interviewReportModel.findOneAndUpdate(
        { _id: interviewReport._id, user: req.user.id },
        { $push: { mockQuestions: { $each: newQuestions } } },
        { returnDocument: "after" }
    ).select("+mockQuestions")

    res.status(201).json({
        message: `${newQuestions.length} new practice questions added.`,
        added: newQuestions.length,
        questions: bankView(updated.mockQuestions)
    })
}

module.exports = { generateInterViewReportController, getInterviewReportByIdController, getAllInterviewReportsController, generateResumePdfController, deleteInterviewReportController, getResumePreviewController, updateProgressController, evaluateAnswerController, getMockQuestionsController, generateMockQuestionsController }
