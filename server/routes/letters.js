const express = require('express');
const { getDB } = require('../db/database');
const { authMiddleware } = require('../middleware/authMiddleware');
const { generateLetterPDF, addDays } = require('../services/pdfService');
const { uploadWithRetry } = require('../services/sharepointService');

const router = express.Router();

function getMonthKey(dateStr) {
  const d = new Date(dateStr);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function checkEligibility(emp_id) {
  const db = getDB();
  const currentMonthKey = getMonthKey(new Date().toISOString());
  const thisMonthLetters = db.get('letter_requests')
    .filter(r => r.emp_id === emp_id && getMonthKey(r.issued_date) === currentMonthKey)
    .value();

  const used = thisMonthLetters.length > 0;
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);
  nextMonth.setDate(1);

  return {
    eligible: !used,
    used_this_month: used,
    letters_this_month: thisMonthLetters.length,
    next_available: nextMonth.toISOString().split('T')[0]
  };
}

// GET /api/letters/eligibility
router.get('/eligibility', authMiddleware, (req, res) => {
  const eligibility = checkEligibility(req.user.emp_id);
  res.json(eligibility);
});

// GET /api/letters/history
router.get('/history', authMiddleware, (req, res) => {
  const db = getDB();
  const letters = db.get('letter_requests')
    .filter({ emp_id: req.user.emp_id })
    .sortBy(r => -new Date(r.created_at))
    .value();

  // Annotate active/expired
  const now = new Date();
  const annotated = letters.map(l => ({
    ...l,
    is_active: new Date(l.expiry_date) >= now
  }));

  res.json(annotated);
});

// POST /api/letters/generate
router.post('/generate', authMiddleware, async (req, res) => {
  const { customer_name, relationship, vehicle_model, purchase_method, dealer_city } = req.body;

  if (!customer_name || !relationship || !vehicle_model || !purchase_method || !dealer_city) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Eligibility check
  const eligibility = checkEligibility(req.user.emp_id);
  if (!eligibility.eligible) {
    return res.status(403).json({
      error: 'You have already generated a letter this month.',
      next_available: eligibility.next_available
    });
  }

  const db = getDB();
  const employee = db.get('employees').find({ emp_id: req.user.emp_id }).value();
  if (!employee) return res.status(404).json({ error: 'Employee not found' });

  const issuedDate = new Date().toISOString().split('T')[0];
  const expiryDate = addDays(issuedDate, 30);

  const safeCustomerName = customer_name.replace(/[^a-zA-Z0-9]/g, '');
  const filename = `${employee.emp_id}_${safeCustomerName}_${issuedDate}.pdf`;

  // Generate PDF
  let pdfBuffer;
  try {
    pdfBuffer = await generateLetterPDF(employee, {
      customer_name, relationship, vehicle_model, purchase_method, dealer_city
    }, issuedDate);
  } catch (err) {
    console.error('PDF generation error:', err);
    return res.status(500).json({ error: 'Failed to generate PDF' });
  }

  // Save record to DB
  const requests = db.get('letter_requests');
  const nextId = (requests.size().value() || 0) + 1;
  const record = {
    id: nextId,
    emp_id: employee.emp_id,
    customer_name,
    relationship,
    vehicle_model,
    purchase_method,
    dealer_city,
    pdf_filename: filename,
    issued_date: issuedDate,
    expiry_date: expiryDate,
    sharepoint_status: 'pending',
    sharepoint_url: null,
    ip_address: req.ip,
    created_at: new Date().toISOString()
  };
  requests.push(record).write();

  // Send PDF to browser immediately
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': pdfBuffer.length
  });
  res.send(pdfBuffer);

  // Async SharePoint upload (after response sent)
  uploadWithRetry(
    pdfBuffer,
    filename,
    issuedDate,
    (result) => {
      db.get('letter_requests')
        .find({ id: record.id })
        .assign({
          sharepoint_status: result.mock ? 'mock_success' : 'uploaded',
          sharepoint_url: result.url || null
        })
        .write();
      console.log(`[SharePoint] ${filename} upload status: ${result.mock ? 'mock_success' : 'uploaded'}`);
    },
    (err) => {
      db.get('letter_requests')
        .find({ id: record.id })
        .assign({ sharepoint_status: 'failed' })
        .write();
      console.error(`[SharePoint] Upload failed for ${filename}:`, err.message);
    }
  );
});

module.exports = router;
