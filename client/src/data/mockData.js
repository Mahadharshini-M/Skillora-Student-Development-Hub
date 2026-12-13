/**
 * Phase 1 Mock Data for Skillora React Frontend Migration.
 * Backend API and MySQL integration will replace these in Phase 2.
 */

export const MOCK_STUDENT = {
  id: 1,
  name: 'Ananya Krishnan',
  email: 'ananya@skillora.edu',
  password: 'Password123!',
  department: 'Computer Science',
  college: 'Sri Ramakrishna Institute of Technology',
  bio: 'Passionate full-stack learner building projects and tracking engineering growth on Skillora.',
  avatar_initials: 'AK',
  profile_picture: null,
  is_public: true,
  graduation_year: 2027,
};

export const MOCK_SKILLS = [
  { id: 1, name: 'React.js', category: 'Web Development', proficiency_level: 'Intermediate', progress: 75 },
  { id: 2, name: 'JavaScript', category: 'Programming', proficiency_level: 'Advanced', progress: 85 },
  { id: 3, name: 'Node.js', category: 'Web Development', proficiency_level: 'Intermediate', progress: 70 },
  { id: 4, name: 'MySQL', category: 'Database', proficiency_level: 'Intermediate', progress: 65 },
];

export const MOCK_PROJECTS = [
  {
    id: 1,
    title: 'Skillora Student Hub',
    description: 'Centralized platform to track skills, projects, certificates, and achievements.',
    technologies: 'React, CSS3, Node.js, MySQL',
    status: 'In Progress',
    project_url: 'https://example.com/skillora',
    github_url: 'https://github.com/example/skillora',
  },
  {
    id: 2,
    title: 'Campus Event Portal',
    description: 'Responsive college event registration and schedule explorer.',
    technologies: 'HTML, CSS, JavaScript',
    status: 'Completed',
    project_url: 'https://example.com/events',
    github_url: 'https://github.com/example/events',
  },
];

export const MOCK_CERTIFICATES = [
  {
    id: 'demo-1',
    title: 'Generative AI Foundations Workshop',
    issuing_organization: 'Tech Learning Academy',
    issue_date: 'August 2026',
    category: 'WORKSHOP',
    image: null,
  },
  {
    id: 'demo-2',
    title: 'Annual Innovation Hackathon',
    issuing_organization: 'Campus Tech Consortium',
    issue_date: '2026',
    category: 'HACKATHON',
    image: null,
  },
  {
    id: 'demo-3',
    title: 'Applied Full-Stack Web Development',
    issuing_organization: 'Skillora Learning Track',
    issue_date: 'February 2025',
    category: 'WORKSHOP',
    image: null,
  },
  {
    id: 'demo-4',
    title: 'Cloud Infrastructure & Computing Essentials',
    issuing_organization: 'Cloud Academy',
    issue_date: '2025',
    category: 'CLOUD',
    image: null,
  },
  {
    id: 'demo-5',
    title: 'Application Privacy & Security Fundamentals',
    issuing_organization: 'Online Engineering Course',
    issue_date: '2025',
    category: 'COURSE',
    image: null,
  },
];

export const MOCK_ACHIEVEMENTS = [
  {
    id: 1,
    title: 'SIH 2025 – Innov6 Participant',
    category: 'Hackathon',
    achievement_date: '2026-01-15',
    issuing_organization: 'Ministry of Education',
    description: 'Built a real-time public transport tracking solution in Smart India Hackathon.',
  },
  {
    id: 2,
    title: 'ACM-Women Chapter – Vice Chairperson',
    category: 'Leadership',
    achievement_date: '2026-02-10',
    issuing_organization: 'ACM Student Chapter',
    description: 'Coordinated technical workshops and peer mentorship activities.',
  },
];

export const MOCK_RESUMES = [
  {
    id: 1,
    file_name: 'Ananya_Krishnan_Resume.pdf',
    file_type: 'application/pdf',
    file_size: 148200,
    is_primary: true,
    created_at: '2026-11-20T10:00:00.000Z',
  },
];

export const MOCK_MISSIONS = [
  { id: 1, title: 'Set up React + Vite frontend foundation', is_completed: true },
  { id: 2, title: 'Review reusable layout and navigation components', is_completed: false },
];

export const FEATURED_STUDENTS = [
  {
    slug: 'ananya-krishnan',
    name: 'Ananya Krishnan',
    initials: 'AK',
    color: 'purple-avatar',
    department: 'Computer Science',
    shortLabel: 'Computer Science · SRIT',
    role: 'Computer Science Student',
    college: 'Sri Ramakrishna Institute of Technology',
    year: '2027',
    location: 'Tamil Nadu',
    skills: ['Python', 'React', 'SQL'],
    projects: 8,
    achievements: 12,
  },
  {
    slug: 'priya-sharma',
    name: 'Priya Sharma',
    initials: 'PS',
    color: 'blue-avatar',
    department: 'AI & Data Science',
    shortLabel: 'AI & Data Science · PSG',
    role: 'AI & Data Science Student',
    college: 'PSG College of Technology',
    year: '2027',
    location: 'Coimbatore',
    skills: ['Python', 'ML', 'Data Science'],
    projects: 6,
    achievements: 9,
  },
  {
    slug: 'rahul-kumar',
    name: 'Rahul Kumar',
    initials: 'RK',
    color: 'orange-avatar',
    department: 'Computer Science',
    shortLabel: 'Full Stack Dev · KCT',
    role: 'Full Stack Developer',
    college: 'Kumaraguru College of Technology',
    year: '2026',
    location: 'Coimbatore',
    skills: ['JavaScript', 'Node.js', 'MongoDB'],
    projects: 11,
    achievements: 15,
  },
  {
    slug: 'sneha-nair',
    name: 'Sneha Nair',
    initials: 'SN',
    color: 'green-avatar',
    department: 'Information Technology',
    shortLabel: 'Cybersecurity · Amrita',
    role: 'Cybersecurity Student',
    college: 'Amrita Vishwa Vidyapeetham',
    year: '2027',
    location: 'Kerala',
    skills: ['Cybersecurity', 'Python', 'Linux'],
    projects: 5,
    achievements: 11,
  },
  {
    slug: 'divya-menon',
    name: 'Divya Menon',
    initials: 'DM',
    color: 'pink-avatar',
    department: 'Information Technology',
    shortLabel: 'UI/UX Design · PSGR',
    role: 'UI / UX & Web Developer',
    college: 'PSGR Krishnammal College',
    year: '2027',
    location: 'Tamil Nadu',
    skills: ['Figma', 'HTML', 'CSS'],
    projects: 7,
    achievements: 8,
  },
  {
    slug: 'vishnu-s',
    name: 'Vishnu S',
    initials: 'VS',
    color: 'violet-avatar',
    department: 'Computer Science',
    shortLabel: 'Cloud & Backend · Anna Univ',
    role: 'Cloud & Backend Developer',
    college: 'Anna University',
    year: '2026',
    location: 'Chennai',
    skills: ['AWS', 'Node.js', 'Docker'],
    projects: 9,
    achievements: 13,
  },
];
