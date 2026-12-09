// Dates are stored as 'YYYY-MM-DD' strings in the app timezone (APP_TZ) so they compare correctly as text.
const pad = (n) => String(n).padStart(2, '0');

const dateStr = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};
const todayStr = () => dateStr(new Date());

const addDays = (yyyyMmDd, n) => {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
};

module.exports = { dateStr, todayStr, addDays };
