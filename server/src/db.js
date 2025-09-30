// server/src/db.js
require('dotenv').config();

let sql;
let cfg;

// If you provide a single ODBC connection string, use the msnodesqlv8 driver.
if (process.env.DATABASE_URL_ODBC) {
  // IMPORTANT: require the msnodesqlv8 build, not plain "mssql"
  sql = require('mssql/msnodesqlv8');

  cfg = {
    connectionString: process.env.DATABASE_URL_ODBC
    // Example string (Windows Auth):
    // Driver={ODBC Driver 17 for SQL Server};Server=FADIKANANI,1433;Database=BarberDB;Trusted_Connection=Yes;Encrypt=Yes;TrustServerCertificate=Yes;
    //
    // Example string (SQL Auth):
    // Driver={ODBC Driver 17 for SQL Server};Server=FADIKANANI,1433;Database=BarberDB;Uid=sa;Pwd=YourPass!;Encrypt=Yes;TrustServerCertificate=Yes;
  };
} else {
  // Fallback to tedious driver + discrete fields via env vars
  sql = require('mssql');
  cfg = {
    server: process.env.SQL_SERVER || 'localhost',
    database: process.env.SQL_DATABASE || 'BECS',
    user: process.env.SQL_USER,
    password: process.env.SQL_PASSWORD,
    options: {
      trustServerCertificate: true,
      encrypt: String(process.env.SQL_ENCRYPT).toLowerCase() === 'true',
      ...(process.env.SQL_INSTANCE ? { instanceName: process.env.SQL_INSTANCE } : {})
    }
  };
}

const pool = new sql.ConnectionPool(cfg);
const poolConnect = pool.connect();

module.exports = { sql, pool, poolConnect };
