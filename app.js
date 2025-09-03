const express = require('express');
const path = require("path");

const studentRoutes = require('./routes/student');
const teacherRoutes = require('./routes/teacher');
const manageclassroomRoutes = require('./routes/manageclassroom');
const teacherexamRoutes = require('./routes/teacher_exam');
const studentexamRoutes = require('./routes/student_exam');
const session = require("express-session");
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(session({
    secret: "abcd",   // change this to a strong random string
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }    // use true if HTTPS
}));

app.use(express.urlencoded({extended:true}));
app.set("view engine","ejs");
app.set("views",path.join(__dirname,"/views"));
app.use(express.static('public'));
app.use(express.json());

// Routes
app.use(studentRoutes);
app.use(teacherRoutes);
app.use(manageclassroomRoutes);
app.use(teacherexamRoutes);
app.use(studentexamRoutes);

// Home route
app.get("/",(req,res)=>{
    res.render("profession");
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
