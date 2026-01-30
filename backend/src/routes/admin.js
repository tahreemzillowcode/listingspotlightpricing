const express = require('express');
const { dbAll, dbGet } = require('../models/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { getCurrentBudget } = require('../services/budget');
const { getAllAuditLogs } = require('../services/audit');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Get current budget status
router.get('/budget', authenticateToken, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const budget = await getCurrentBudget();
    
    res.json({
      budget: {
        remaining: budget.remaining_budget,
        initial: budget.initial_budget,
        used: budget.initial_budget - budget.remaining_budget,
        percentUsed: ((budget.initial_budget - budget.remaining_budget) / budget.initial_budget * 100).toFixed(2),
        lastUpdated: budget.last_updated
      }
    });
  } catch (error) {
    console.error('Error fetching budget:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all requests with stats (admin only)
router.get('/requests', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const requests = await dbAll('SELECT * FROM discount_requests ORDER BY created_at DESC');
    
    const stats = {
      total: requests.length,
      pending: requests.filter(r => r.status === 'pending').length,
      approved: requests.filter(r => r.status === 'approved').length,
      denied: requests.filter(r => r.status === 'denied').length
    };

    res.json({ requests, stats });
  } catch (error) {
    console.error('Error fetching admin requests:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get statistics
router.get('/stats', authenticateToken, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const budget = await getCurrentBudget();
    const requests = await dbAll('SELECT * FROM discount_requests');
    
    const approvedRequests = requests.filter(r => r.status === 'approved');
    const totalDiscountApproved = approvedRequests.reduce((sum, r) => {
      // This is approximate - actual calculation done during approval
      return sum + (r.requested_discount_percent || 0);
    }, 0);

    const stats = {
      budget: {
        remaining: budget.remaining_budget,
        initial: budget.initial_budget,
        used: budget.initial_budget - budget.remaining_budget,
        percentUsed: ((budget.initial_budget - budget.remaining_budget) / budget.initial_budget * 100).toFixed(2)
      },
      requests: {
        total: requests.length,
        pending: requests.filter(r => r.status === 'pending').length,
        approved: requests.filter(r => r.status === 'approved').length,
        denied: requests.filter(r => r.status === 'denied').length
      },
      approvalRate: requests.length > 0 
        ? ((requests.filter(r => r.status === 'approved').length / requests.length) * 100).toFixed(2)
        : 0
    };

    res.json({ stats });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get audit logs
router.get('/audit-logs', authenticateToken, requireRole('admin'), async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const logs = await getAllAuditLogs(limit);
    
    res.json({ logs });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get rate cards (managers and admins only - hidden from sales reps)
router.get('/rate-cards', authenticateToken, requireRole('admin', 'manager'), async (req, res) => {
  try {
    const rateCardsPath = path.join(__dirname, '../../config/rate-cards.json');
    const data = fs.readFileSync(rateCardsPath, 'utf8');
    const rateCards = JSON.parse(data);
    
    res.json({ rateCards });
  } catch (error) {
    console.error('Error fetching rate cards:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
