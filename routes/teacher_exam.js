const express = require('express');
const router = express.Router();
const connection = require('../db');
const multer = require('multer');
const upload = multer({ dest: "uploads/" });
const xlsx = require("xlsx");


//teacher adding a test
router.post("/teacher/:teacherId/manageClassroom/:classroomId/createtest",(req,res)=>{
    const {teacherId, classroomId} = req.params;
    let get_teacher = `SELECT * FROM  teacher WHERE teacherID = ?`;
    connection.query(get_teacher,[teacherId],(err,result_teacher)=>{
        if (err) throw err;
        res.render("createtest",{teacher : result_teacher[0], classroomId : classroomId});
    })
});

//creating test by teacher
router.post("/teacher/:teacherId/manageClassroom/:classroomId/createtest/addtest",(req,res)=>{
    let {examId,teacherId,classroomId,subject,number_of_questions,marks,duration,status} = req.body;
    let insert_exam = `INSERT INTO exam VALUE(?,?,?,?,?,?,?,?)`;
    connection.query(insert_exam, [examId,teacherId,classroomId,subject,number_of_questions,marks,duration,status],(err,result_insertion)=>{
        if(err) throw err;
        const {teacherId} = req.params;
        res.redirect(`/teacher/${teacherId}/manageClassroom/${classroomId}/createtest/uploadQuestions?examId=${examId}`);
    })
});

//upload a test by teacher 
router.get("/teacher/:teacherId/manageClassroom/:classroomId/createtest/uploadQuestions", (req, res) => {
    const { teacherId, classroomId } = req.params;
    const { examId } = req.query; 
    if (!examId) {
        return res.status(400).send("Exam ID is required.");
    }
    res.render("uploadQuestions", { teacherId, classroomId, examId });
});


router.post("/teacher/:teacherId/manageClassroom/:classroomId/createtest/uploadQuestions", upload.single("file"), (req, res) => {
    const { teacherId, classroomId } = req.params;
    const { examId } = req.body;
    const filePath = req.file.path;

    if (!examId) {
        return res.status(400).send("Exam ID is required.");
    }
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const data = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    if (!data.length) {
        return res.status(400).send("No questions found in the file.");
    }
    const insertQuery = `
        INSERT INTO questions (questionId,examId, question_text, optionA, optionB, optionC, optionD, correct_answer)
        VALUES ?
    `;

    let questionId = 1;

    const values = data.map(row => [
        questionId++,
        examId,
        row.question_text,
        row.optionA,
        row.optionB,
        row.optionC,
        row.optionD,
        row.correct_option
    ]);

    connection.query(insertQuery, [values], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).send("Error inserting questions");
        }

        res.redirect(`/teacher/${teacherId}/manageClassroom`)
    });
});

module.exports = router;
