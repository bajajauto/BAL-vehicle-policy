const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDB } = require('../db/database');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { emp_id, password } = req.body;
  if (!emp_id || !password) {
    return res.status(400).json({ error: 'Employee ID and password are required' });
  }

  const db = getDB();
  const employee = db.get('employees').find({ emp_id: String(emp_id) }).value();

  if (!employee) {
    return res.status(401).json({ error: 'Invalid Employee ID or password' });
  }

  const valid = bcrypt.compareSync(password, employee.password_hash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid Employee ID or password' });
  }

  const token = jwt.sign(
    { emp_id: employee.emp_id, name: employee.name, role: employee.role },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({
    token,
    employee: {
      emp_id: employee.emp_id,
      name: employee.name,
      department: employee.department,
      joining_date: employee.joining_date,
      role: employee.role
    }
  });
});

// GET /api/auth/me
router.get('/me', authMiddleware, (req, res) => {
  const db = getDB();
  const employee = db.get('employees').find({ emp_id: req.user.emp_id }).value();
  if (!employee) return res.status(404).json({ error: 'Employee not found' });

  res.json({
    emp_id: employee.emp_id,
    name: employee.name,
    department: employee.department,
    joining_date: employee.joining_date,
    role: employee.role
  });
});

module.exports = router;
