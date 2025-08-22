const express = require('express');
const router = express.Router();
const connection = require('../db');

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
router.post("/student/:studentId/:examId/startexam",(req,res)=>{
    const {studentId,examId} = req.params;
    let get_exam_details = `SELECT * FROM exam WHERE examId = ?`;
    let update_ongoing_exam = `UPDATE ongoing_exam SET status = "not completed" WHERE studentId = ? AND examId = ?`;
    let get_questions = `SELECT * FROM questions WHERE examId = ?`;
    connection.query(get_questions,[examId],(err,result_questions)=>{
        if(err) throw err;
        connection.query(update_ongoing_exam,[studentId,examId],(err,result_updated)=>{
            if (err) throw err;
            connection.query(get_exam_details,[examId],(err,result_exam_details)=>{
                exam = result_exam_details[0];
                res.render("exampage",{questions : result_questions,exam,studentId,examId});
            })
        })
    })
});

router.post("/student/:studentId/:examId/submitexam", (req, res) => {
    const { studentId, examId } = req.params;
    const { score } = req.body;
    let update_score_query = `UPDATE ongoing_exam SET result = ? , status = "completed" WHERE studentId = ? AND examId = ?`;
    let insert_result = `INSERT INTO exam_result(examId,studentId,result) VALUE(?,?,?)`;
    let delete_duplicate = `DELETE FROM exam_result WHERE result IS NULL `;

    connection.query(update_score_query, [score, studentId, examId], (err, result) => {
        if (err) {
            console.error(err);
        }
        connection.query(insert_result,[examId,studentId,score],(err,result_inserted)=>{
            if (err) throw err;
            connection.query(delete_duplicate,(err,result_deleted)=>{
                res.redirect(`/student/${studentId}`);
            })
            
        })
    });
});


module.exports = router;
