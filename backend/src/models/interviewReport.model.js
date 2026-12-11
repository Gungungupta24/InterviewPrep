const mongoose = require('mongoose');


const technicalQuestionSchema = new mongoose.Schema({
    question:{
        type: String,
        required: [true, "Technical question is required"]
    },
    intention:{
        type: String,
        required: [true, "Intention is required"]
    },
    answer: {
        type: String,
        required: [true, "Answer is required"]
    }
},{
    _id: false
})

const behavioralQuestionSchema = new mongoose.Schema({
    question:{
        type: String,
        required: [true, "Technical question is required"]
    },
    intention:{
        type: String,
        required: [true, "Intention is required"]
    },
    answer: {
        type: String,
        required: [true, "Answer is required"]
    }
},{
    _id: false
})

const skillGapSchema = new mongoose.Schema({
    skill: {
        type: String,
        required: [true, "Skill is required"]
    },
    severity: {
        type: String,
        enum: ["low", "medium", "high"],
        required: [true, "Severity is required"]
    }
},{
    _id: false
})

const preparationPlanSchema = new mongoose.Schema({
    day:{
        type: Number,
        required: [true, "Day is required"]
    },
    focus:{
        type: String,
        required: [true, "Focus is required"]
    },
    tasks: [{
        type: String,
        required: [true, "Task is required"]
    }]
})

// Extra mock-interview questions, generated in batches on demand (kept apart from the report's own questions).
const mockQuestionSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ["technical", "behavioral"],
        required: true
    },
    question: { type: String, required: true },
    intention: { type: String, required: true },
    answer: { type: String, required: true },
    practiced: { type: Boolean, default: false },
    batch: { type: Number, default: 1 }
},{
    timestamps: { createdAt: true, updatedAt: false }
})

const interviewReportSchema = new mongoose.Schema({
    jobDescription:{
        type: String,
        required: [true, "job description is required"]
    },
    resume: {
        type: String,
    },
    selfDescription: {
        type: String,
    },
    matchScore: {
        type: Number,
        min: 0,
        max: 100,
    },
    technicalQuestions : [technicalQuestionSchema],
    behavioralQuestions: [behavioralQuestionSchema],
    skillGaps: [skillGapSchema],
    preparationPlan: [preparationPlanSchema],
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users"
    },
    title:{
        type: String,
        required: [true, "Job title is required"]
    },
    // Checklist state. Keys: "d<day>-t<taskIndex>" for roadmap tasks,
    // "technical-<i>" / "behavioral-<i>" for questions practiced.
    progress: {
        completedTasks: { type: [String], default: [] },
        practicedQuestions: { type: [String], default: [] }
    },
    // Last generated tailored resume. Large, so only loaded when asked for.
    resumeHtml: {
        type: String,
        select: false
    },
    // Mock interview question bank. Only loaded by the mock-question endpoints.
    mockQuestions: {
        type: [mockQuestionSchema],
        default: [],
        select: false
    }
},{
    timestamps: true
})

const interviewReportModel = mongoose.model("InterviewReport", interviewReportSchema);
module.exports = interviewReportModel;