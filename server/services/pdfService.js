const fs = require('fs');
const path = require('path');
const { PDFDocument, rgb, StandardFonts } = require('pdf-lib');

const FRONT_TEMPLATE = path.join(__dirname, '..', 'templates', 'letter-front-template.pdf');
const BACK_TEMPLATE = path.join(__dirname, '..', 'templates', 'letter-back-template.pdf');

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function addDays(dateStr, days) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function drawSegments(page, segments, x, y, fallbackFont, size, color) {
  let cursor = x;
  for (const segment of segments) {
    const font = segment.font || fallbackFont;
    const segmentColor = segment.color || color;
    page.drawText(segment.text, { x: cursor, y, size, font, color: segmentColor });
    cursor += font.widthOfTextAtSize(segment.text, size);
  }
}

async function generateLetterPDF(employee, requestData, issuedDate) {
  const outputPdf = await PDFDocument.create();
  const [frontPdf, backPdf] = await Promise.all([
    PDFDocument.load(fs.readFileSync(FRONT_TEMPLATE)),
    PDFDocument.load(fs.readFileSync(BACK_TEMPLATE))
  ]);

  const [frontTemplatePage] = await outputPdf.copyPages(frontPdf, [0]);
  const [backTemplatePage] = await outputPdf.copyPages(backPdf, [0]);
  outputPdf.addPage(frontTemplatePage);
  outputPdf.addPage(backTemplatePage);

  const fontRegular = await outputPdf.embedFont(StandardFonts.Helvetica);
  const fontBold = await outputPdf.embedFont(StandardFonts.HelveticaBold);
  const black = rgb(0, 0, 0);
  const blue = rgb(0, 0.333, 0.643);
  const white = rgb(1, 1, 1);

  const page1 = outputPdf.getPage(0);
  const page2 = outputPdf.getPage(1);
  const { height: page1Height } = page1.getSize();
  const { height: page2Height } = page2.getSize();

  const employeeName = String(employee.name || '').toUpperCase();
  const employeeId = String(employee.emp_id || '');
  const joiningDate = formatDate(employee.joining_date);
  const customerName = String(requestData.customer_name || '').trim();
  const relationship = String(requestData.relationship || '').trim();
  const purchaseMethod = String(requestData.purchase_method || '').trim();

  // Keep the original header/footer artwork from the template. Replace only
  // fields that change per generated letter.
  page1.drawRectangle({ x: 64, y: 336, width: 482, height: 380, color: white });

  page1.drawText(formatDate(issuedDate), {
    x: 72,
    y: page1Height - 150,
    size: 11,
    font: fontBold,
    color: blue
  });

  page1.drawText('BONAFIDE CERTIFICATE', {
    x: 246,
    y: 650,
    size: 10.5,
    font: fontBold,
    color: black
  });

  page1.drawText('To', {
    x: 72,
    y: 615,
    size: 11,
    font: fontRegular,
    color: black
  });

  const bodyY = 578;
  drawSegments(page1, [
    { text: 'This is to confirm, that ' },
    { text: employeeName, font: fontRegular },
    { text: '  (' },
    { text: employeeId, font: fontBold, color: blue },
    { text: ') has been working in our organisation since' }
  ], 72, bodyY, fontRegular, 10.5, black);

  drawSegments(page1, [
    { text: joiningDate, font: fontBold, color: blue },
    { text: ', as a full-time employee.' }
  ], 72, bodyY - 16, fontRegular, 10.5, black);

  page1.drawText('Details of the Purchase:', {
    x: 72,
    y: 520,
    size: 10.5,
    font: fontBold,
    color: black
  });

  const detailRows = [
    ['1.', 'Customer Name', customerName],
    ['2.', 'Relationship to the Employee', relationship],
    ['3.', 'Method of Purchase', purchaseMethod]
  ];

  let detailY = 494;
  for (const [number, label, value] of detailRows) {
    page1.drawText(number, { x: 90, y: detailY, size: 10.5, font: fontRegular, color: black });
    page1.drawText(`${label} – ${value}`, { x: 108, y: detailY, size: 10.5, font: fontRegular, color: black });
    detailY -= 16;
  }

  page1.drawText(
    'The validity of this letter is limited to 30 days from the date of issuance. Please ensure that it reaches',
    { x: 72, y: 428, size: 10.5, font: fontRegular, color: black }
  );
  page1.drawText(
    'the dealer within this time frame.',
    { x: 72, y: 412, size: 10.5, font: fontRegular, color: black }
  );

  page1.drawText('Signature of the Applicant', {
    x: 407,
    y: 344,
    size: 10.5,
    font: fontRegular,
    color: black
  });

  page2.drawRectangle({ x: 70, y: 758, width: 230, height: 24, color: white });
  page2.drawText(`Dear ${employee.name},`, {
    x: 72,
    y: 761,
    size: 10.5,
    font: fontRegular,
    color: black
  });

  const pdfBytes = await outputPdf.save();
  return Buffer.from(pdfBytes);
}

module.exports = { generateLetterPDF, addDays };
