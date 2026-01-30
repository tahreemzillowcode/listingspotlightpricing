// Business rule validation

const MIN_PLACEMENTS = 5;
const REQUIRED_TERM_MONTHS = 12;

function validateDiscountRequest(requestData) {
  const errors = [];

  // Validate num_placements
  if (!requestData.num_placements || requestData.num_placements < MIN_PLACEMENTS) {
    errors.push(`Number of placements must be at least ${MIN_PLACEMENTS}`);
  }

  // Validate term_months
  if (requestData.term_months !== REQUIRED_TERM_MONTHS) {
    errors.push(`Term must be exactly ${REQUIRED_TERM_MONTHS} months`);
  }

  // Validate rate_type
  if (!['standalone', 'addon'].includes(requestData.rate_type)) {
    errors.push('Rate type must be either "standalone" or "addon"');
  }

  // Validate discount percentage
  if (!requestData.requested_discount_percent || 
      requestData.requested_discount_percent <= 0 || 
      requestData.requested_discount_percent > 100) {
    errors.push('Discount percentage must be between 0 and 100');
  }

  // Validate customer name
  if (!requestData.customer_name || requestData.customer_name.trim().length === 0) {
    errors.push('Customer name is required');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  validateDiscountRequest,
  MIN_PLACEMENTS,
  REQUIRED_TERM_MONTHS
};
