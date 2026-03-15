const db = require('./db');

db.connect((err) => {
  if (err) {
    console.error('DB connection failed:', err);
  } else {
    console.log('✅ Connected to AWS RDS');
  }
  db.end();
});