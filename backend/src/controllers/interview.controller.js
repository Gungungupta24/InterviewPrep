const pdfParse = require("pdf-parse")
const mongoose = require("mongoose")
const generateInterviewReport = require("../services/ai.service")
const interViewReportModel = require("../models/interviewReport.model")
const interviewReportModel = require("../models/interviewReport.model")

async function getInterviewReportController(req, res){
    if(!mongoose.Types.ObjectId.isValid(req.params.interviewId)){
        return res.status(400).json({
            message: "Invalid interview report ID."
        })
    }

    const interviewReport = await interViewReportModel.findOne({
        _id: req.params.interviewId,
        user: req.user.id
    })

    if(!interviewReport){
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}

async function generateInterViewReportController(req, res){

   // const resumeContent = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText()
   const parser = new pdfParse.PDFParse({
        data: Uint8Array.from(req.file.buffer),
        verbosity: 0
    });

const resumeContent = await parser.getText();

await parser.destroy();
    const {selfDescription, jobDescription} = req.body

    const interViewReportByAi = await generateInterviewReport({
        resume: resumeContent.text,
        selfDescription,
        jobDescription
    })

    const interviewReport = await interViewReportModel.create({
        user: req.user.id,
        resume: resumeContent.text,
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
 * @description controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res){
    const interviewReports = await interviewReportMode.find({ user: req.user.id}).sort({createdAt: -1}).select("-resume -selfDescription -jobDescription -_v -techincalQuestions -behavioralQuestions -skillGaps -preparationPlan")

    res.status(200).json({
        message: "Interview reports fetched successfully",
        interviewReports
    })
}

module.exports = {
    generateInterViewReportController,
    getInterviewReportController,
    getAllInterviewReportsController
}