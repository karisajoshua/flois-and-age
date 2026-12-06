export const wedding = {
  names: 'Flois & Åge',
  dateLabel: 'Saturday, 9 January 2027',
  date: '2027-01-09',
  venue: 'Glee Hotel, Nairobi',
  rsvpDeadline: '21 December 2026',
  welcome: [
    'It is with great joy that we invite you to celebrate our wedding. Your love, friendship and support have been a meaningful part of our journey, and we would be delighted to share this special day with you.',
    'Join us for a celebration of love, happiness and the beginning of another beautiful chapter in our lives.',
  ],
  storyTitle: 'A Glimpse of Our Story',
  story: [
    'From a chance meeting in 2017 to building a beautiful family together, our journey has been filled with love, laughter, adventures and countless memories.',
    'Through different seasons of life, we have continued to choose each other. Now, we look forward to celebrating our journey surrounded by the people who mean the most to us.',
  ],
  music: import.meta.env?.VITE_WEDDING_MUSIC_URL || '/assets/audio/Memories-of-Spring(chosic.com).mp3',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Glee+Hotel+Nairobi',
};

// Calendar-day countdown in the wedding's timezone; no ceremony time is implied.
export function daysUntilWedding(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const part = (type: string) => Number(parts.find(p => p.type === type)?.value);
  const today = Date.UTC(part('year'), part('month') - 1, part('day'));
  return Math.max(0, Math.round((Date.UTC(2027, 0, 9) - today) / 86_400_000));
}

export const asset = (path: string) => '/assets/optimized/' + path.replace(/\.png$/, '.webp');
