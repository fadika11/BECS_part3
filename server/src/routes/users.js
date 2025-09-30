const { Router } = require('express');
const { sql, pool } = require('../db');
const { requireAuth, requireRole } = require('../auth/middleware');
const r = Router();

// List users (admin)
r.get('/', requireAuth, requireRole('admin'), async (_req, res) => {
  const rs = await pool.request().query('SELECT UserId, Email, Role, CreatedAt FROM Users ORDER BY UserId DESC');
  res.json(rs.recordset);
});

// Change role (admin)  body: { role: 'staff' | 'researcher' }
r.patch('/:userId/role', requireAuth, requireRole('admin'), async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body || {};
  if (!['staff','researcher','admin'].includes(role)) return res.status(400).json({ message: 'Bad role' });
  await pool.request()
    .input('Role', sql.VarChar(20), role)
    .input('UserId', sql.Int, Number(userId))
    .query('UPDATE Users SET Role=@Role WHERE UserId=@UserId');
  res.json({ message: 'Updated' });
});

module.exports = r;
