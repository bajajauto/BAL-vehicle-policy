const fetch = require('node-fetch');

async function getAccessToken() {
  const { SHAREPOINT_TENANT_ID, SHAREPOINT_CLIENT_ID, SHAREPOINT_CLIENT_SECRET } = process.env;
  const url = `https://login.microsoftonline.com/${SHAREPOINT_TENANT_ID}/oauth2/v2.0/token`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: SHAREPOINT_CLIENT_ID,
      client_secret: SHAREPOINT_CLIENT_SECRET,
      scope: 'https://graph.microsoft.com/.default'
    })
  });
  const data = await res.json();
  if (!data.access_token) throw new Error('Failed to get SharePoint token: ' + JSON.stringify(data));
  return data.access_token;
}

async function uploadToSharePoint(pdfBuffer, filename, issuedDate) {
  if (process.env.SHAREPOINT_ENABLED !== 'true') {
    console.log(`[SharePoint] DISABLED — would upload: ${filename}`);
    return { success: true, mock: true, url: null };
  }

  const token = await getAccessToken();
  const siteId = process.env.SHAREPOINT_SITE_ID;
  const baseFolder = process.env.SHAREPOINT_FOLDER || 'DiscountLetters';

  const date = new Date(issuedDate);
  const year = date.getFullYear();
  const month = date.toLocaleString('en-IN', { month: 'long' });
  const folderPath = `${baseFolder}/${year}/${month}`;

  // PUT file — Graph API creates folders automatically for small files (<4MB, letters are ~50KB)
  const uploadUrl = `https://graph.microsoft.com/v1.0/sites/${siteId}/drive/root:/${folderPath}/${filename}:/content`;

  const res = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/pdf'
    },
    body: pdfBuffer
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`SharePoint upload failed (${res.status}): ${err}`);
  }

  const data = await res.json();
  return {
    success: true,
    url: data.webUrl || null
  };
}

// Async upload with 1 retry — does not block the PDF download response
async function uploadWithRetry(pdfBuffer, filename, issuedDate, onSuccess, onFail) {
  try {
    const result = await uploadToSharePoint(pdfBuffer, filename, issuedDate);
    if (onSuccess) onSuccess(result);
  } catch (err) {
    console.error('[SharePoint] First attempt failed:', err.message);
    // Retry after 30 seconds
    setTimeout(async () => {
      try {
        const result = await uploadToSharePoint(pdfBuffer, filename, issuedDate);
        if (onSuccess) onSuccess(result);
      } catch (err2) {
        console.error('[SharePoint] Retry failed:', err2.message);
        if (onFail) onFail(err2);
      }
    }, 30000);
  }
}

module.exports = { uploadWithRetry };
