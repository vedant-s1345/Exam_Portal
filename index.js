const express = require('express');
const app = express();
const path = require("path");
const mysql = require('mysql2');

app.use(express.urlencoded({extended:true}));
app.set("view engine","ejs");
app.set("views",path.join(__dirname,"/views"));

const connection = mysql.createConnection({
    host : 'localhost',
    user : 'root',
    database : 'exam_portal',
    password : 'pass123'
});

app.get("/",(req,res)=>{
    res.render("profession.ejs");
});


//Student Logging Page
app.get("/student_login",(req,res)=>{
    res.render("student_login",{message : null});
});

app.post("/student_login",(req,res)=>{
    const {username,password} = req.body;
    let q=`SELECT * FROM Student WHERE username = ?`;
    connection.query(q,[username] , (err, result)=>{
        if (err) throw err;
        if (result.length > 0) {
            const student = result[0];
            if(password == student.Password){
                // res.send("Inside page");
                res.render("student_home",{student});
            }
            else{
                res.render("student_login",{ message: "Invalid Username or Password" });
            }
        } else {
            res.render("student_login",{ message: "No such student found" });
        }
    })
});

//Student signup page
app.get("/student_signup",(req,res)=>{
    res.render("student_signup");
})

app.post("/student_signup",(req,res)=>{
    const {username,password} = req.body;
    let q = `INSERT INTO Student(Username, Password) VALUE('${username}','${password}') `;
    try{
        connection.query(q,(err,result)=>{
            if(err) throw err;
            console.log("Student inserted");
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
    connection.query(q,[username] , (err, result)=>{
        if (err) throw err;
        if (result.length > 0) {
            const teacher = result[0];
            if(password == teacher.Password){
                res.render("teacher_home",{teacher});
            }
            else{
                res.render("teacher_login",{ message: "Invalid Username or Password" });
            }
        } else {
            res.render("teacher_login",{ message: "No such student found" });
        }
    })
});


//Teacher Sign up page
app.get("/teacher_signup",(req,res)=>{
    res.render("teacher_signup");
})

app.post("/teacher_signup",(req,res)=>{
    const {username,password} = req.body;
    let q = `INSERT INTO Teacher(Username, Password) VALUE('${username}','${password}') `;
    try{
        connection.query(q,(err,result)=>{
            if(err) throw err;
            console.log("Teacher inserted");
        });
    }catch(err){
        alert(err);
    }
});

//guidelines page
app.get("/guidelines", (req, res) => {
    const timerDuration = '03:00:00';  // or fetch from DB
    res.render("guidelines", { timerDuration });
});

//questions page
app.get("/question",(req,res)=>{
    res.render("question");
});

// Auto Submit Test
app.get("/submit_test", (req, res) => {
    res.send("Test submitted automatically due to time expiry.");
});

app.listen('3000',()=>{
    console.log("Server is running");
});
