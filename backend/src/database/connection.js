const { Pool } = require("pg");
const config = require("../config/env");

// Create connection pool
const pool = new Pool({
  connectionString: config.database.url || undefined,
  host: config.database.host,
  port: config.database.port,
  user: config.database.user,
  password: config.database.password,
  database: config.database.database,
  max: config.database.pool.max,
  min: config.database.pool.min,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

pool.on("error", (error) => {
  console.error("[Database] Unexpected error on idle client:", error);
});

module.exports = pool;
