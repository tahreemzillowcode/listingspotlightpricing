const fs = require('fs');
const path = require('path');

// Load manager mapping from config file
function loadManagerMapping() {
  const mappingPath = path.join(__dirname, '../../config/manager-mapping.json');
  
  try {
    const data = fs.readFileSync(mappingPath, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    console.error('Error loading manager mapping:', err);
    return {};
  }
}

// Get manager email for a sales rep
function getManagerForRep(repEmail) {
  const mapping = loadManagerMapping();
  const managerEmail = mapping[repEmail.toLowerCase()];
  
  if (!managerEmail) {
    throw new Error(`No manager mapping found for sales rep: ${repEmail}`);
  }
  
  return managerEmail;
}

// Check if user is a manager for a specific rep
function isManagerOf(managerEmail, repEmail) {
  const mapping = loadManagerMapping();
  return mapping[repEmail.toLowerCase()] === managerEmail.toLowerCase();
}

// Get all reps managed by a manager
function getRepsForManager(managerEmail) {
  const mapping = loadManagerMapping();
  const reps = [];
  
  for (const [rep, manager] of Object.entries(mapping)) {
    if (manager.toLowerCase() === managerEmail.toLowerCase()) {
      reps.push(rep);
    }
  }
  
  return reps;
}

module.exports = {
  getManagerForRep,
  isManagerOf,
  getRepsForManager,
  loadManagerMapping
};
