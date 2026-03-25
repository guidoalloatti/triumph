function calculateRoundScore(bid, tricksWon) {
  if (bid === tricksWon) {
    return 10 + (5 * tricksWon);
  }
  return -(5 * Math.abs(bid - tricksWon));
}

module.exports = { calculateRoundScore };
