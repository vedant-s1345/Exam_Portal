const express = require('express');
const router = express.Router();
const connection = require('../db');

// Student login
router.get("/student_login",(req,res)=>{
    res.render("student_login",{message : null});
});

router.post("/student_login", (req, res) => {
    const { email, password } = req.body;
    console.log(email);
    console.log(password);
    let q = `SELECT * FROM student WHERE email = ?`; 

    connection.query(q, [email], (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            const student = result[0];
            if (password === student.password) {
                
                res.redirect(`/student/${student.studentId}`);
            } else {
                return res.render("student_login", { message: "Invalid Password" });
            }
        } else {
            return res.render("student_login", { message: "No such student found" });
        }
    });
});

// Student logout
router.post("/student/:studentId/logout", (req, res) => {
    res.redirect("/student_login");
});

// Student signup
router.get("/student_signup",(req,res)=>{
    res.render("student_signup");
});

router.post("/student_signup",(req,res)=>{
    const {studentId,username,email,password} = req.body;
    let removeduplicate = `DELETE FROM student WHERE studentId = ?`;
    let q = `INSERT INTO student(studentId,username, password,status,email) VALUES(?,?,?,"INACTIVE",?) `;
    try{
        connection.query(removeduplicate, [studentId],(err,res)=>{
            if(err){
                console.log("Student does not exist previously.");
            }
        });
        connection.query(q,[studentId,username,password,email],()=>{
            res.redirect("/student_login");
        });
    }catch(err){
        alert(err);
    }
});

//student home page
router.get("/student/:studentId", (req, res) => {
    const { studentId } = req.params;
    const message = req.query.message || null;
    const messageExamId = req.query.examId || null;

    let get_student = `SELECT * FROM student WHERE studentId = ?`;
    let get_examId = `SELECT DISTINCT examId FROM ongoing_exam WHERE studentId = ? AND status = "Not Attempted"`;
    let get_exam_details = `SELECT examId, teacherId, classroomId, subject FROM exam WHERE examId = ?`;

    connection.query(get_student, [studentId], (err, result) => {
        if (err) throw err;
        if (result.length > 0) {
            connection.query(get_examId, [studentId], (err, result_examIds) => {
                if (err) throw err;

                let exam_details_promises = result_examIds.map(exam => {
                    return new Promise((resolve, reject) => {
                        connection.query(get_exam_details, [exam.examId], (err, result_exam_details) => {
                            if (err) return reject(err);
                            resolve(result_exam_details[0]);
                        });
                    });
                });

                Promise.all(exam_details_promises)
                    .then(exam_details => {
                        res.render("student_home", {
                            student: result[0],
                            exams: exam_details,
                            message,
                            messageExamId
                        });
                    })
                    .catch(err => {
                        console.error(err);
                        res.render("student_home", { student: result[0], exams: [], message: null, messageExamId: null });
                    });
            });
        } else {
            res.redirect(`/student_login`);
        }
    });
});

module.exports = router;
