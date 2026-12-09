// F5: Book a class  [Member 3]
const router = require('express').Router();
const GymClass = require('../models/GymClass');
const Membership = require('../models/Membership');
const ClassBooking = require('../models/ClassBooking');
const { requireUser } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/error');
const { dateStr } = require('../utils/dates');

const MAX_PER_DAY = 2;

router.post('/api/bookings', requireUser, asyncHandler(async (req, res) => {
  const cls = await GymClass.findById(req.body.class_id);
  if (!cls) throw new ApiError(404, 'Class not found');
  if (cls.start_at <= new Date()) throw new ApiError(400, 'This class has already started');

  const day = dateStr(cls.start_at);
  const user = req.user._id;

  // 1. membership must cover the class date
  const covered = await Membership.exists({ user, start_date: { $lte: day }, end_date: { $gte: day } });
  if (!covered) throw new ApiError(403, `You need a membership that covers ${day} to book this class`);

  // 2. no duplicate booking
  if (await ClassBooking.exists({ user, class: cls._id, status: 'confirmed' })) throw new ApiError(409, 'You already booked this class');

  // 3. at most 2 classes per day
  const sameDay = await ClassBooking.countDocuments({ user, class_date: day, status: 'confirmed' });
  if (sameDay >= MAX_PER_DAY) throw new ApiError(400, `You can book at most ${MAX_PER_DAY} classes per day`);

  // 4. take a seat atomically - rejected if the class is full
  const seat = await GymClass.findOneAndUpdate(
    { _id: cls._id, $expr: { $lt: ['$booked_count', '$capacity'] } },
    { $inc: { booked_count: 1 } },
    { new: true }
  );
  if (!seat) throw new ApiError(409, 'Class is full');

  try {
    const booking = await ClassBooking.create({ user, class: cls._id, class_date: day });
    res.status(201).json({ ...booking.toObject(), class: seat });
  } catch (e) {
    await GymClass.updateOne({ _id: cls._id }, { $inc: { booked_count: -1 } }); // give the seat back
    if (e.code === 11000) throw new ApiError(409, 'You already booked this class');
    throw e;
  }
}));

module.exports = router;
