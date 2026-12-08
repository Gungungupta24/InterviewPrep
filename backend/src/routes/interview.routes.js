const express = require("express")
const authMiddleware = require("../middlewares/auth.middleware")
const interViewController = require("../controllers/interview.controller")
const upload = require("../middlewares/file.middleware")

const interviewRouter = express.Router()

/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self description, resume pdf and job description.
 * @access private
 */
interviewRouter.post("/", authMiddleware.authUser, upload.single("resume"), interViewController.generateInterViewReportController)

module.exports = interviewRouter