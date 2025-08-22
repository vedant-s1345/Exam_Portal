const express = require('express');
const router = express.Router();
const connection = require('../db');

// Student login
router.get("/student_login",(req,res)=>{
    res.render("student_login",{message : null});
});

router.post("/student_login",(req,res)=>{
    const {username,password} = req.body;
    let q=`SELECT * FROM Student WHERE username = ?`;
    let update_status = `UPDATE student SET status = 'ACTIVE' WHERE username = ?`;

    connection.query(q,[username] , (err, result)=>{
        if (err) throw err;
        if (result.length > 0) {
            const student = result[0];
            if(password == student.password && student.status == "INACTIVE"){
                connection.query(update_status,[username],()=>{
                    res.redirect(`/student/${student.studentId}`);
                })
            }
            else{
                res.render("student_login",{ message: "Invalid Username or Password" });
            }
        } else {
            res.render("student_login",{ message: "No such student found" });
        }
    })
});

// Student logout
router.post("/student/:studentId/logout",(req,res)=>{
    let {studentId} = req.params;
    let update_status = `UPDATE student SET status = "INACTIVE" WHERE studentId = ?`;
    connection.query(update_status,[studentId],()=>{
        res.redirect(`/student_login`);
    })
});

// Student signup
router.get("/student_signup",(req,res)=>{
    res.render("student_signup");
});

router.post("/student_signup",(req,res)=>{
    const {studentId,username,password} = req.body;
    let q = `INSERT INTO student(studentId,username, password) VALUES(?,?,?) `;
    try{
        connection.query(q,[studentId,username,password],()=>{
            res.redirect("/student_login");
        });
    }catch(err){
        alert(err);
    }
});

//student home page
router.get("/student/:studentId", (req, res) => {
    const { studentId } = req.params;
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
                        connection.query(get_exam_details, exam.examId, (err, result_exam_details) => {
                            if (err) return reject(err);
                            resolve(result_exam_details[0]);
                        });
                    });
                });

                Promise.all(exam_details_promises)
                    .then(exam_details => {
                        res.render("student_home", { student: result[0], exams: exam_details });
                    })
                    .catch(err => {
                        console.error(err);
                        res.render("student_home", { student: result[0], exams: [] });
                    });
            });
        } else {
            res.redirect(`/`);
        }
    });
});


module.exports = router;
