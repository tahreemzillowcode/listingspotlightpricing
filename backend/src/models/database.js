const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '../../data/pricing_exceptions.db');

// Ensure data directory exists
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

function initializeDatabase() {
  db.serialize(() => {
    // Users table
    db.run(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL CHECK(role IN ('sales_rep', 'manager', 'admin')),
        full_name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Discount requests table
    db.run(`
      CREATE TABLE IF NOT EXISTS discount_requests (
        id TEXT PRIMARY KEY,
        sales_rep_email TEXT NOT NULL,
        manager_email TEXT NOT NULL,
        num_placements INTEGER NOT NULL,
        term_months INTEGER NOT NULL,
        rate_type TEXT NOT NULL CHECK(rate_type IN ('standalone', 'addon')),
        requested_discount_percent REAL NOT NULL,
        customer_name TEXT NOT NULL,
        deal_description TEXT,
        status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'denied')),
        manager_decision_reason TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sales_rep_email) REFERENCES users(email)
      )
    `);

    // Budget table (single row)
    db.run(`
      CREATE TABLE IF NOT EXISTS budget (
        id INTEGER PRIMARY KEY CHECK(id = 1),
        remaining_budget REAL NOT NULL,
        initial_budget REAL NOT NULL,
        last_updated DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Initialize budget if not exists
    const initialBudget = parseFloat(process.env.INITIAL_BUDGET) || 1000000;
    db.run(`
      INSERT OR IGNORE INTO budget (id, remaining_budget, initial_budget)
      VALUES (1, ?, ?)
    `, [initialBudget, initialBudget]);

    // Audit log table
    db.run(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        request_id TEXT NOT NULL,
        actor_email TEXT NOT NULL,
        action TEXT NOT NULL,
        details TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (request_id) REFERENCES discount_requests(id)
      )
    `);

    // Create indexes for performance
    db.run('CREATE INDEX IF NOT EXISTS idx_requests_status ON discount_requests(status)');
    db.run('CREATE INDEX IF NOT EXISTS idx_requests_sales_rep ON discount_requests(sales_rep_email)');
    db.run('CREATE INDEX IF NOT EXISTS idx_requests_manager ON discount_requests(manager_email)');
    db.run('CREATE INDEX IF NOT EXISTS idx_audit_request ON audit_log(request_id)');
  });
}

// Promisify database methods
const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
};

module.exports = {
  db,
  dbAll,
  dbGet,
  dbRun
};
