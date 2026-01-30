const { dbRun, dbAll } = require('../models/database');

// Log an action to audit trail
async function logAction(requestId, actorEmail, action, details = null) {
  await dbRun(
    `INSERT INTO audit_log (request_id, actor_email, action, details)
     VALUES (?, ?, ?, ?)`,
    [requestId, actorEmail, action, details ? JSON.stringify(details) : null]
  );
}

// Get audit log for a request
async function getAuditLogForRequest(requestId) {
  const logs = await dbAll(
    'SELECT * FROM audit_log WHERE request_id = ? ORDER BY timestamp ASC',
    [requestId]
  );
  
  return logs.map(log => ({
    ...log,
    details: log.details ? JSON.parse(log.details) : null
  }));
}

// Get all audit logs (admin only)
async function getAllAuditLogs(limit = 100) {
  const logs = await dbAll(
    'SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT ?',
    [limit]
  );
  
  return logs.map(log => ({
    ...log,
    details: log.details ? JSON.parse(log.details) : null
  }));
}

module.exports = {
  logAction,
  getAuditLogForRequest,
  getAllAuditLogs
};
