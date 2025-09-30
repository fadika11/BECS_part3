const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  if (process.env.REQUIRE_AUTH !== 'true') {
    // dev bypass so you can continue building
    req.user = { userId: 0, email: 'dev@local', role: 'admin' };
    return next();
  }
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Missing token' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: 'Unauthenticated' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: role ' + req.user.role });
    }
    next();
  };
}

module.exports = { requireAuth, requireRole };
