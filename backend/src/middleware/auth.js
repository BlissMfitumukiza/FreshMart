const jwt = require('jsonwebtoken');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'freshmart-dev-jwt-secret-change-in-prod';
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      branchId: user.branchId ?? null
    },
    getJwtSecret(),
    { expiresIn: '12h' }
  );
}

function authenticate(store) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization || '';
      if (!authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Authentication required' });
      }
      const token = authHeader.slice(7).trim();
      const payload = jwt.verify(token, getJwtSecret());
      const user = await store.findUserById(payload.sub);
      if (!user || !user.isActive) {
        return res.status(401).json({ error: 'Account is inactive or not found' });
      }
      req.user = user;
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired authentication token' });
    }
  };
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role permissions' });
    }
    return next();
  };
}

function resolveScopedBranchId(req, requestedBranchId) {
  if (req.user.role === 'admin') {
    return requestedBranchId !== undefined && requestedBranchId !== '' ? Number(requestedBranchId) : null;
  }
  if (
    requestedBranchId !== undefined &&
    requestedBranchId !== '' &&
    Number(requestedBranchId) !== Number(req.user.branchId)
  ) {
    const err = new Error('Forbidden: branch accounts can only access their assigned branch');
    err.statusCode = 403;
    throw err;
  }
  return Number(req.user.branchId);
}

module.exports = {
  signToken,
  authenticate,
  requireRole,
  resolveScopedBranchId
};
