// Everything personal about the site lives here. Change values, not code.
// Environment variables (see .env.example) override the deploy-related ones.

const env = (k, d) => (typeof process !== 'undefined' && process.env[k]) || d;

export const site = {
  name: 'S Thanmay Rooba Nathan',
  shortName: 'Thanmay',
  // Absolute origin used for canonical URLs, RSS and the sitemap.
  url: env('SITE_URL', 'https://thanmayroobanathans.github.io'),
  // Path the site is served under. '/Portfolio' on GitHub Pages (it must match the repository name exactly), '/' on Vercel or a custom domain.
  base: env('BASE_PATH', '/Portfolio'),
  title: 'S Thanmay Rooba Nathan: notebook, garden and workshop',
  description:
    'Mechanical engineering student at VIT Vellore. Projects, a daily journal, research notes and a connected garden of ideas.',
  locale: 'en-IN',
  timezone: 'Asia/Kolkata',
  license: 'MIT',

  author: {
    name: 'S Thanmay Rooba Nathan',
    // Only facts that are true today. Add more as they become true.
    intro:
      'I study mechanical engineering at VIT Vellore and build software on the side: a Formula 1 forecasting library, recon tools, study apps and a research workbench for Leonardo da Vinci’s notebooks.',
    education: [{ what: 'B.Tech, Mechanical Engineering', where: 'VIT Vellore', when: '2026 – present' }],
    // Leave empty until there is something real to list; the section hides itself.
    achievements: [],
    interests: ['Motorsport engineering and race strategy', 'Forecasting and honest statistics', 'Open-source intelligence', 'Tools that help people learn', 'History of engineering'],
    philosophy: [
      'Learn something every day, and write it down while it is still fresh.',
      'Build the thing to understand it. Reading about it is not the same.',
      'Say what is known, what is guessed, and what is still unchecked.',
      'Be useful to people without hurting anyone on the way.'
    ],
    now: ['Building pitwall-f1, a Formula 1 forecasting library that grades itself in public.', 'Modelling racing tyre temperature in software with my project team.', 'Writing here every day.'],
    email: env('CONTACT_EMAIL', ''), // shown only when set
    resume: '', // e.g. '/resume.pdf' after you put the file in public/
    links: [{ label: 'GitHub', href: 'https://github.com/thanmayroobanathans' }, { label: 'Vasu, my essays', href: 'https://thanmayroobanathans.github.io/Vasudev/' }]
  },

  github: {
    username: env('GITHUB_USERNAME', 'thanmayroobanathans'),
    // Public repositories that should never appear as projects.
    exclude: ['portfolio', 'Vasudev', 'GymMan'],
    cacheHours: 6
  },

  // Offered by `npm run new:journal`. A suggestion, not a rule.
  journalTemplate: ['What I explored', 'What I built', 'What I learned', 'What challenged my assumptions', 'What I will investigate next']
};

export const withBase = (path = '/') => {
  const b = site.base.replace(/\/$/, '');
  if (/^(https?:|mailto:|#)/.test(path)) return path;
  return (b + '/' + path.replace(/^\//, '')).replace(/\/{2,}/g, '/') || '/';
};
