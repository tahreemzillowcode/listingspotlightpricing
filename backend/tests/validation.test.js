const { validateDiscountRequest, MIN_PLACEMENTS, REQUIRED_TERM_MONTHS } = require('../src/services/validation');

describe('Discount Request Validation', () => {
  test('should pass validation for valid request', () => {
    const request = {
      num_placements: 5,
      term_months: 12,
      rate_type: 'standalone',
      requested_discount_percent: 10,
      customer_name: 'Test Customer'
    };

    const result = validateDiscountRequest(request);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  test('should fail when num_placements < 5', () => {
    const request = {
      num_placements: 4,
      term_months: 12,
      rate_type: 'standalone',
      requested_discount_percent: 10,
      customer_name: 'Test Customer'
    };

    const result = validateDiscountRequest(request);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(`Number of placements must be at least ${MIN_PLACEMENTS}`);
  });

  test('should fail when term_months != 12', () => {
    const request = {
      num_placements: 5,
      term_months: 6,
      rate_type: 'standalone',
      requested_discount_percent: 10,
      customer_name: 'Test Customer'
    };

    const result = validateDiscountRequest(request);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain(`Term must be exactly ${REQUIRED_TERM_MONTHS} months`);
  });

  test('should fail with invalid rate_type', () => {
    const request = {
      num_placements: 5,
      term_months: 12,
      rate_type: 'invalid',
      requested_discount_percent: 10,
      customer_name: 'Test Customer'
    };

    const result = validateDiscountRequest(request);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Rate type must be either "standalone" or "addon"');
  });

  test('should fail with invalid discount percentage', () => {
    const request = {
      num_placements: 5,
      term_months: 12,
      rate_type: 'standalone',
      requested_discount_percent: 0,
      customer_name: 'Test Customer'
    };

    const result = validateDiscountRequest(request);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Discount percentage must be between 0 and 100');
  });

  test('should fail with missing customer name', () => {
    const request = {
      num_placements: 5,
      term_months: 12,
      rate_type: 'standalone',
      requested_discount_percent: 10,
      customer_name: ''
    };

    const result = validateDiscountRequest(request);
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('Customer name is required');
  });

  test('should accumulate multiple errors', () => {
    const request = {
      num_placements: 3,
      term_months: 6,
      rate_type: 'invalid',
      requested_discount_percent: 150,
      customer_name: ''
    };

    const result = validateDiscountRequest(request);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(3);
  });
});
