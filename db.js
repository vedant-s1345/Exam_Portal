const mysql = require('mysql2');

const connection = mysql.createConnection({
    host : 'exam-portal-db.ca76um4623rv.us-east-1.rds.amazonaws.com',
    user : 'admin',
    database : 'exam_portal',
    password : 'Chaitanya999*'
});

module.exports = connection;