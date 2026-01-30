const request = require('supertest');
const app = require('../src/server');
const { dbRun, dbGet } = require('../src/models/database');
const bcrypt = require('bcrypt');

describe('Integration Test: Submit → Approve → Budget Decrement', () => {
  let salesRepToken;
  let managerToken;
  let requestId;

  beforeAll(async () => {
    // Create test users
    const salesRepPassword = await bcrypt.hash('password123', 10);
    const managerPassword = await bcrypt.hash('password123', 10);

    await dbRun(
      'INSERT OR REPLACE INTO users (email, password_hash, role, full_name) VALUES (?, ?, ?, ?)',
      ['salesrep1@zillowgroup.com', salesRepPassword, 'sales_rep', 'Test Sales Rep']
    );

    await dbRun(
      'INSERT OR REPLACE INTO users (email, password_hash, role, full_name) VALUES (?, ?, ?, ?)',
      ['manager1@zillowgroup.com', managerPassword, 'manager', 'Test Manager']
    );

    // Reset budget
    await dbRun('UPDATE budget SET remaining_budget = 1000000 WHERE id = 1');

    // Login as sales rep
    const salesRepLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'salesrep1@zillowgroup.com',
        password: 'password123'
      });
    salesRepToken = salesRepLogin.body.token;

    // Login as manager
    const managerLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'manager1@zillowgroup.com',
        password: 'password123'
      });
    managerToken = managerLogin.body.token;
  });

  test('Complete workflow: Submit → Approve → Budget Decrement', async () => {
    // Step 1: Get initial budget
    const initialBudgetResponse = await request(app)
      .get('/api/admin/budget')
      .set('Authorization', `Bearer ${managerToken}`);
    
    expect(initialBudgetResponse.status).toBe(200);
    const initialBudget = initialBudgetResponse.body.budget.remaining;

    // Step 2: Sales rep submits request
    const submitResponse = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${salesRepToken}`)
      .send({
        num_placements: 10,
        term_months: 12,
        rate_type: 'standalone',
        requested_discount_percent: 15,
        customer_name: 'Test Customer Inc',
        deal_description: 'Large enterprise deal'
      });

    expect(submitResponse.status).toBe(201);
    expect(submitResponse.body.request).toHaveProperty('id');
    expect(submitResponse.body.request.status).toBe('pending');
    requestId = submitResponse.body.request.id;

    // Wait briefly to ensure request is processed
    await new Promise(resolve => setTimeout(resolve, 100));

    // Step 3: Verify request appears in manager's queue
    const managerRequestsResponse = await request(app)
      .get('/api/requests')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(managerRequestsResponse.status).toBe(200);
    const pendingRequest = managerRequestsResponse.body.requests.find(r => r.id === requestId);
    expect(pendingRequest).toBeDefined();
    expect(pendingRequest.status).toBe('pending');

    // Step 4: Manager approves request
    const approveResponse = await request(app)
      .put(`/api/requests/${requestId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(approveResponse.status).toBe(200);
    expect(approveResponse.body.request.status).toBe('approved');
    expect(approveResponse.body.budget).toHaveProperty('amountDeducted');
    expect(approveResponse.body.budget).toHaveProperty('newBalance');

    const budgetDeducted = approveResponse.body.budget.amountDeducted;

    // Step 5: Verify budget was decremented
    const finalBudgetResponse = await request(app)
      .get('/api/admin/budget')
      .set('Authorization', `Bearer ${managerToken}`);

    expect(finalBudgetResponse.status).toBe(200);
    const finalBudget = finalBudgetResponse.body.budget.remaining;

    // Budget should be reduced by the discount amount
    expect(finalBudget).toBe(initialBudget - budgetDeducted);
    expect(finalBudget).toBeLessThan(initialBudget);

    // Step 6: Verify request cannot be approved again (idempotency)
    const secondApproveResponse = await request(app)
      .put(`/api/requests/${requestId}/approve`)
      .set('Authorization', `Bearer ${managerToken}`);

    expect(secondApproveResponse.status).toBe(400);
    expect(secondApproveResponse.body.error).toContain('already processed');
  });

  test('Request violating business rules should be rejected', async () => {
    // Try to submit request with < 5 placements
    const invalidResponse = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${salesRepToken}`)
      .send({
        num_placements: 3,
        term_months: 12,
        rate_type: 'standalone',
        requested_discount_percent: 10,
        customer_name: 'Test Customer'
      });

    expect(invalidResponse.status).toBe(400);
    expect(invalidResponse.body.error).toBe('Validation failed');
    expect(invalidResponse.body.details).toContain('Number of placements must be at least 5');
  });

  test('Request with wrong term should be rejected', async () => {
    const invalidTermResponse = await request(app)
      .post('/api/requests')
      .set('Authorization', `Bearer ${salesRepToken}`)
      .send({
        num_placements: 5,
        term_months: 6,
        rate_type: 'standalone',
        requested_discount_percent: 10,
        customer_name: 'Test Customer'
      });

    expect(invalidTermResponse.status).toBe(400);
    expect(invalidTermResponse.body.error).toBe('Validation failed');
    expect(invalidTermResponse.body.details).toContain('Term must be exactly 12 months');
  });
});
