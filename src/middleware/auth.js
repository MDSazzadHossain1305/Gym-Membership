// ======================================================================
//  STUB LOGIN (shared skeleton)
//  Everyone uses this until Member 1 merges F1. F1 replaces THIS FILE ONLY
//  with real JWT auth; every route keeps using requireUser / requireAdmin.
//
//  Current user = the email in the "x-user-email" header,
//  or the hard-coded user below when the header is missing.
// ======================================================================
const User = require('../models/User');
const { ApiError, asyncHandler } = require('./error');

const HARD_CODED_CURRENT_USER = 'ali@gym.com';

const requireUser = asyncHandler(async (req, res, next) => {
  const email = (req.header('x-user-email') || HARD_CODED_CURRENT_USER).toLowerCase();
  const user = await User.findOne({ email });
  if (!user) throw new ApiError(401, `Stub login: no user with email ${email}. Run "npm run seed".`);
  req.user = user;
  next();
});

const adminOnly = (req, res, next) =>
  req.user.role === 'admin' ? next() : next(new ApiError(403, 'Admin only'));

const requireAdmin = [requireUser, adminOnly];

module.exports = { requireUser, requireAdmin, AUTH_MODE: 'stub' };
