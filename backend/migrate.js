/**
 * migrate.js — Run once to set up the database schema.
 * Usage: node migrate.js
 */
const pool = require("./db");

async function migrate() {
  const client = await pool.connect();
  try {
    console.log("🔄 Running migrations...");

    // Create users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id           SERIAL PRIMARY KEY,
        username     VARCHAR(100) UNIQUE NOT NULL,
        email        VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at   TIMESTAMP DEFAULT NOW(),
        role         VARCHAR(20) DEFAULT 'user'
      );
    `);

    // Create products table
    await client.query(`
      CREATE TABLE IF NOT EXISTS products (
        id          SERIAL PRIMARY KEY,
        name        VARCHAR(255) NOT NULL,
        price       VARCHAR(50) NOT NULL,
        image       TEXT,
        tag         VARCHAR(50),
        description TEXT,
        stock       INTEGER DEFAULT 0,
        category    VARCHAR(100),
        created_at  TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("✅ Tables 'users' and 'products' are ready.");
    console.log("🎉 Migration completed successfully!");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

migrate();
