const pdfParse = require("pdf-parse")
const mongoose = require("mongoose")
const mammoth = require("mammoth")
const generateInterviewReport = require("../services/ai.service")
const interViewReportModel = require("../models/interviewReport.model")
const interviewReportModel = require("../models/interviewReport.model")

async function extractResumeText(file){
    if(!file){
        return ""
    }

    const extension = file.originalname.split(".").pop().toLowerCase()

    if(extension === "pdf"){
        const parser = new pdfParse.PDFParse({
            data: Uint8Array.from(file.buffer),
            verbosity: 0
        })

        try{
            const result = await parser.getText()
            return result.text.trim()
        }finally{
            await parser.destroy()
        }
    }

    if(extension === "docx"){
        const result = await mammoth.extractRawText({ buffer: file.buffer })
        return result.value.trim()
    }

    const error = new Error("Please upload your resume as a PDF or DOCX file.")
    error.status = 400
    throw error
}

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
    const {selfDescription, jobDescription} = req.body
    let resumeText

    try{
        resumeText = await extractResumeText(req.file)
    }catch(error){
        if(error.status === 400){
            return res.status(400).json({
                message: error.message
            })
        }

        return res.status(400).json({
            message: "We couldn't read this resume. Please check that it is a valid PDF or DOCX file."
        })
    }

    if(!jobDescription?.trim()){
        return res.status(400).json({
            message: "Please provide the target job description."
        })
    }

    if(!resumeText && !selfDescription?.trim()){
        return res.status(400).json({
            message: "Upload a PDF or DOCX resume, or provide a self-description."
        })
    }

    if(req.file && !resumeText){
        return res.status(400).json({
            message: "No readable text was found in the uploaded resume."
        })
    }

    const interViewReportByAi = await generateInterviewReport({
        resume: resumeText,
        selfDescription,
        jobDescription
    })

    const interviewReport = await interViewReportModel.create({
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
 * @description controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res){
    const interviewReports = await interviewReportModel.find({ user: req.user.id}).sort({createdAt: -1}).select("-resume -selfDescription -jobDescription -_v -techincalQuestions -behavioralQuestions -skillGaps -preparationPlan")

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