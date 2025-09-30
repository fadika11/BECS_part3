const { Router } = require('express');
const { sql, pool } = require('../db');
const { audit } = require('../audit');
const r = Router();

r.post('/', async (req, res) => {
  try {
    const { units } = req.body;
    if (!units) return res.status(400).json({ message: 'Missing units' });

    const rs = await pool.request()
      .input('take', sql.Int, units)
      .query(`
        WITH cte AS (
          SELECT TOP (@take) UnitId FROM Inventory
          WHERE BloodType='O-' AND IsIssued=0 AND IsReserved=0
          ORDER BY UnitId
        )
        UPDATE Inventory SET IsIssued=1, IssuedAt=GETDATE()
        OUTPUT inserted.UnitId
        FROM Inventory INNER JOIN cte ON Inventory.UnitId = cte.UnitId;
      `);

    const issued = rs.recordset.length;

    await pool.request()
      .input('UnitsRequested', sql.Int, units)
      .input('UnitsIssued', sql.Int, issued)
      .query(`
        INSERT INTO EmergencyIssues (UnitsRequested,UnitsIssued)
        VALUES (@UnitsRequested,@UnitsIssued);
      `);

    if (issued === 0) return res.status(409).json({ message: 'No O- stock' });

    res.json({
      unitsRequested: units,
      unitsIssued: issued,
      unitIds: rs.recordset.map(row => row.UnitId)
    });
    
    await audit(req, {
      action: 'EMERGENCY_ISSUE',
      entityType: 'Emergency',
      entityId: null,
      details: { requestedUnits: units, issuedUnits: issued, unitIds: rs.recordset.map(r=>r.UnitId) }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: String(err) });
  }
});

module.exports = r;
