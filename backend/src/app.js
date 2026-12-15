const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")

const app = express()

// Render sits behind a proxy; needed so secure cookies work in production
app.set("trust proxy", 1)

// Allowed frontend origins: localhost for development plus the deployed Vercel site.
// Extra origins can be added with CLIENT_URL (comma-separated) on Render.
const allowedOrigins = [
    "http://localhost:5173",
    "https://interview-prep-ruddy-eta.vercel.app",
    ...(process.env.CLIENT_URL || "").split(",").map(o => o.trim().replace(/\/$/, "")).filter(Boolean)
]

app.use(express.json())
app.use(cookieParser())
app.use(cors({
    origin: allowedOrigins,
    credentials: true
}))

// require all the routes here
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")

// using all the routes here
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)

// Express 5 forwards errors thrown in async handlers here; always answer with JSON.
app.use((err, req, res, next) => {
    if (err.name === "CastError") {
        return res.status(404).json({ message: "Resource not found." })
    }
    if (err.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "File is too large. Maximum size is 5MB." })
    }
    const status = err.status || 500
    if (status >= 500) console.error(err)
    res.status(status).json({
        message: status >= 500 ? "Something went wrong. Please try again." : err.message
    })
})

app.get("/", (req, res) => {
    res.send("Backend server is running successfully!");
});
module.exports = app
