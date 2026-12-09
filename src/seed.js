// Sample data. Usage: npm run seed   (WIPES the gym_booking database)
require('dotenv').config();
process.env.TZ = process.env.APP_TZ || 'Asia/Dhaka';
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('./db');
const User = require('./models/User');
const Plan = require('./models/Plan');
const Membership = require('./models/Membership');
const GymClass = require('./models/GymClass');
const ClassBooking = require('./models/ClassBooking');
const PasswordReset = require('./models/PasswordReset');
const { todayStr, addDays, dateStr } = require('./utils/dates');

const HOUR = 3600 * 1000;
const atDaysFromNow = (days, hh, mm = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hh, mm, 0, 0);
  return d;
};

async function seed() {
  await Promise.all([User, Plan, Membership, GymClass, ClassBooking, PasswordReset].map((m) => m.deleteMany({})));
  await Promise.all([User, Plan, Membership, GymClass, ClassBooking, PasswordReset].map((m) => m.syncIndexes()));

  const hash = await bcrypt.hash('password123', 10);
  const [admin, ali, sara, rahim] = await User.insertMany([
    { name: 'Gym Admin', email: 'admin@gym.com', password_hash: hash, role: 'admin' },
    { name: 'Ali Hasan', email: 'ali@gym.com', password_hash: hash },
    { name: 'Sara Khan', email: 'sara@gym.com', password_hash: hash },
    { name: 'Rahim Uddin', email: 'rahim@gym.com', password_hash: hash },
  ]);

  const [weekly, monthly, quarterly] = await Plan.insertMany([
    { name: 'Weekly Pass', duration_days: 7, price: 500 },
    { name: 'Monthly', duration_days: 30, price: 1500 },
    { name: 'Quarterly', duration_days: 90, price: 4000 },
    { name: 'Yearly', duration_days: 365, price: 14000 },
  ]);

  const today = todayStr();
  await Membership.insertMany([
    // Ali: active monthly membership started today
    { user: ali._id, plan: monthly._id, start_date: today, end_date: addDays(today, 30), price_paid: 1500 },
    // Rahim: expired membership
    { user: rahim._id, plan: weekly._id, start_date: addDays(today, -40), end_date: addDays(today, -33), price_paid: 500 },
    // Sara: no membership
  ]);

  const classes = await GymClass.insertMany([
    { title: 'Morning Yoga', trainer: 'Nadia', start_at: atDaysFromNow(1, 7), capacity: 5 },
    { title: 'HIIT Blast', trainer: 'Karim', start_at: atDaysFromNow(1, 18), capacity: 5 },
    { title: 'Evening Pilates', trainer: 'Nadia', start_at: atDaysFromNow(1, 20), capacity: 4 },
    { title: 'Zumba', trainer: 'Mitu', start_at: atDaysFromNow(2, 8), capacity: 3 },
    { title: 'Spin (1 seat)', trainer: 'Karim', start_at: atDaysFromNow(3, 9), capacity: 1 },
    { title: 'Boxing Basics (starts in 30 min)', trainer: 'Rafi', start_at: new Date(Date.now() + 0.5 * HOUR), capacity: 5 },
    { title: 'Strength 101 (far future, outside memberships)', trainer: 'Rafi', start_at: atDaysFromNow(60, 10), capacity: 5 },
  ]);

  // Ali already booked: Yoga (tomorrow) and Boxing (starts in 30 min -> cannot be cancelled)
  const bookings = [classes[0], classes[5]].map((c) => ({ user: ali._id, class: c._id, class_date: dateStr(c.start_at) }));
  await ClassBooking.insertMany(bookings);
  await GymClass.updateMany({ _id: { $in: [classes[0]._id, classes[5]._id] } }, { $inc: { booked_count: 1 } });

  console.log('Seed complete. Users (password: password123):');
  console.log('  admin@gym.com (admin) | ali@gym.com (active membership) | sara@gym.com (no membership) | rahim@gym.com (expired)');
  return { admin, ali, sara, rahim, weekly, monthly, quarterly, classes };
}

module.exports = seed;

if (require.main === module) {
  connectDB()
    .then(seed)
    .then(() => mongoose.disconnect())
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
