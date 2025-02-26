const express = require('express');
const app = express();
const path = require("path");

app.use(express.urlencoded({extended:true}));
app.set("view engine","ejs");
app.set("views",path.join(__dirname,"/views"));

app.get("/",(req,res)=>{
    console.log("Redirected to profession  page");
    res.render("profession.ejs");
});

app.get("/student_login",(req,res)=>{
    res.render("student_login");
});

app.get("/teacher_login",(req,res)=>{
    res.render("teacher_login");
})

app.listen('3000',()=>{
    console.log("Server is running");
});
