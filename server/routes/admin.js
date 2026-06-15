const express = require('express');
const { getDB } = require('../db/database');
const { authMiddleware, adminMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/admin/letters — all requests
router.get('/letters', authMiddleware, adminMiddleware, (req, res) => {
  const db = getDB();
  const letters = db.get('letter_requests')
    .sortBy(r => -new Date(r.created_at))
    .value();

  // Join employee names
  const employees = db.get('employees').value();
  const empMap = {};
  employees.forEach(e => { empMap[e.emp_id] = e.name; });

  const enriched = letters.map(l => ({
    ...l,
    employee_name: empMap[l.emp_id] || l.emp_id
  }));

  res.json(enriched);
});

// GET /api/admin/letters/export — CSV
router.get('/letters/export', authMiddleware, adminMiddleware, (req, res) => {
  const db = getDB();
  const letters = db.get('letter_requests').sortBy(r => -new Date(r.created_at)).value();

  const headers = ['ID', 'Employee ID', 'Customer Name', 'Relationship', 'Vehicle', 'Purchase Method', 'Dealer City', 'Issued Date', 'Expiry Date', 'SharePoint Status', 'Created At'];
  const rows = letters.map(l => [
    l.id, l.emp_id, l.customer_name, l.relationship, l.vehicle_model,
    l.purchase_method, l.dealer_city, l.issued_date, l.expiry_date,
    l.sharepoint_status, l.created_at
  ]);

  const csv = [headers, ...rows]
    .map(row => row.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(','))
    .join('\n');

  res.set({
    'Content-Type': 'text/csv',
    'Content-Disposition': 'attachment; filename="letter_requests.csv"'
  });
  res.send(csv);
});

// GET /api/admin/employees — all employees
router.get('/employees', authMiddleware, adminMiddleware, (req, res) => {
  const db = getDB();
  const employees = db.get('employees').map(e => ({
    emp_id: e.emp_id, name: e.name, department: e.department,
    joining_date: e.joining_date, role: e.role
  })).value();
  res.json(employees);
});

// POST /api/admin/reset/:empId — reset monthly count
router.post('/reset/:empId', authMiddleware, adminMiddleware, (req, res) => {
  const { empId } = req.params;
  const db = getDB();
  const now = new Date();
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Mark this month's letters as from previous month (for reset purposes)
  // Simple approach: just delete this month's records for this employee (admin override)
  const before = db.get('letter_requests').size().value();
  db.get('letter_requests')
    .remove(r => {
      if (r.emp_id !== empId) return false;
      const d = new Date(r.issued_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return key === currentMonthKey;
    })
    .write();
  const after = db.get('letter_requests').size().value();

  res.json({
    success: true,
    message: `Reset ${before - after} letter(s) for employee ${empId} this month`
  });
});

module.exports = router;
