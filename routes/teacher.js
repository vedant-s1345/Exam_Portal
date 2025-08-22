const express = require('express');
const router = express.Router();
const connection = require('../db');

// Teacher login
router.get("/teacher_login",(req,res)=>{
    res.render("teacher_login",{message : null});
});

router.post("/teacher_login",(req,res)=>{
    const {username,password} = req.body;
    let q=`SELECT * FROM Teacher WHERE username = ?`;
    let update_status = `UPDATE teacher SET status = 'ACTIVE' WHERE username = ?`;

    connection.query(q,[username] , (err, result)=>{
        if (err) throw err;
        if (result.length > 0) {
            const teacher = result[0];
            if(password == teacher.password && teacher.status == "INACTIVE"){
                connection.query(update_status,[username],()=>{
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

// Teacher signup
router.get("/teacher_signup",(req,res)=>{
    res.render("teacher_signup");
});

router.post("/teacher_signup",(req,res)=>{
    let {teacherId,username,password} = req.body;
    let q = `INSERT INTO teacher(teacherId,username, password) VALUES(?,?,?) `;
    try{
        connection.query(q,[teacherId,username,password],()=>{
            res.render("teacher_login",{message : "Login Again"});
        });
    }catch(err){
        alert(err);
    }
});

// Teacher logout
router.post("/teacher/:teacherId/logout",(req,res)=>{
    let {teacherId} = req.params;
    let update_status = `UPDATE teacher SET status = "INACTIVE" WHERE teacherId = ?`;
    connection.query(update_status,[teacherId],()=>{
        res.redirect(`/teacher_login`);
    })
});

//teacher home page
router.get("/teacher/:teacherId",(req,res)=>{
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

module.exports = router;
