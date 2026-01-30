const { dbGet, dbRun } = require('../models/database');

// Get current budget
async function getCurrentBudget() {
  const budget = await dbGet('SELECT * FROM budget WHERE id = 1');
  return budget;
}

// Decrement budget atomically (with transaction)
async function decrementBudget(amount, requestId) {
  // Use a transaction to ensure atomicity
  try {
    // Start transaction
    await dbRun('BEGIN IMMEDIATE TRANSACTION');
    
    // Get current budget with lock
    const budget = await dbGet('SELECT * FROM budget WHERE id = 1');
    
    if (!budget) {
      await dbRun('ROLLBACK');
      throw new Error('Budget not initialized');
    }
    
    if (budget.remaining_budget < amount) {
      await dbRun('ROLLBACK');
      throw new Error('Insufficient budget remaining');
    }
    
    const newBalance = budget.remaining_budget - amount;
    
    // Update budget
    await dbRun(
      'UPDATE budget SET remaining_budget = ?, last_updated = CURRENT_TIMESTAMP WHERE id = 1',
      [newBalance]
    );
    
    // Commit transaction
    await dbRun('COMMIT');
    
    return {
      previousBalance: budget.remaining_budget,
      amountDeducted: amount,
      newBalance: newBalance,
      requestId: requestId
    };
  } catch (error) {
    // Rollback on any error
    await dbRun('ROLLBACK');
    throw error;
  }
}

// Calculate discount amount for a request
function calculateDiscountAmount(numPlacements, termMonths, rateType, discountPercent, rateCards) {
  const baseRate = rateCards[rateType].baseRate;
  const totalBeforeDiscount = numPlacements * termMonths * baseRate;
  const discountAmount = totalBeforeDiscount * (discountPercent / 100);
  
  return {
    baseRate,
    totalBeforeDiscount,
    discountAmount,
    totalAfterDiscount: totalBeforeDiscount - discountAmount
  };
}

module.exports = {
  getCurrentBudget,
  decrementBudget,
  calculateDiscountAmount
};
