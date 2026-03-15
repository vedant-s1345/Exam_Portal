const express = require('express');
const router = express.Router();
const connection = require('../db');
const nodemailer = require("nodemailer");

// ─────────────────────────────────────────────
// Student clicks "Give Exam" → go to guidelines
// Checks: (1) already attempted, (2) in-progress/resume
// ─────────────────────────────────────────────
router.post("/student/:studentId/:examId/giveexam", async (req, res) => {
    const { studentId, examId } = req.params;

    try {
        // 1. One attempt rule — check if result already exists
        const [existingResult] = await connection.promise().query(
            "SELECT * FROM exam_result WHERE studentId = ? AND examId = ?",
            [studentId, examId]
        );
        if (existingResult.length > 0) {
            return res.redirect(`/student/${studentId}?message=already_attempted&examId=${examId}`);
        }

        // 2. Check for an in-progress session (resume)
        const [sessions] = await connection.promise().query(
            "SELECT * FROM exam_session WHERE studentId = ? AND examId = ?",
            [studentId, examId]
        );

        const isResuming = sessions.length > 0 && sessions[0].status === 'in_progress';
        let answeredCount = 0;
        if (isResuming && sessions[0].saved_answers) {
            const saved = JSON.parse(sessions[0].saved_answers);
            answeredCount = saved.filter(a => a !== null).length;
        }

        // 3. Fetch exam details
        const [examResult] = await connection.promise().query(
            "SELECT * FROM exam WHERE examId = ?", [examId]
        );
        if (!examResult.length) return res.send("Exam not found!");

        res.render("guidelines", {
            exam: examResult[0],
            studentId,
            isResuming,
            answeredCount
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
});


// ─────────────────────────────────────────────
// Student clicks "Start/Resume Exam"
// Creates or resumes exam_session, loads saved answers
// ─────────────────────────────────────────────
router.post("/student/:studentId/:examId/startexam", async (req, res) => {
    const { studentId, examId } = req.params;

    try {
        const [questions] = await connection.promise().query(
            "SELECT * FROM questions WHERE examId = ?", [examId]
        );

        const [sessions] = await connection.promise().query(
            "SELECT * FROM exam_session WHERE studentId = ? AND examId = ?",
            [studentId, examId]
        );

        let savedAnswers = new Array(questions.length).fill(null);

        if (sessions.length > 0) {
            // Resume: restore saved answers
            if (sessions[0].saved_answers) {
                const parsed = JSON.parse(sessions[0].saved_answers);
                while (parsed.length < questions.length) parsed.push(null);
                savedAnswers = parsed.slice(0, questions.length);
            }
            await connection.promise().query(
                "UPDATE exam_session SET updated_at = NOW() WHERE studentId = ? AND examId = ?",
                [studentId, examId]
            );
        } else {
            // New session: create lock record
            await connection.promise().query(
                "INSERT INTO exam_session (studentId, examId, status, saved_answers) VALUES (?, ?, 'in_progress', ?)",
                [studentId, examId, JSON.stringify(savedAnswers)]
            );
        }

        await connection.promise().query(
            "UPDATE ongoing_exam SET status = 'not completed' WHERE studentId = ? AND examId = ?",
            [studentId, examId]
        );

        const [examResult] = await connection.promise().query(
            "SELECT * FROM exam WHERE examId = ?", [examId]
        );
        if (!examResult.length) return res.send("Exam not found!");

        res.render("exampage", {
            questions,
            exam: examResult[0],
            studentId,
            examId,
            savedAnswers
        });

    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
});


// ─────────────────────────────────────────────
// Auto-save: called every 30s from frontend
// ─────────────────────────────────────────────
router.post("/student/:studentId/:examId/autosave", async (req, res) => {
    const { studentId, examId } = req.params;
    const { answers } = req.body;

    try {
        await connection.promise().query(
            "UPDATE exam_session SET saved_answers = ?, updated_at = NOW() WHERE studentId = ? AND examId = ?",
            [JSON.stringify(answers), studentId, examId]
        );
        res.json({ success: true });
    } catch (err) {
        console.error("Auto-save error:", err);
        res.status(500).json({ success: false });
    }
});


// ─────────────────────────────────────────────
// Submit exam
// ─────────────────────────────────────────────
router.post("/student/:studentId/:examId/submitexam", async (req, res) => {
    const { studentId, examId } = req.params;
    const { score } = req.body;

    if (!Number.isInteger(Number(score))) {
        console.log("Invalid score received:", score);
        return res.redirect(`/student/${studentId}`);
    }

    try {
        await connection.promise().query(
            `UPDATE ongoing_exam SET result = ?, status = 'completed' WHERE studentId = ? AND examId = ?`,
            [score, studentId, examId]
        );

        await connection.promise().query(
            `INSERT IGNORE INTO exam_result (examId, studentId, result) VALUES (?, ?, ?)`,
            [examId, studentId, score]
        );

        await connection.promise().query(
            `DELETE FROM exam_result WHERE result IS NULL`
        );

        // Mark session as completed and clear saved answers
        await connection.promise().query(
            `UPDATE exam_session SET status = 'completed', saved_answers = NULL WHERE studentId = ? AND examId = ?`,
            [studentId, examId]
        );

        // Send result email
        const [rows] = await connection.promise().query(
            "SELECT email, username FROM student WHERE studentId = ?", [studentId]
        );

        if (rows.length > 0) {
            const { email, username } = rows[0];
            let transporter = nodemailer.createTransport({
                service: "gmail",
                auth: { user: "deorechaitanya00@gmail.com", pass: "" }
            });
            transporter.sendMail({
                from: "deorechaitanya00@gmail.com",
                to: email,
                subject: "Exam Result Notification",
                text: `Hello ${username},\n\nYour result for exam ${examId} is ${score}.\n\nRegards,\nExam Portal`
            }, (error, info) => {
                if (error) console.error("Error sending email:", error);
                else console.log("Email sent:", info.response);
            });
        }

        res.redirect(`/student/${studentId}`);

    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
});


module.exports = router;
