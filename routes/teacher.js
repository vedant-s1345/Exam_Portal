const express = require('express');
const router = express.Router();
const connection = require('../db');

// Teacher login
router.get("/teacher_login",(req,res)=>{
    res.render("teacher_login",{message : null});
});

router.post("/teacher_login", (req, res) => {
    const { email, password } = req.body;
    let q = `SELECT * FROM teacher WHERE email = ?`;

    connection.query(q, [email], (err, result) => {
        if (err) throw err;

        if (result.length > 0) {
            const teacher = result[0];
            if (password === teacher.password) {
                return res.redirect(`/teacher/${teacher.teacherId}`);
            } else {
                return res.render("teacher_login", { message: "Invalid password" });
            }
        } else {
            return res.render("teacher_login", { message: "No such teacher found" });
        }
    });
});

// Teacher signup
router.get("/teacher_signup",(req,res)=>{
    res.render("teacher_signup");
});

router.post("/teacher_signup",(req,res)=>{
    let {teacherId,username,email,password} = req.body;
    let removeduplicate = `DELETE FROM teacher WHERE teacherId = ?`;
    let q = `INSERT INTO teacher(teacherId,username, password, status,email) VALUES(?,?,?, "INACTIVE",?) `;
    try{
        connection.query(removeduplicate, [teacherId],(err,res)=>{
            if(err){
                console.log("Teacher does not exist previously.");
            }
        });
        connection.query(q,[teacherId,username,password,email],()=>{
            res.render("teacher_login",{message : "Login Again"});
        });
    }catch(err){
        alert(err);
    }
});

// Teacher logout
router.post("/teacher/:teacherId/logout", (req, res) => {
    res.redirect("/teacher_login");
});

//teacher home page
router.get("/teacher/:teacherId", (req, res) => {
    const { teacherId } = req.params;

    let get_teacher = `SELECT * FROM teacher WHERE teacherId = ?`;
    let get_classrooms = `SELECT classroomId FROM manageclassroom WHERE teacherId = ?`;

    connection.query(get_teacher, [teacherId], (err, result_teacher) => {
        if (err) throw err;
        if (result_teacher.length > 0) {
            connection.query(get_classrooms, [teacherId], (err, result_classrooms) => {
                if (err) throw err;
                res.render("teacher_home", {
                    teacher: result_teacher[0],
                    classrooms: result_classrooms
                });
            });
        } else {
            res.send("Teacher not found");
        }
    });
});

module.exports = router;
