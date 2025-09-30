// CommonJS version – no TS annotations
const { Router } = require('express');
const { sql, pool } = require('../db');
const { audit } = require('../audit');
const r = Router();

r.post('/', async (req, res) => {
  try {
    const { donorId, fullName, bloodType, donationDate, units } = req.body;
    if (!donorId || !fullName || !bloodType || !units) {
      return res.status(400).json({ message: 'Missing fields' });
    }

    await pool.request()
      .input('DonorId', sql.NVarChar(20), donorId)
      .input('FullName', sql.NVarChar(100), fullName)
      .query(`
        IF NOT EXISTS (SELECT 1 FROM Donors WHERE DonorId=@DonorId)
          INSERT INTO Donors (DonorId, FullName) VALUES (@DonorId, @FullName);
      `);

    const insertDonation = await pool.request()
      .input('DonorId', sql.NVarChar(20), donorId)
      .input('BloodType', sql.VarChar(3), bloodType)
      .input('DonationDate', sql.Date, donationDate || new Date())
      .input('Units', sql.Int, units)
      .query(`
        INSERT INTO Donations (DonorId,BloodType,DonationDate,Units)
        OUTPUT inserted.DonationId
        VALUES (@DonorId,@BloodType,@DonationDate,@Units);
      `);

    const donationId = insertDonation.recordset[0].DonationId;
    await audit(req, {
      action: 'DONATION_CREATE',
      entityType: 'Donation',
      entityId: donationId,
      details: { donorId, bloodType, units, donationDate }
    });
    // expand units into inventory
    const requests = [];
    for (let i = 0; i < units; i++) {
      requests.push(
        pool.request()
          .input('DonationId', sql.Int, donationId)
          .input('BloodType', sql.VarChar(3), bloodType)
          .query(`INSERT INTO Inventory (DonationId,BloodType) VALUES (@DonationId,@BloodType);`)
      );
    }
    await Promise.all(requests);
    res.json({ message: 'Donation recorded', donationId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error', error: String(err) });
  }
});

module.exports = r;
