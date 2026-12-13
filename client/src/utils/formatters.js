/**
 * Shared formatting and file helpers used across Dashboard, Profile, Resume, and Public Profile pages.
 */

export function formatFileSize(bytes) {
  const b = Number(bytes || 0);
  if (b < 1024) return `${b} bytes`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatResumeExt(fileName, fileType) {
  const name = String(fileName || '');
  const dot = name.lastIndexOf('.');
  if (dot !== -1) return name.slice(dot + 1).toUpperCase();
  if (String(fileType).includes('pdf')) return 'PDF';
  if (String(fileType).includes('wordprocessingml')) return 'DOCX';
  if (String(fileType).includes('msword')) return 'DOC';
  return 'FILE';
}

export function isSafeHttpUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

export function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  if (parts.length < 2) return null;
  const header = parts[0];
  const base64 = parts[1];
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

function escapePdfText(text) {
  return String(text || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

/**
 * Generates a valid single-page PDF Blob for seeded mock resume items
 * that do not carry an uploaded binary DataURL yet.
 */
export function createSamplePdfBlob(student, resume) {
  const name = escapePdfText(student?.name || 'Skillora Student');
  const dept = escapePdfText(student?.department || 'Computer Science');
  const college = escapePdfText(student?.college || 'Skillora Academy');
  const fileName = escapePdfText(resume?.file_name || 'Resume.pdf');

  const streamContent = [
    'BT',
    '/F1 18 Tf',
    '50 750 Td',
    `(${name}) Tj`,
    '/F1 12 Tf',
    '0 -26 Td',
    `(${dept} | ${college}) Tj`,
    '0 -28 Td',
    `(Document: ${fileName}) Tj`,
    '0 -24 Td',
    '(Generated preview for Phase 1 mock resume entry on Skillora.) Tj',
    'ET',
  ].join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  objects.forEach((obj) => {
    offsets.push(pdf.length);
    pdf += obj;
  });
  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}
