const { rateLimit } = require("express-rate-limit")

const minutesUntil = (resetTime) =>
    Math.max(1, Math.ceil(((resetTime?.getTime?.() ?? Date.now()) - Date.now()) / 60000))

/**
 * New mock-question batches: each one is a Gemini call, so cap them per user (not per IP).
 * Must run after authUser so req.user is set.
 */
const mockQuestionsLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `mock-questions:${req.user.id}`,
    handler: (req, res) => {
        res.status(429).json({
            message: `You can generate new questions 5 times per hour. Try again in ${minutesUntil(req.rateLimit?.resetTime)} min.`,
            retryAfterMinutes: minutesUntil(req.rateLimit?.resetTime)
        })
    }
})

module.exports = { mockQuestionsLimiter }
