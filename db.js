const mysql = require('mysql2');

const connection = mysql.createConnection({
    host : 'localhost',
    user : 'root',
    database : 'exam_portal',
    password : 'pass123'
});

module.exports = connection;