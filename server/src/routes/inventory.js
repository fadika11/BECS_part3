const { Router } = require('express');
const { pool } = require('../db');

const r = Router();

r.get('/stock', async (_req, res) => {
  try {
    const rs = await pool.request().query('SELECT * FROM v_StockByType');
    res.json(rs.recordset);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: String(err) });
  }
});

module.exports = r;
