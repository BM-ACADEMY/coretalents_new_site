import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { hasPermission, resolvePermissions } from '../config/permissions.js';

export function signToken(admin) {
  const role = admin.role || 'admin';
  const permissions = resolvePermissions({ role, permissions: admin.permissions });
  return jwt.sign({ sub: String(admin._id), email: admin.email, role, permissions }, env.jwtSecret, { expiresIn: env.jwtExpires });
}

// Admin routes: "Authorization: Bearer <token>"
export function requireAdmin(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Not signed in' });
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const role = payload.role || 'admin';
    const permissions = resolvePermissions({ role, permissions: payload.permissions });
    req.admin = { id: payload.sub, email: payload.email, role, permissions };
    return next();
  } catch {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.admin) return res.status(401).json({ error: 'Not signed in' });
    if (!hasPermission(req.admin, permission)) {
      return res.status(403).json({ error: 'You do not have permission to access this resource' });
    }
    return next();
  };
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.admin) return res.status(401).json({ error: 'Not signed in' });
    if (req.admin.role !== role) {
      return res.status(403).json({ error: 'You do not have permission to access this resource' });
    }
    return next();
  };
}
