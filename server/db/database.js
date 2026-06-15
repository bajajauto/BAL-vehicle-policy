const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

const defaultDbPath = process.env.VERCEL
  ? path.join('/tmp', 'bajaj-portal-data.json')
  : path.join(__dirname, 'data.json');
const dbPath = process.env.DB_PATH || defaultDbPath;
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const adapter = new FileSync(dbPath);
const db = low(adapter);

function initDB() {
  // Set defaults
  db.defaults({
    employees: [],
    letter_requests: []
  }).write();

  // Seed mock employees if empty
  if (db.get('employees').size().value() === 0) {
    const employees = [
      {
        id: 1,
        emp_id: '118687',
        name: 'Debosmita Paul',
        password_hash: bcrypt.hashSync('password123', 10),
        joining_date: '2022-05-16',
        department: 'Engineering',
        role: 'employee',
        created_at: new Date().toISOString()
      },
      {
        id: 2,
        emp_id: '102345',
        name: 'Rahul Sharma',
        password_hash: bcrypt.hashSync('password123', 10),
        joining_date: '2019-03-01',
        department: 'Sales',
        role: 'employee',
        created_at: new Date().toISOString()
      },
      {
        id: 3,
        emp_id: '100001',
        name: 'Admin User',
        password_hash: bcrypt.hashSync('admin123', 10),
        joining_date: '2015-01-01',
        department: 'HR',
        role: 'admin',
        created_at: new Date().toISOString()
      }
    ];

    db.get('employees').push(...employees).write();
    console.log('✅ Seeded mock employees:');
    console.log('   Employee: emp_id=118687, password=password123');
    console.log('   Employee: emp_id=102345, password=password123');
    console.log('   Admin:    emp_id=100001, password=admin123');
  }

  return db;
}

module.exports = { initDB, getDB: () => db };
