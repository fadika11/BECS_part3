const { sql, pool } = require('./db');

// safe JSON stringify
function serialize(obj) {
  try { return JSON.stringify(obj); } catch { return null; }
}

async function audit(req, {
  action,            // e.g., 'DONATION_CREATE'
  entityType = null, // e.g., 'Donation'
  entityId = null,   // e.g., donationId
  details = null     // any extra object (will be JSON-stringified)
}) {
  try {
    const user = req.user || {};
    const ip = req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim()
            || req.socket?.remoteAddress || null;
    const ua = req.headers['user-agent'] || null;

    await pool.request()
      .input('OccurredAt', sql.DateTime2, new Date())
      .input('ActorEmail', sql.NVarChar(256), user.email || null)
      .input('ActorRole', sql.VarChar(20), user.role || null)
      .input('Action', sql.VarChar(50), action)
      .input('EntityType', sql.VarChar(40), entityType)
      .input('EntityId', sql.NVarChar(64), entityId?.toString() || null)
      .input('Details', sql.NVarChar(sql.MAX), serialize(details))
      .input('Ip', sql.NVarChar(64), ip)
      .input('UserAgent', sql.NVarChar(256), ua)
      .query(`
        INSERT INTO AuditLogs (OccurredAt,ActorEmail,ActorRole,Action,EntityType,EntityId,Details,Ip,UserAgent)
        VALUES (@OccurredAt,@ActorEmail,@ActorRole,@Action,@EntityType,@EntityId,@Details,@Ip,@UserAgent)
      `);
  } catch (e) {
    // do not throw: auditing must never break the main flow
    console.error('[audit]', e.message);
  }
}

module.exports = { audit };
