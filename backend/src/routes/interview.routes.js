const express = require("express")
const authMiddleware = require("../middlewares/auth.middleware")
const interviewController = require("../controllers/interview.controller")
const upload = require("../middlewares/file.middleware")
const { mockQuestionsLimiter } = require("../middlewares/rateLimit.middleware")

const interviewRouter = express.Router()



/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self description,resume pdf and job description.
 * @access private
 */
interviewRouter.post("/", authMiddleware.authUser, upload.single("resume"), interviewController.generateInterViewReportController)

/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by interviewId.
 * @access private
 */
interviewRouter.get("/report/:interviewId", authMiddleware.authUser, interviewController.getInterviewReportByIdController)


/**
 * @route DELETE /api/interview/report/:interviewId
 * @description delete an interview report of the logged in user.
 * @access private
 */
interviewRouter.delete("/report/:interviewId", authMiddleware.authUser, interviewController.deleteInterviewReportController)


/**
 * @route GET /api/interview/
 * @description get all interview reports of logged in user.
 * @access private
 */
interviewRouter.get("/", authMiddleware.authUser, interviewController.getAllInterviewReportsController)


/**
 * @route PATCH /api/interview/report/:interviewId/progress
 * @description tick or untick a roadmap task / practiced question.
 * @access private
 */
interviewRouter.patch("/report/:interviewId/progress", authMiddleware.authUser, interviewController.updateProgressController)


/**
 * @route POST /api/interview/report/:interviewId/evaluate
 * @description mock interview: AI feedback on the user's answer to one question.
 * @access private
 */
interviewRouter.post("/report/:interviewId/evaluate", authMiddleware.authUser, interviewController.evaluateAnswerController)


/**
 * @route GET /api/interview/report/:interviewId/mock-questions
 * @description mock interview question bank stored for this report (no AI call).
 * @access private
 */
interviewRouter.get("/report/:interviewId/mock-questions", authMiddleware.authUser, interviewController.getMockQuestionsController)


/**
 * @route POST /api/interview/report/:interviewId/mock-questions
 * @description generate a new batch of 15-20 mock questions with AI. Rate limited per user.
 * @access private
 */
interviewRouter.post("/report/:interviewId/mock-questions", authMiddleware.authUser, mockQuestionsLimiter, interviewController.generateMockQuestionsController)


/**
 * @route POST /api/interview/resume/preview/:interviewReportId
 * @description tailored resume as HTML for preview (cached; { regenerate: true } makes a new one).
 * @access private
 */
interviewRouter.post("/resume/preview/:interviewReportId", authMiddleware.authUser, interviewController.getResumePreviewController)


/**
 * @route POST /api/interview/resume/pdf/:interviewReportId
 * @description tailored resume as a PDF download (uses the cached preview when there is one).
 * @access private
 */
interviewRouter.post("/resume/pdf/:interviewReportId", authMiddleware.authUser, interviewController.generateResumePdfController)



module.exports = interviewRouter