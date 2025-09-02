const express = require('express');
const router = express.Router();
const connection = require('../db');
const multer = require("multer");
const xlsx = require("xlsx");
const path = require("path");
const upload = multer({ dest: path.join(__dirname, '../uploads') });


//teacher going to manage a classroom
router.get("/teacher/:teacherId/manageClassroom",(req,res)=>{ 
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

router.post("/teacher/:teacherId/manageClassroom",(req,res)=>{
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



//view assigned exams by teacher
router.post("/teacher/:teacherId/manageClassroom/:classroomId/view_assigned_exams",(req,res)=>{
    let {teacherId,classroomId} = req.params;
    let all_exams = `SELECT * FROM exam WHERE teacherId = ? AND classroomId = ?`;
    connection.query(all_exams,[teacherId,classroomId],(err,result_exams)=>{
        if(err) throw err;
        res.render("view_assigned_exams",{exams : result_exams,teacherId,classroomId,teacherId});
    })
});

//view result
router.post("/teacher/:teacherId/manageClassroom/:classroomId/:examId/viewResult",(req,res)=>{
    let {teacherId, classroomId, examId} = req.params;
    let get_result = `SELECT * from exam_result WHERE examId = ?`;
    connection.query(get_result,[examId],(err,results)=>{
        if(err) throw err;
        console.log(results);
        res.render("view_result",{results});
    })
})

//creating new classroom by teacher
router.post("/teacher/:teacherId/manageClassroom/createClassroom",(req,res)=>{
    const {teacherId} =req.params;
    res.render("createClassroom",{teacherId : teacherId});
});

//adding teacher to a classroom
router.post("/teacher/:teacherId/manageClassroom/createClassroom/addteachertoclassroom",(req,res)=>{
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
                res.render("addstudents",{teacherId : teacherId,classroomId : classroomId,students : result_all_students, addedstudentIds : addedstudentIds, excelFile : null});
            })
        })
    })
});

router.get("/teacher/:teacherId/manageClassroom/createClassroom/addstudent/:classroomId",(req,res)=>{
    const {teacherId, classroomId} = req.params;
    let get_all_students = `SELECT * FROM student`;
    connection.query(get_all_students,(err, result_all_students)=>{
        let get_added_students = `SELECT studentId FROM classroom WHERE classroomId = ?`;
        connection.query(get_added_students,[classroomId],(err,result_added_students)=>{
            if (err) throw err;
            res.render("addstudents",{teacherId : teacherId,classroomId : classroomId,students : result_all_students, addedstudentIds : result_added_students, excelFile :null});
        })
    })
});

router.post(
  "/teacher/:teacherId/manageClassroom/:classroomId/addstudent/excel",
  upload.single("file"),
  (req, res) => {
    const { teacherId, classroomId } = req.params;

    console.log("✅ Excel upload route hit!");

    if (!req.file) {
      return res.send("⚠️ No file uploaded");
    }

    const filePath = req.file.path;
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const data = xlsx.utils.sheet_to_json(sheet);

    data.forEach((row) => {
      const studentId = row.PRN; // 👈 pick from PRN column only

      if (studentId) {
        // Verify student exists in student table
        const checkStudent = `SELECT studentId FROM student WHERE studentId = ?`;
        connection.query(checkStudent, [studentId], (err, results) => {
          if (err) {
            console.error("❌ Error checking student:", err);
            return;
          }

          if (results.length > 0) {
            // Student exists, insert into classroom
            const insertQuery = `INSERT INTO classroom (classroomId, studentId) VALUES (?, ?)`;
            connection.query(insertQuery, [classroomId, studentId], (err2) => {
              if (err2 && err2.code !== "ER_DUP_ENTRY") {
                console.error("❌ Insert error:", err2);
              }
            });
          } else {
            console.log(`⚠️ Student with PRN ${studentId} not found in student table`);
          }
        });
      }
    });

    // Redirect back after processing
    res.redirect(`/teacher/${teacherId}/manageClassroom/${classroomId}/viewstudents`);
  }
);


//adding a student manually to a classroom by teacher
router.post("/teacher/:teacherId/manageClassroom/:classroomId/addstudent/:studentId",(req,res)=>{
    const {teacherId , classroomId,studentId} = req.params;
    let insert_student = `INSERT INTO classroom VALUE(?,?)`;
    connection.query(insert_student,[classroomId,studentId],(err,result)=>{
        if(err) throw err;
        res.redirect(`/teacher/${teacherId}/manageClassroom/createClassroom/addstudent/${classroomId}`);
    })
});

//adding students through excel
// router.post("/teacher/:teacherId/manageClassroom/:classroomId/addstudent/excel", 
//     upload.single("file"), (req, res) => {
//     const { teacherId, classroomId } = req.params;
//     console.log("Came into route");
//     if (!req.file) {
//         return res.send("No file uploaded");
//     }

//     const filePath = req.file.path;
//     const workbook = xlsx.readFile(filePath);
//     const sheetName = workbook.SheetNames[0];
//     const sheet = workbook.Sheets[sheetName];
//     const data = xlsx.utils.sheet_to_json(sheet);

//     // Expecting Excel file with column "studentId"
//     data.forEach(row => {
//         if (row.studentId) {
//             const insertQuery = `INSERT INTO classroom (classroomId, studentId) VALUES (?, ?)`;
//             connection.query(insertQuery, [classroomId, row.studentId], (err) => {
//                 if (err && err.code !== "ER_DUP_ENTRY") throw err;
//             });
//         }
//     });

//     // Redirect back to view students page
//     res.redirect(`/teacher/${teacherId}/manageClassroom/${classroomId}/viewstudents`);
// });

//Classrooom creation done by teacher
router.post("/teacher/:teacherId/manageClassroom/createClassroom/addstudentstoclass",(req,res)=>{
    const {teacherId} = req.params;
    res.redirect(`/teacher/${teacherId}`);
});

//View Classroom by teacher
router.post("/teacher/:teacherId/manageClassroom/:classroomId/viewstudents", (req, res) => {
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
router.post("/teacher/:teacherId/manageClassroom/:classroomId/viewstudents/:studentId/remove", (req, res) => {
    const { teacherId, classroomId, studentId } = req.params;
    let remove_student_query = `DELETE FROM classroom WHERE classroomId = ? AND studentId = ?`;
    connection.query(remove_student_query, [classroomId, studentId], (err, result) => {
        if (err) throw err;
        res.redirect(`/teacher/${teacherId}/manageClassroom/${classroomId}/viewstudents`);
    });
});

router.get("/teacher/:teacherId/manageClassroom/:classroomId/viewstudents", (req, res) => {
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
router.post("/teacher/:teacherId/manageClassroom/:classroomId/deleteclassroom",(req,res)=>{
    const {teacherId, classroomId} = req.params;
    let from_manageclassroom = `DELETE FROM manageclassroom WHERE classroomId = ? AND teacherId = ?`;
    let from_exam = `DELETE FROM ongoing_examclassroom WHERE classroomId = ? AND teacherId = ?`;
    connection.query(from_manageclassroom,[classroomId,teacherId],(err,result_deleted)=>{
        if (err) throw err;
        res.redirect(`/teacher/${teacherId}/manageClassroom`);
    })
});


module.exports = router;
