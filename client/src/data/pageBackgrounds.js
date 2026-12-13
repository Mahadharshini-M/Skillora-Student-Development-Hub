/**
 * Dedicated interactive background configuration for all 12 Skillora pages.
 * All assets reside locally in /assets/images/backgrounds/.
 */

export const PAGE_BACKGROUNDS = {
  home: {
    image: '/assets/images/backgrounds/home-workspace.webp',
    position: 'center center',
    variant: 'hero',
  },
  register: {
    image: '/assets/images/backgrounds/register-collaborate.webp',
    position: 'center center',
    variant: 'auth',
  },
  login: {
    image: '/assets/images/backgrounds/login-study.webp',
    position: 'center center',
    variant: 'auth',
  },
  dashboard: {
    image: '/assets/images/backgrounds/dashboard-tech.webp',
    position: 'center center',
    variant: 'workspace',
  },
  profile: {
    image: '/assets/images/backgrounds/profile-creative.webp',
    position: 'center center',
    variant: 'workspace',
  },
  skills: {
    image: '/assets/images/backgrounds/skills-coding.webp',
    position: 'center center',
    variant: 'workspace',
  },
  projects: {
    image: '/assets/images/backgrounds/projects-dev.webp',
    position: 'center center',
    variant: 'workspace',
  },
  certificates: {
    image: '/assets/images/backgrounds/certificates-achieve.webp',
    position: 'center 30%',
    variant: 'workspace',
  },
  achievements: {
    image: '/assets/images/backgrounds/achievements-milestone.webp',
    position: 'center center',
    variant: 'workspace',
  },
  resume: {
    image: '/assets/images/backgrounds/study-workspace.webp',
    position: 'center center',
    variant: 'workspace',
  },
  students: {
    image: '/assets/images/backgrounds/students-community.webp',
    position: 'center center',
    variant: 'workspace',
  },
  'public-profile': {
    image: '/assets/images/backgrounds/public-portfolio.webp',
    position: 'center center',
    variant: 'workspace',
  },
};

export function resolvePageBackground(bodyClass = '') {
  const tokens = String(bodyClass).split(/\s+/);
  const pageToken = tokens.find((cls) => cls.startsWith('page-'));
  const key = pageToken ? pageToken.replace(/^page-/, '') : 'home';
  return { key, ...(PAGE_BACKGROUNDS[key] || PAGE_BACKGROUNDS.home) };
}
