const { Router } = require('express');
const { sql, pool } = require('../db');
const { suggestTypes } = require('../services/compatibility');
const { audit } = require('../audit');
const r = Router();

r.post('/', async (req, res) => {
  try {
    const { requestedType, units } = req.body;
    if (!requestedType || !units) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    const stockRs = await pool.request().query(`
      SELECT BloodType, COUNT(*) AS UnitsAvailable
      FROM Inventory
      WHERE IsIssued=0 AND IsReserved=0
      GROUP BY BloodType;
    `);

    const stock = {};
    stockRs.recordset.forEach((row) => { stock[row.BloodType] = row.UnitsAvailable; });

    const ranked = suggestTypes(requestedType, stock);
    if (!ranked || ranked.length === 0) {
      return res.status(409).json({ message: 'No compatible stock available', suggestions: [] });
    }

    // header
    const issueHeader = await pool.request()
      .input('RequestedType', sql.VarChar(3), requestedType)
      .input('RequestedUnits', sql.Int, units)
      .query(`
        INSERT INTO Issues (RequestedType,RequestedUnits)
        OUTPUT inserted.IssueId
        VALUES (@RequestedType,@RequestedUnits);
      `);

    const issueId = issueHeader.recordset[0].IssueId;

    let remaining = units;
    const issued = [];

    for (const t of ranked) {
      if (remaining === 0) break;

      const rs = await pool.request()
        .input('bt', sql.VarChar(3), t)
        .input('take', sql.Int, remaining)
        .query(`
          WITH cte AS (
            SELECT TOP (@take) UnitId FROM Inventory
            WHERE BloodType=@bt AND IsIssued=0 AND IsReserved=0
            ORDER BY UnitId
          )
          UPDATE Inventory SET IsIssued=1, IssuedAt=GETDATE()
          OUTPUT inserted.UnitId
          FROM Inventory INNER JOIN cte ON Inventory.UnitId = cte.UnitId;
        `);

      for (const row of rs.recordset) {
        issued.push({ unitId: row.UnitId, actualType: t });
        remaining--;

        await pool.request()
          .input('IssueId', sql.Int, issueId)
          .input('UnitId', sql.UniqueIdentifier, row.UnitId)
          .input('ActualType', sql.VarChar(3), t)
          .query(`
            INSERT INTO IssueUnits (IssueId,UnitId,ActualType)
            VALUES (@IssueId,@UnitId,@ActualType);
          `);

        if (remaining === 0) break;
      }
    }

    const fulfilled = units - remaining;
    res.json({
      issueId,
      requestedType,
      requestedUnits: units,
      fulfilled,
      issued,
      suggestions: ranked
    });
    await audit(req, {
      action: 'ISSUE_CREATE',
      entityType: 'Issue',
      entityId: issueId,
      details: {
        requestedType, requestedUnits: units, fulfilled,
        issuedTypes: (issued || []).map(u => u.actualType || u.type)
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: String(err) });
  }
});

module.exports = r;
