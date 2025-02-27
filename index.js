const express = require('express');
const app = express();
const path = require("path");
const bcrypt = require("bcrypt");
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
    console.log("Redirected to profession  page");
    res.render("profession.ejs");
});


//Student Logging Page
app.get("/student_login",(req,res)=>{
    res.render("student_login");
});

app.post("/student_login",(req,res)=>{
    const {username,password} = req.body;
    console.log("Username : ",username);
});

//Student signup page
app.get("/student_signup",(req,res)=>{
    res.render("student_signup");
})

app.post("/student_signup",(req,res)=>{
    const {username,password} = req.body;
    console.log("Username : ",username);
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
    res.render("teacher_login");
});

app.post("/teacher_login",(req,res)=>{
    const {username,password} = req.body;
    console.log("Username : ",username);
});


//Teacher Sign up page
app.get("/teacher_signup",(req,res)=>{
    res.render("student_signup");
})

app.post("/teacher_signup",(req,res)=>{
    const {username,password} = req.body;
    console.log("Username : ",username);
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

app.listen('3000',()=>{
    console.log("Server is running");
});
