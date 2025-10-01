const express = require('express');
const router = express.Router();
const connection = require('../db');
const nodemailer = require("nodemailer");

//Student click on give exam button to go to guidelines page
router.post("/student/:studentId/:examId/giveexam",(req,res)=>{
    const {studentId, examId} = req.params;
    let get_exam = `SELECT * FROM exam WHERE examId = ?`;
    connection.query(get_exam,[examId],(err,result_exam)=>{
        if (err) throw err;
        exam = result_exam[0];
        res.render("guidelines",{exam,studentId});
    })
});

//students click on start exam button to go on exam page
router.post("/student/:studentId/:examId/startexam", async (req, res) => {
    const { studentId, examId } = req.params;

    try {
        // Fetch questions
        const [questions] = await connection.promise().query(
            "SELECT * FROM questions WHERE examId = ?", [examId]
        );

        // Update ongoing_exam status
        await connection.promise().query(
            "UPDATE ongoing_exam SET status = 'not completed' WHERE studentId = ? AND examId = ?", 
            [studentId, examId]
        );

        // Fetch exam details
        const [examResult] = await connection.promise().query(
            "SELECT * FROM exam WHERE examId = ?", [examId]
        );

        if (!examResult.length) {
            return res.send("Exam not found!");
        }

        const exam = examResult[0];
        // Render page
        res.render("exampage", { questions, exam, studentId, examId });

    } catch (err) {
        console.error(err);
        res.status(500).send("Server error");
    }
});


//submit the exam
router.post("/student/:studentId/:examId/submitexam", (req, res) => {
    const { studentId, examId } = req.params;
    const { score } = req.body;
    if (!Number.isInteger(Number(score))) {
        console.log("Invalid score received:", score);
        return res.redirect(`/student/${studentId}`);
    }

    let update_score_query = `UPDATE ongoing_exam SET result = ? , status = "completed" WHERE studentId = ? AND examId = ?`;
    let insert_result = `INSERT INTO exam_result(examId,studentId,result) VALUE(?,?,?)`;
    let delete_duplicate = `DELETE FROM exam_result WHERE result IS NULL`;
    let get_email_query = `SELECT email, username FROM student WHERE studentId = ?`;

    connection.query(update_score_query, [score, studentId, examId], (err) => {
        if (err) {
            console.error(err);
            return res.status(500).send("Error updating score");
        }
        connection.query(insert_result, [examId, studentId, score], (err) => {
            if (err) {
                console.error(err);
                return res.status(500).send("Error inserting result");
            }
            connection.query(delete_duplicate, (err) => {
                if (err) console.error(err);

                connection.query(get_email_query, [studentId], (err, rows) => {
                    if (err) {
                        console.error(err);
                        return res.redirect(`/student/${studentId}`);
                    }

                    if (rows.length > 0) {
                        const { email, username } = rows[0];

                        let transporter = nodemailer.createTransport({
                            service: "gmail",
                            auth: {
                                user: "deorechaitanya00@gmail.com",
                                pass: "jeue wnbs hdmc zzwy"   //enter passkey
                            }
                        });

                        let mailOptions = {
                            from: "deorechaitanya00@gmail.com",
                            to: email,
                            subject: "Exam Result Notification",
                            text: `Hello ${username},\n\nYour result for exam ${examId} is ${score}.\n\nRegards,\nExam Portal`
                        };

                        transporter.sendMail(mailOptions, (error, info) => {
                            if (error) {
                                console.error("Error sending email:", error);
                            } else {
                                console.log("Email sent:", info.response);
                            }
                            res.redirect(`/student/${studentId}`);
                        });
                    } else {
                        res.redirect(`/student/${studentId}`);
                    }
                });
            });
        });
    });
});



module.exports = router;
