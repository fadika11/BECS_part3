// Pure JS export
const donorToRecipients = {
  'O-': ['O-','O+','A-','A+','B-','B+','AB-','AB+'],
  'O+': ['O+','A+','B+','AB+'],
  'A-': ['A-','A+','AB-','AB+'],
  'A+': ['A+','AB+'],
  'B-': ['B-','B+','AB-','AB+'],
  'B+': ['B+','AB+'],
  'AB-': ['AB-','AB+'],
  'AB+': ['AB+']
};

// recipient -> allowed donors
const recipientToDonors = {
  'O-': ['O-'],
  'O+': ['O-','O+'],
  'A-': ['O-','A-'],
  'A+': ['O-','O+','A-','A+'],
  'B-': ['O-','B-'],
  'B+': ['O-','O+','B-','B+'],
  'AB-': ['O-','A-','B-','AB-'],
  'AB+': ['O-','O+','A-','A+','B-','B+','AB-','AB+']
};

/**
 * @param {string} requested
 * @param {Record<string, number>} stock
 * @param {Record<string, number>=} weights
 * @returns {string[]}
 */
function suggestTypes(requested, stock, weights) {
  const allowed = recipientToDonors[requested] || [];
  const scored = allowed.map(bt => ({
    bt,
    avail: stock[bt] || 0,
    weight: (weights && weights[bt]) || 1.0
  }));
  // prefer high availability; tie-breaker: higher weight first
  scored.sort((a, b) => (b.avail - a.avail) || (b.weight - a.weight));
  return scored.filter(s => s.avail > 0).map(s => s.bt);
}

module.exports = { donorToRecipients, recipientToDonors, suggestTypes };
