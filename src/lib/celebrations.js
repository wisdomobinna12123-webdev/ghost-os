const FIXED = {
  "01-01": ["Happy New Year", "New year, new clients, new levels."],
  "01-15": ["Armed Forces Remembrance Day", "We remember those who served."],
  "02-14": ["Happy Valentine's Day", "Show your clients some love today."],
  "03-08": [
    "International Women's Day",
    "Celebrating women building the future.",
  ],
  "05-01": ["Happy Workers' Day", "Rest small, you don work hard."],
  "05-27": ["Happy Children's Day", "For the young dreamers."],
  "06-12": ["Happy Democracy Day", "Nigeria celebrates today."],
  "10-01": ["Happy Independence Day", "Nigeria at heart, ghost mode on."],
  "12-24": ["Merry Christmas Eve", "Almost there. Wrap up and rest."],
  "12-25": ["Merry Christmas", "Wishing you peace, joy and good food."],
  "12-26": ["Happy Boxing Day", "Leftovers and relaxation day."],
  "12-31": ["Happy New Year's Eve", "Close the year strong."],
};
// Movable feasts, update yearly
const MOVABLE = {
  "2026-03-20": ["Eid Mubarak", "Wishing you peace and blessings."],
  "2026-05-27": ["Eid Mubarak", "Wishing you peace and blessings."],
  "2027-03-10": ["Eid Mubarak", "Wishing you peace and blessings."],
  "2027-05-17": ["Eid Mubarak", "Wishing you peace and blessings."],
};

function easter(year) {
  const a = year % 19,
    b = Math.floor(year / 100),
    c = year % 100;
  const d = Math.floor(b / 4),
    e = b % 4,
    f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3),
    h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4),
    k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
const shift = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};
const key = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const TIPS = [
  "Follow up one old client today. Silence no mean no.",
  "Update your portfolio with your latest work.",
  "Record every expense, even data money.",
  "Send that invoice. Money no dey chase itself.",
  "Back up your workspace from Settings.",
  "One focused task beats five half-done ones.",
  "Ask a happy client for a testimonial.",
];

export function celebrationToday(date = new Date()) {
  const iso = key(date);
  if (MOVABLE[iso])
    return { title: MOVABLE[iso][0], message: MOVABLE[iso][1], icon: "🎉" };
  const e = easter(date.getFullYear());
  if (iso === key(shift(e, -2)))
    return {
      title: "Good Friday",
      message: "A quiet day of reflection.",
      icon: "🕊️",
    };
  if (iso === key(e))
    return {
      title: "Happy Easter",
      message: "Wishing you a joyful Easter.",
      icon: "🐣",
    };
  if (iso === key(shift(e, 1)))
    return {
      title: "Easter Monday",
      message: "Enjoy the holiday.",
      icon: "🐣",
    };
  const fixed = FIXED[iso.slice(5)];
  if (fixed) return { title: fixed[0], message: fixed[1], icon: "🎉" };
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date - start) / 86400000);
  return {
    title: "Daily tip",
    message: TIPS[dayOfYear % TIPS.length],
    icon: "💡",
    tip: true,
  };
}
