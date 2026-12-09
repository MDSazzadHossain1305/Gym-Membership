// Shared skeleton: read-only endpoints every feature (and the UI) relies on
const router = require('express').Router();
const Plan = require('../models/Plan');
const GymClass = require('../models/GymClass');
const Membership = require('../models/Membership');
const ClassBooking = require('../models/ClassBooking');
const { requireUser, AUTH_MODE } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');
const { todayStr } = require('../utils/dates');

router.get('/api/health', (req, res) => res.json({ status: 'ok', authMode: AUTH_MODE }));

router.get('/api/me', requireUser, (req, res) => res.json({ user: req.user, authMode: AUTH_MODE }));

router.get('/api/plans', asyncHandler(async (req, res) => {
  res.json(await Plan.find().sort({ duration_days: 1 }));
}));

router.get('/api/classes', asyncHandler(async (req, res) => {
  const q = req.query.all === 'true' ? {} : { start_at: { $gt: new Date() } };
  res.json(await GymClass.find(q).sort({ start_at: 1 }));
}));

router.get('/api/me/memberships', requireUser, asyncHandler(async (req, res) => {
  const list = await Membership.find({ user: req.user._id }).populate('plan', 'name duration_days').sort({ start_date: 1 }).lean();
  const today = todayStr();
  list.forEach((m) => {
    m.status = m.end_date < today ? 'expired' : m.start_date > today ? 'upcoming' : 'active';
  });
  res.json(list);
}));

router.get('/api/me/bookings', requireUser, asyncHandler(async (req, res) => {
  res.json(await ClassBooking.find({ user: req.user._id }).populate('class').sort({ createdAt: -1 }));
}));

module.exports = router;
