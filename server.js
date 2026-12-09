require('dotenv').config();
// All "day" rules (membership dates, 2 classes per day) use this timezone
process.env.TZ = process.env.APP_TZ || 'Asia/Dhaka';

const app = require('./src/app');
const connectDB = require('./src/db');

const PORT = process.env.PORT || 4000;
connectDB()
  .then(() => app.listen(PORT, () => console.log(`Gym app running at http://localhost:${PORT}`)))
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });
