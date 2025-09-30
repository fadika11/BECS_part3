// server/src/routes/exports.js
const { Router } = require('express');
const { sql, pool } = require('../db');
const r = Router();

/* ---------------- CSV / XML helpers ---------------- */
const csvEscape = (v) => {
  if (v === null || v === undefined) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const toCSV = (rows) => {
  if (!rows || !rows.length) return '';
  const headers = Object.keys(rows[0]);
  const head = headers.map(csvEscape).join(',');
  const body = rows.map(row => headers.map(h => csvEscape(row[h])).join(',')).join('\n');
  return head + '\n' + body + '\n';
};

const toXML = (rows, root = 'rows', item = 'row') => {
  const esc = (s) =>
    String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  const keys = rows.length ? Object.keys(rows[0]) : [];
  const items = rows
    .map(r => `<${item}>` + keys.map(k => `<${k}>${esc(r[k] ?? '')}</${k}>`).join('') + `</${item}>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><${root}>${items}</${root}>`;
};

/* ---------------- Date filter helper ----------------
   Accepts ?from=YYYY-MM-DD&to=YYYY-MM-DD.
   Binds them as SQL DATE (not DateTime) so comparisons ignore time-of-day.
   The returned WHERE snippet tolerates either side being NULL.
----------------------------------------------------- */
function addDateParams(req, sqlReq, column /* e.g., 'OccurredAt' or 'DonationDate' */) {
  const { from, to } = req.query;

  const safeFrom = /^\d{4}-\d{2}-\d{2}$/.test(from || '') ? from : null;
  const safeTo   = /^\d{4}-\d{2}-\d{2}$/.test(to   || '') ? to   : null;

  if (safeFrom) sqlReq.input('from', sql.Date, safeFrom);
  else          sqlReq.input('from', sql.Date, null);

  if (safeTo)   sqlReq.input('to', sql.Date, safeTo);
  else          sqlReq.input('to', sql.Date, null);

  // Compare on DATE only, so timezone/time-of-day doesn’t bite us.
  return `
    (@from IS NULL OR CONVERT(date, ${column}) >= @from)
    AND (@to   IS NULL OR CONVERT(date, ${column}) <= @to)
  `;
}

/* ---------------- AUDIT LOG EXPORTS ---------------- */

r.get('/audit.json', async (req, res) => {
  const reqst = pool.request();
  const where = addDateParams(req, reqst, 'OccurredAt');

  const rs = await reqst.query(`
    SELECT AuditId, OccurredAt, ActorEmail, ActorRole, Action, EntityType, EntityId, Details, Ip, UserAgent
    FROM AuditLogs
    WHERE ${where}
    ORDER BY OccurredAt DESC
  `);

  res.json(rs.recordset);
});

r.get('/audit.csv', async (req, res) => {
  const reqst = pool.request();
  const where = addDateParams(req, reqst, 'OccurredAt');

  const rs = await reqst.query(`
    SELECT AuditId, OccurredAt, ActorEmail, ActorRole, Action, EntityType, EntityId, Details, Ip, UserAgent
    FROM AuditLogs
    WHERE ${where}
    ORDER BY OccurredAt DESC
  `);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="audit.csv"');
  res.send(toCSV(rs.recordset));
});

r.get('/audit.xml', async (req, res) => {
  const reqst = pool.request();
  const where = addDateParams(req, reqst, 'OccurredAt');

  const rs = await reqst.query(`
    SELECT AuditId, OccurredAt, ActorEmail, ActorRole, Action, EntityType, EntityId, Details, Ip, UserAgent
    FROM AuditLogs
    WHERE ${where}
    ORDER BY OccurredAt DESC
  `);

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(toXML(rs.recordset, 'audit', 'event'));
});

/* --------- DONATIONS & INVENTORY EXPORTS (CSV) ----- */

r.get('/donations.csv', async (req, res) => {
  const reqst = pool.request();
  const where = addDateParams(req, reqst, 'DonationDate');

  const rs = await reqst.query(`
    SELECT DonationId, DonorId, BloodType, DonationDate, Units
    FROM Donations
    WHERE ${where}
    ORDER BY DonationId DESC
  `);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="donations.csv"');
  res.send(toCSV(rs.recordset));
});

// No filter applied here by default; you can add one using IssuedAt if desired.
r.get('/inventory.csv', async (_req, res) => {
  const rs = await pool.request().query(`
    SELECT UnitId, DonationId, BloodType, IsIssued, IsReserved, IssuedAt
    FROM Inventory
    ORDER BY UnitId DESC
  `);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="inventory.csv"');
  res.send(toCSV(rs.recordset));
});

module.exports = r;
