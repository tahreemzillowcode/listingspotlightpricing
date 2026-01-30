const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { dbRun, dbGet, dbAll } = require('../models/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { validateDiscountRequest } = require('../services/validation');
const { getManagerForRep, isManagerOf } = require('../services/manager-lookup');
const { sendNewRequestNotification, sendApprovalNotification, sendDenialNotification } = require('../services/email');
const { decrementBudget, calculateDiscountAmount } = require('../services/budget');
const { logAction } = require('../services/audit');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Load rate cards
function getRateCards() {
  const rateCardsPath = path.join(__dirname, '../../config/rate-cards.json');
  const data = fs.readFileSync(rateCardsPath, 'utf8');
  return JSON.parse(data);
}

// Submit a new discount request (Sales Rep only)
router.post('/', authenticateToken, requireRole('sales_rep'), async (req, res) => {
  try {
    const {
      num_placements,
      term_months,
      rate_type,
      requested_discount_percent,
      customer_name,
      deal_description
    } = req.body;

    const requestData = {
      num_placements: parseInt(num_placements),
      term_months: parseInt(term_months),
      rate_type,
      requested_discount_percent: parseFloat(requested_discount_percent),
      customer_name,
      deal_description
    };

    // Validate business rules
    const validation = validateDiscountRequest(requestData);
    if (!validation.valid) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: validation.errors 
      });
    }

    // Get manager for this rep
    let managerEmail;
    try {
      managerEmail = getManagerForRep(req.user.email);
    } catch (error) {
      return res.status(400).json({ 
        error: error.message,
        hint: 'Please contact admin to set up manager mapping'
      });
    }

    // Create request
    const requestId = uuidv4();
    
    await dbRun(
      `INSERT INTO discount_requests 
       (id, sales_rep_email, manager_email, num_placements, term_months, rate_type, 
        requested_discount_percent, customer_name, deal_description, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        requestId,
        req.user.email,
        managerEmail,
        requestData.num_placements,
        requestData.term_months,
        requestData.rate_type,
        requestData.requested_discount_percent,
        requestData.customer_name,
        requestData.deal_description
      ]
    );

    // Log action
    await logAction(requestId, req.user.email, 'CREATED', {
      num_placements: requestData.num_placements,
      term_months: requestData.term_months,
      rate_type: requestData.rate_type,
      discount_percent: requestData.requested_discount_percent
    });

    // Get the created request
    const request = await dbGet('SELECT * FROM discount_requests WHERE id = ?', [requestId]);

    // Send notification (non-blocking)
    sendNewRequestNotification(request).catch(err => {
      console.error('Failed to send notification:', err);
    });

    res.status(201).json({
      message: 'Request submitted successfully',
      request: {
        id: request.id,
        status: request.status,
        manager_email: request.manager_email,
        created_at: request.created_at
      }
    });
  } catch (error) {
    console.error('Error submitting request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get requests (role-based filtering)
router.get('/', authenticateToken, async (req, res) => {
  try {
    let requests;

    if (req.user.role === 'sales_rep') {
      // Sales reps see only their own requests
      requests = await dbAll(
        'SELECT * FROM discount_requests WHERE sales_rep_email = ? ORDER BY created_at DESC',
        [req.user.email]
      );
    } else if (req.user.role === 'manager') {
      // Managers see requests for their team
      requests = await dbAll(
        'SELECT * FROM discount_requests WHERE manager_email = ? ORDER BY created_at DESC',
        [req.user.email]
      );
    } else if (req.user.role === 'admin') {
      // Admins see all requests
      requests = await dbAll(
        'SELECT * FROM discount_requests ORDER BY created_at DESC'
      );
    }

    res.json({ requests });
  } catch (error) {
    console.error('Error fetching requests:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get single request details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const request = await dbGet('SELECT * FROM discount_requests WHERE id = ?', [req.params.id]);

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    // Check permissions
    if (req.user.role === 'sales_rep' && request.sales_rep_email !== req.user.email) {
      return res.status(403).json({ error: 'Access denied' });
    }

    if (req.user.role === 'manager' && request.manager_email !== req.user.email) {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ request });
  } catch (error) {
    console.error('Error fetching request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Approve request (Manager only)
router.put('/:id/approve', authenticateToken, requireRole('manager', 'admin'), async (req, res) => {
  try {
    const request = await dbGet('SELECT * FROM discount_requests WHERE id = ?', [req.params.id]);

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Request already processed' });
    }

    // Check if user is the assigned manager
    if (req.user.role === 'manager' && request.manager_email !== req.user.email) {
      return res.status(403).json({ error: 'Not authorized to approve this request' });
    }

    // Calculate discount amount
    const rateCards = getRateCards();
    const calculation = calculateDiscountAmount(
      request.num_placements,
      request.term_months,
      request.rate_type,
      request.requested_discount_percent,
      rateCards
    );

    // Decrement budget atomically
    try {
      const budgetResult = await decrementBudget(calculation.discountAmount, request.id);
      
      // Update request status
      await dbRun(
        'UPDATE discount_requests SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        ['approved', request.id]
      );

      // Log action
      await logAction(request.id, req.user.email, 'APPROVED', {
        discount_amount: calculation.discountAmount,
        budget_deducted: budgetResult.amountDeducted,
        new_budget_balance: budgetResult.newBalance
      });

      // Get updated request
      const updatedRequest = await dbGet('SELECT * FROM discount_requests WHERE id = ?', [request.id]);

      // Send notification (non-blocking)
      sendApprovalNotification(updatedRequest, req.user.email).catch(err => {
        console.error('Failed to send notification:', err);
      });

      res.json({
        message: 'Request approved successfully',
        request: updatedRequest,
        budget: budgetResult
      });
    } catch (budgetError) {
      return res.status(400).json({ 
        error: budgetError.message,
        details: 'Unable to approve due to budget constraints'
      });
    }
  } catch (error) {
    console.error('Error approving request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Deny request (Manager only)
router.put('/:id/deny', authenticateToken, requireRole('manager', 'admin'), async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({ error: 'Denial reason is required' });
    }

    const request = await dbGet('SELECT * FROM discount_requests WHERE id = ?', [req.params.id]);

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Request already processed' });
    }

    // Check if user is the assigned manager
    if (req.user.role === 'manager' && request.manager_email !== req.user.email) {
      return res.status(403).json({ error: 'Not authorized to deny this request' });
    }

    // Update request status
    await dbRun(
      `UPDATE discount_requests 
       SET status = ?, manager_decision_reason = ?, updated_at = CURRENT_TIMESTAMP 
       WHERE id = ?`,
      ['denied', reason, request.id]
    );

    // Log action
    await logAction(request.id, req.user.email, 'DENIED', { reason });

    // Get updated request
    const updatedRequest = await dbGet('SELECT * FROM discount_requests WHERE id = ?', [request.id]);

    // Send notification (non-blocking)
    sendDenialNotification(updatedRequest, req.user.email, reason).catch(err => {
      console.error('Failed to send notification:', err);
    });

    res.json({
      message: 'Request denied',
      request: updatedRequest
    });
  } catch (error) {
    console.error('Error denying request:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
