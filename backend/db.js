const mysql = require("mysql2/promise");

/**
 * MySQL Connection Pool
 * ---------------------
 * - Central DB handler for the entire backend
 * - Supports concurrent queries
 * - Safe for production & scaling
 */

const pool = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "admin",
  database: "mind_mirror",

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  // Good defaults
  timezone: "Z",
  decimalNumbers: true
});

/**
 * Simple health check
 * Runs once when server starts
 */
async function testDBConnection() {
  try {
    const connection = await pool.getConnection();
    console.log("✅ MySQL connected: mind_mirror");
    connection.release();
  } catch (err) {
    console.error("❌ MySQL connection error:", err.message);
    process.exit(1); // Stop server if DB fails
  }
}

testDBConnection();

/**
 * Helper for running queries
 * Usage:
 *   const rows = await db.query("SELECT ...", [params])
 */
async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = {
  pool,
  query
};
