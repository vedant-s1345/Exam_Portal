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

app.get("/student_login",(req,res)=>{
    res.render("student_login");
});

app.post("/student_login",(req,res)=>{
    const {username,password} = req.body;
    console.log("Username : ",username);
    let q = "SHOW TABLES;";
    try{
        connection.query(q,(err,result)=>{
            if(err) throw err;
            console.log("Database inserted");
        });
    }catch(err){
        console.log(err);
    }
});

app.get("/teacher_login",(req,res)=>{
    res.render("teacher_login");
});

app.listen('3000',()=>{
    console.log("Server is running");
});
