// F6: Cancel a booking  [Member 3]
const router = require('express').Router();
const GymClass = require('../models/GymClass');
const ClassBooking = require('../models/ClassBooking');
const { requireUser } = require('../middleware/auth');
const { ApiError, asyncHandler } = require('../middleware/error');

const MIN_NOTICE_MS = 60 * 60 * 1000; // must cancel more than 1 hour before start

router.post('/api/bookings/:id/cancel', requireUser, asyncHandler(async (req, res) => {
  const booking = await ClassBooking.findOne({ _id: req.params.id, user: req.user._id }).populate('class');
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.status !== 'confirmed') throw new ApiError(400, 'Booking is already cancelled');
  if (!booking.class || booking.class.start_at.getTime() - Date.now() <= MIN_NOTICE_MS) {
    throw new ApiError(400, 'Bookings can only be cancelled more than 1 hour before the class starts');
  }

  // Flip status atomically so a double click can't free two seats
  const done = await ClassBooking.findOneAndUpdate(
    { _id: booking._id, status: 'confirmed' },
    { status: 'cancelled', cancelled_at: new Date() },
    { new: true }
  );
  if (!done) throw new ApiError(400, 'Booking is already cancelled');
  await GymClass.updateOne({ _id: booking.class._id, booked_count: { $gt: 0 } }, { $inc: { booked_count: -1 } }); // seat is free again
  res.json({ message: 'Booking cancelled. The seat is free again.', booking: done });
}));

module.exports = router;
