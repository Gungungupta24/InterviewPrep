const pdfParse = require("pdf-parse")
const generateInterviewReport = require("../services/ai.service")
const interViewReportModel = require("../models/interviewReport.model")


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


module.exports = { generateInterViewReportController }