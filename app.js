const express = require('express');
const app = express();
const path = require("path");
const mysql = require('mysql2');
const multer = require('multer');
const xlsx = require('xlsx');
const { get } = require('http');
const upload = multer({ dest: "uploads/" });

app.use(express.urlencoded({extended:true}));
app.set("view engine","ejs");
app.set("views",path.join(__dirname,"/views"));
app.use(express.static('public'));
app.use(express.json());


const connection = mysql.createConnection({
    host : 'localhost',
    user : 'root',
    database : 'exam_portal',
    password : 'pass123'
});

//Student Logging Page
app.get("/student_login",(req,res)=>{
    res.render("student_login",{message : null});
});

app.post("/student_login",(req,res)=>{
    const {username,password} = req.body;
    let q=`SELECT * FROM Student WHERE username = ?`;
    let update_status = `UPDATE student SET status = 'ACTIVE' WHERE username = ?`;
    connection.query(q,[username] , (err, result)=>{
        if (err) throw err;
        if (result.length > 0) {
            const student = result[0];
            if(password == student.password && student.status == "INACTIVE"){
                connection.query(update_status,[username],(err,update)=>{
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

//student logout
app.post("/student/:studentId/logout",(req,res)=>{
    let {studentId} = req.params;
    let update_status = `UPDATE student SET status = "INACTIVE" WHERE studentId = ?`;
    connection.query(update_status,[studentId],(err,update)=>{
        if (err) throw err;
        res.redirect(`/student_login`);
    })
})

//student home page
app.get("/student/:studentId", (req, res) => {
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


//Student click on give exam button to go to guidelines page
app.post("/student/:studentId/:examId/giveexam",(req,res)=>{
    const {studentId, examId} = req.params;
    let get_exam = `SELECT * FROM exam WHERE examId = ?`;
    connection.query(get_exam,[examId],(err,result_exam)=>{
        if (err) throw err;
        exam = result_exam[0];
        res.render("guidelines",{exam,studentId});
    })
});

//students click on start exam button to go on exam page
app.post("/student/:studentId/:examId/startexam",(req,res)=>{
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

app.post("/student/:studentId/:examId/submitexam", (req, res) => {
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




//Student signup page
app.get("/student_signup",(req,res)=>{
    res.render("student_signup");
})

app.post("/student_signup",(req,res)=>{
    const {studentId,username,password} = req.body;
    let q = `INSERT INTO student(studentId,username, password) VALUE('${studentId}','${username}','${password}') `;
    try{
        connection.query(q,(err,result)=>{
            if(err) throw err;
            res.redirect("/student_login");
        });
    }catch(err){
        alert(err);
    }
});

//Teacher logging page
app.get("/teacher_login",(req,res)=>{
    res.render("teacher_login",{message : null});
});

app.post("/teacher_login",(req,res)=>{
    const {username,password} = req.body;
    let q=`SELECT * FROM Teacher WHERE username = ?`;
    let update_status = `UPDATE teacher SET status = 'ACTIVE' WHERE username = ?`;
    connection.query(q,[username] , (err, result)=>{
        if (err) throw err;
        if (result.length > 0) {
            const teacher = result[0];
            if(password == teacher.password && teacher.status == "INACTIVE"){
                connection.query(update_status,[username],(err,update)=>{
                    if (err) throw err;
                    res.redirect(`/teacher/${teacher.teacherId}`);
                })
            }
            else{
                res.render("teacher_login",{ message: "Invalid Username or Password" });
            }
        } else {
            res.render("teacher_login",{ message: "No such teacher found" });
        }
    })
});

//teacher home page
app.get("/teacher/:teacherId",(req,res)=>{
    const {teacherId} = req.params;
    let get_teacher = `SELECT * FROM teacher WHERE teacherId = ?`;
    let get_classrooms = `SELECT classroomId FROM manageclassroom WHERE teacherId = ?`;
    connection.query(get_teacher,[teacherId],(err,result_teacher)=>{
        if (err) throw err;
        if (result_teacher.length>0){
            connection.query(get_classrooms, [teacherId], (err, result_classrooms) => {
                if (err) throw err;

                res.render("teacher_home", { 
                    teacher: result_teacher[0], 
                    classrooms: result_classrooms 
                });
            });
        }else {
            res.send("Teacher not found");
        }
     })
})

//teacher going to manage a classroom
app.get("/teacher/:teacherId/manageClassroom",(req,res)=>{ 
    const {teacherId} = req.params;
    let get_classroomId = `SELECT classroomId FROM manageclassroom WHERE teacherId = ?`;
    
    connection.query(get_classroomId,[teacherId],(err,result_classroom)=>{
        if(err) throw err;
        let get_teacher = `SELECT * FROM teacher WHERE teacherId = ?`;
        connection.query(get_teacher,[teacherId],(err,result_teacher)=>{
            if (err) throw err;
            if (result_teacher.length>0){
                res.render("manage_classroom",{teacher : result_teacher[0], classrooms : result_classroom});
            }
        })
    })
});

app.post("/teacher/:teacherId/manageClassroom",(req,res)=>{
    const {teacherId} = req.params;
    let get_classroomId = `SELECT classroomId FROM manageclassroom WHERE teacherId = ?`;
    
    connection.query(get_classroomId,[teacherId],(err,result_classroom)=>{
        if(err) throw err;
        let get_teacher = `SELECT * FROM teacher WHERE teacherId = ?`;
        connection.query(get_teacher,[teacherId],(err,result_teacher)=>{
            if (err) throw err;
            if (result_teacher.length>0){
                res.render("manage_classroom",{teacher : result_teacher[0], classrooms : result_classroom});
            }
        })
    })
});

//teacher adding a test
app.post("/teacher/:teacherId/manageClassroom/:classroomId/createtest",(req,res)=>{
    const {teacherId, classroomId} = req.params;
    let get_teacher = `SELECT * FROM  teacher WHERE teacherID = ?`;
    connection.query(get_teacher,[teacherId],(err,result_teacher)=>{
        if (err) throw err;
        res.render("createtest",{teacher : result_teacher[0], classroomId : classroomId});
    })
});

//creating test by teacher
app.post("/teacher/:teacherId/manageClassroom/:classroomId/createtest/addtest",(req,res)=>{
    let {examId,teacherId,classroomId,subject,number_of_questions,marks,duration,status} = req.body;
    let insert_exam = `INSERT INTO exam VALUE(?,?,?,?,?,?,?,?)`;
    connection.query(insert_exam, [examId,teacherId,classroomId,subject,number_of_questions,marks,duration,status],(err,result_insertion)=>{
        if(err) throw err;
        const {teacherId} = req.params;
        res.redirect(`/teacher/${teacherId}/manageClassroom/${classroomId}/createtest/uploadQuestions?examId=${examId}`);
    })
});

//upload a test by teacher 
app.get("/teacher/:teacherId/manageClassroom/:classroomId/createtest/uploadQuestions", (req, res) => {
    const { teacherId, classroomId } = req.params;
    const { examId } = req.query; 
    if (!examId) {
        return res.status(400).send("Exam ID is required.");
    }
    res.render("uploadQuestions", { teacherId, classroomId, examId });
});


app.post("/teacher/:teacherId/manageClassroom/:classroomId/createtest/uploadQuestions", upload.single("file"), (req, res) => {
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


//view assigned exams by teacher
app.post("/teacher/:teacherId/manageClassroom/:classroomId/view_assigned_exams",(req,res)=>{
    let {teacherId,classroomId} = req.params;
    let all_exams = `SELECT * FROM exam WHERE teacherId = ? AND classroomId = ?`;
    connection.query(all_exams,[teacherId,classroomId],(err,result_exams)=>{
        if(err) throw err;
        res.render("view_assigned_exams",{exams : result_exams,teacherId,classroomId,teacherId});
    })
});

//view result
app.post("/teacher/:teacherId/manageClassroom/:classroomId/:examId/viewResult",(req,res)=>{
    let {teacherId, classroomId, examId} = req.params;
    let get_result = `SELECT * from exam_result WHERE examId = ?`;
    connection.query(get_result,[examId],(err,results)=>{
        if(err) throw err;
        console.log(results);
        res.render("view_result",{results});
    })
})

//creating new classroom by teacher
app.post("/teacher/:teacherId/manageClassroom/createClassroom",(req,res)=>{
    const {teacherId} =req.params;
    res.render("createClassroom",{teacherId : teacherId});
});

//adding teacher to a classroom
app.post("/teacher/:teacherId/manageClassroom/createClassroom/addteachertoclassroom",(req,res)=>{
    const {creatingteacherId,classroomId} = req.body;
    const {teacherId} = req.params;
    let insert_teacher = `INSERT INTO manageclassroom(teacherId,classroomId) VALUE(?,?)`;
    connection.query(insert_teacher,[creatingteacherId,classroomId],(err,result)=>{
        if (err) throw err;
        let get_all_students = `SELECT * FROM student`;
        connection.query(get_all_students,(err, result_all_students)=>{
            let get_added_students = `SELECT studentId FROM classroom WHERE classroomId = ?`;
            connection.query(get_added_students,[classroomId],(err,result_added_students)=>{
                if (err) throw err;
                const addedstudentIds = result_added_students.map(row => row.studentId);
                res.render("addstudents",{teacherId : teacherId,classroomId : classroomId,students : result_all_students, addedstudentIds : addedstudentIds});
            })
        })
    })
});

app.get("/teacher/:teacherId/manageClassroom/createClassroom/addstudent/:classroomId",(req,res)=>{
    const {teacherId, classroomId} = req.params;
    let get_all_students = `SELECT * FROM student`;
    connection.query(get_all_students,(err, result_all_students)=>{
        let get_added_students = `SELECT studentId FROM classroom WHERE classroomId = ?`;
        connection.query(get_added_students,[classroomId],(err,result_added_students)=>{
            if (err) throw err;
            res.render("addstudents",{teacherId : teacherId,classroomId : classroomId,students : result_all_students, addedstudentIds : result_added_students});
        })
    })
});

//adding a student to a classroom by teacher
app.post("/teacher/:teacherId/manageClassroom/:classroomId/addstudent/:studentId",(req,res)=>{
    const {teacherId , classroomId,studentId} = req.params;
    let insert_student = `INSERT INTO classroom VALUE(?,?)`;
    connection.query(insert_student,[classroomId,studentId],(err,result)=>{
        if(err) throw err;
        res.redirect(`/teacher/${teacherId}/manageClassroom/createClassroom/addstudent/${classroomId}`);
    })
});

//Classrooom creation done by teacher
app.post("/teacher/:teacherId/manageClassroom/createClassroom/addstudentstoclass",(req,res)=>{
    const {teacherId} = req.params;
    res.redirect(`/teacher/${teacherId}`);
})

//Teacher Sign up page
app.get("/teacher_signup",(req,res)=>{
    res.render("teacher_signup");
});

app.post("/teacher_signup",(req,res)=>{
    let {teacherId,username,password} = req.body;
    let q = `INSERT INTO teacher(teacherId,username, password) VALUES('${teacherId}','${username}','${password}') `;
    try{
        connection.query(q,(err,result)=>{
            if(err) throw err;
            res.render("teacher_login",{message : "Login Again"});
        });
    }catch(err){
        alert(err);
    }
});

//View Classroom by teacher
app.post("/teacher/:teacherId/manageClassroom/:classroomId/viewstudents", (req, res) => {
    const { teacherId, classroomId } = req.params;
    let get_students_in_class = `SELECT studentId FROM classroom WHERE classroomId = ?`;

    connection.query(get_students_in_class, [classroomId], (err, result_studentIds_in_class) => {
        if (err) {
            return res.send("Database error");
        }
        if (result_studentIds_in_class.length === 0) {
            return res.render("viewstudents", { teacherId, classroomId, students: [] });
        }
        const studentIds = result_studentIds_in_class.map(row => row.studentId);
        let get_student_details = `SELECT studentId, username FROM student WHERE studentId IN (?)`;
        connection.query(get_student_details, [studentIds], (err, result_students) => {
            if (err) throw err;
            res.render("viewstudents", { teacherId, classroomId, students: result_students });
        });
    });
});

//remove student from classroom by teacher
app.post("/teacher/:teacherId/manageClassroom/:classroomId/viewstudents/:studentId/remove", (req, res) => {
    const { teacherId, classroomId, studentId } = req.params;
    let remove_student_query = `DELETE FROM classroom WHERE classroomId = ? AND studentId = ?`;
    connection.query(remove_student_query, [classroomId, studentId], (err, result) => {
        if (err) throw err;
        res.redirect(`/teacher/${teacherId}/manageClassroom/${classroomId}/viewstudents`);
    });
});

app.get("/teacher/:teacherId/manageClassroom/:classroomId/viewstudents", (req, res) => {
    const { teacherId, classroomId } = req.params;
    let get_students_in_class = `SELECT studentId FROM classroom WHERE classroomId = ?`;
    connection.query(get_students_in_class, [classroomId], (err, result_studentIds_in_class) => {
        if (err) throw err;
        if (result_studentIds_in_class.length === 0) {
            return res.render("viewstudents", { teacherId, classroomId, students: [] });
        }
        const studentIds = result_studentIds_in_class.map(row => row.studentId);
        let get_student_details = `SELECT studentId, username FROM student WHERE studentId IN (?)`;
        connection.query(get_student_details, [studentIds], (err, result_students) => {
            if (err) throw err;
            res.render("viewstudents", { teacherId, classroomId, students: result_students });
        });
    });
});

//delete classroom by teacher
app.post("/teacher/:teacherId/manageClassroom/:classroomId/deleteclassroom",(req,res)=>{
    const {teacherId, classroomId} = req.params;
    let delete_query = `DELETE FROM manageclassroom WHERE classroomId = ? AND teacherId = ?`;
    connection.query(delete_query,[classroomId,teacherId],(err,result_deleted)=>{
        if (err) throw err;
        res.redirect(`/teacher/${teacherId}/manageClassroom`);
    })
});

//teacher logout
app.post("/teacher/:teacherId/logout",(req,res)=>{
    let {teacherId} = req.params;
    let update_status = `UPDATE teacher SET status = "INACTIVE" WHERE teacherId = ?`;
    connection.query(update_status,[teacherId],(err,update)=>{
        if (err) throw err;
        res.redirect(`/teacher_login`);
    })
})

const PORT = process.env.PORT || 3000;

app.listen(PORT,()=>{
    console.log("Server is running");
});

app.get("/",(req,res)=>{
    res.render("profession");
})