const { Router } = require('express');
const { sql, pool } = require('../db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const r = Router();

// POST /api/auth/signup  (normal users sign up; default role = 'researcher')
r.post('/signup', async (req, res) => {
  try {
    const { email, password, role } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

    const existing = await pool.request()
      .input('Email', sql.NVarChar(256), email)
      .query('SELECT 1 FROM Users WHERE Email=@Email');
    if (existing.recordset.length) return res.status(409).json({ message: 'Email already in use' });

    const hash = await bcrypt.hash(password, 10);
    const userRole = role === 'staff' ? 'staff' : 'researcher'; // signup can request staff; admin can also promote later
    await pool.request()
      .input('Email', sql.NVarChar(256), email)
      .input('PasswordHash', sql.NVarChar(200), hash)
      .input('Role', sql.VarChar(20), userRole)
      .query('INSERT INTO Users (Email,PasswordHash,Role) VALUES (@Email,@PasswordHash,@Role)');

    res.json({ message: 'Signed up' });
  } catch (e) {
    console.error('[signup]', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/auth/login -> { token, user:{email,role} }
r.post('/login', async (req, res) => {
  try {
    let { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ message: 'Missing fields' });

    // normalize email
    email = String(email).trim().toLowerCase();

    const rs = await pool.request()
      .input('Email', sql.NVarChar(256), email)
      .query('SELECT TOP 1 UserId, Email, PasswordHash, Role FROM Users WHERE Email=@Email');

    if (!rs.recordset.length) return res.status(401).json({ message: 'Invalid credentials' });

    const u = rs.recordset[0];
    const ok = await bcrypt.compare(password, u.PasswordHash);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = jwt.sign(
      { userId: u.UserId, email: u.Email, role: u.Role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.TOKEN_EXPIRES || '7d' }
    );

    res.json({ token, user: { email: u.Email, role: u.Role } });
  } catch (e) {
    console.error('[login]', e);
    res.status(500).json({ message: 'Server error' });
  }
});

// TEMP: reset admin password via API (for local use only)
r.post('/reset-admin', async (req, res) => {
  try {
    const { newPassword } = req.body || {};
    if (!newPassword) return res.status(400).json({ message: 'Missing newPassword' });

    const hash = await bcrypt.hash(newPassword, 10);
    await pool.request()
      .input('Email', sql.NVarChar(256), 'admin@gmail.com')
      .input('Hash', sql.NVarChar(200), hash)
      .query('UPDATE Users SET PasswordHash=@Hash, Role=\'admin\' WHERE Email=@Email');

    res.json({ ok: true });
  } catch (e) {
    console.error('[reset-admin]', e);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = r;
