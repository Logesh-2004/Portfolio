// Portfolio content. Omit empty optional links and artwork until they are available.

export const profile = {
  name: 'Logesh V',
  role: 'AI & Data Science Engineer',
  location: 'Coimbatore, Tamil Nadu, India',
  valueStatement: 'I turn data and AI outputs into decisions, and automate the busywork around them.',
  links: {
    resume: '/Logesh_V_Resume.pdf',
    linkedin: 'https://www.linkedin.com/in/logeshv-ai',
    github: 'https://github.com/Logesh-2004' as string | null,
    email: 'logeshv44110v@gmail.com' as string | null,
  },
};

// Top bar. Hrefs are the section ids on the page.
export const nav = [
  { href: '#about', label: 'About' },
  { href: '#projects', label: 'Projects' },
  { href: '#upcoming', label: 'Upcoming' },
  { href: '#experience', label: 'Experience' },
  { href: '#research', label: 'Research' },
  { href: '#skills', label: 'Skills' },
];

export const hero = {
  headline: ['I build', 'intelligent', 'systems'],
  intro: 'I’m Logesh. I test AI shopping assistants and automate reporting with Python.',
  photo: '/hero.png',
};

export const about = [
  'I started with a diploma in mechatronics at Nachimuthu Polytechnic College in 2023. In 2026, I earned my B.Tech in AI and Data Science at Kumaraguru College of Technology.',
  'At Quelinthos Technologies, I evaluated AI shopping recommendations for Buy Through Words. I collected responses, checked product links and scored answers without knowing which assistant wrote them. Before that, I automated faculty reporting as an academic analytics intern at Kumaraguru.',
  'I’m open to AI Business Analyst, AI Product Analyst, AI Research Analyst, Data Analyst and AI Automation Engineer roles.',
];

export type Project = {
  slug: string;
  title: string;
  job?: WorkExperience;
  summary: string;
  result: string | null;
  tags: string[];
  screenshot: string | null;
  caseStudy: string | null;
  status?: string;
};

const jobs = {
  benchmark: {
    id: 'quelinthos',
    label: 'Work experience',
    shortName: 'Buy Through Words',
    role: 'AI Data & Research Associate',
    org: 'Quelinthos Technologies (Buy Through Words)',
    dates: 'Jun–Oct 2026',
  },
  analytics: {
    id: 'kct-analytics',
    label: 'Internship',
    shortName: 'Kumaraguru',
    role: 'Academic Performance Analytics Intern',
    org: 'Kumaraguru College of Technology',
    dates: 'Nov 2025 – Apr 2026',
  },
  forge: {
    id: 'forge-trainee',
    label: 'Work experience',
    shortName: 'Forge',
    role: 'Graduate Innovation Engineer Trainee',
    org: 'Forge Innovations & Ventures',
    dates: 'Aug 2024 – Mar 2025',
  },
} as const;
type WorkExperience = typeof jobs[keyof typeof jobs];

// A role and its project share one dialog, including its media and playback state.
export const projectDialogId = (project: Project) =>
  project.job ? 'year-' + project.job.id : 'work-' + project.slug;

export const projects: Project[] = [
  {
    slug: 'ai-shopping-benchmark',
    title: 'AI Shopping Benchmark',
    job: jobs.benchmark,
    summary: 'I collected responses to shopping queries and worked as a blind rater. I scored answers without seeing which assistant wrote them, so I could focus on whether each recommendation met the shopper’s requirements.',
    result: 'The India Wave 1 report covers six AI interfaces across 12 categories. ChatGPT and Grok tied for first overall at 84.4. ChatGPT performed particularly well on links and prices, while Grok stood out on shopping filters and deals.',
    tags: ['LLM evaluation', 'Blind rating', 'Product link validation', 'Inter-rater reliability'],
    screenshot: null,
    caseStudy: 'https://buythroughwords.com/benchmark',
  },
  {
    slug: 'academic-performance-analytics',
    title: 'Academic Performance Analytics',
    job: jobs.analytics,
    summary: 'A student can pass every course and still need support. During my internship, I built the Academic Intelligence Platform to help faculty see where exam marks lagged behind coursework and which subjects students found difficult.',
    result: 'The student dashboard shows a 100% pass rate alongside five subjects with low internal marks. The semester chart shows how those marks changed. Feedback about learning difficulties and career goals gives a mentor context for the next meeting.',
    tags: ['Python', 'Pandas', 'Streamlit', 'Altair', 'Scikit-learn', 'Random Forest', 'Joblib', 'Ollama'],
    screenshot: null,
    caseStudy: null,
  },
  {
    slug: 'secure-ehr-qr',
    title: 'NUCLEUS · Secure EHR Sharing',
    summary:
      'A patient visiting a new clinic might need to share just one lab report. I built the Patient app to let them choose the file and control when it can be opened. The Clinician app handles the other side of that exchange, from scanning the QR code to displaying the authorised record.',
    result:
      'Our paper reports tests on 500 synthetic patient files. Single-segment codes had the highest scan success, at 99.2–99.6%. With three segments, it fell to 97.1%.',
    tags: ['Flutter', 'Dart', 'Firebase Auth', 'Cloud Firestore', 'Health Connect', 'Mobile Scanner', 'QR Flutter'],
    screenshot: null,
    caseStudy: '/Secure_EHR_Sharing_Encrypted_QR.pdf',
  },
  {
    slug: 'adaptive-rag-command-center',
    title: 'Adaptive RAG Command Center',
    summary:
      'When a document assistant gives a wrong answer, did the search miss the right passage or did the model misread it? I built Adaptive RAG Command Center to help tell those failures apart. It shows what the search found, which passages reached the model and how well they support its answer.',
    result:
      'The sample question “What is adaptive RAG?” returned four candidate passages. Two reached the model. One defined the concept in the project notes, and the other came from a research survey. The classic dashboard shows how all four scored.',
    tags: ['Python', 'FastAPI', 'BM25', 'Groq', 'Next.js', 'TypeScript', 'React Three Fiber', 'Tailwind CSS', 'Render', 'Vercel'],
    screenshot: null,
    caseStudy: null,
  },
  {
    slug: 'ros2-tow-truck-robot',
    title: 'Autonomous Tow Truck with ROS 2 and LiDAR',
    job: jobs.forge,
    summary:
      'Our team set out to build a robot that could tow loads across an industrial floor. The challenge was keeping the truck on its intended path as it turned. We used a smaller rover to test navigation while we built the larger chassis.',
    result:
      'Closed-loop PID control improved manoeuvring accuracy by 25%. Designing and testing parts with 3D printing cut the time between prototypes by 30%.',
    tags: ['ROS 2', 'LiDAR', 'Python', 'PID control', 'Fusion 360', '3D printing'],
    screenshot: null,
    caseStudy: null,
  },
  {
    slug: 'envisio-accessible-portal',
    title: 'ENVISIO · Learning at your own pace',
    summary:
      'What can a student do when a lesson starts to feel frustrating? At Wiseaithon 2024, I explored a simple way to ask for a break or a slower pace without leaving the activity.',
    result:
      'I built two React prototypes during the 24-hour hackathon. The judges recognised the project for its approach to inclusive learning.',
    tags: ['React', 'JavaScript', 'TensorFlow.js', 'COCO-SSD', 'face-api.js', 'Canvas', 'CSS'],
    screenshot: null,
    caseStudy: null,
  },
];

export const upcoming = [
  {
    title: 'Olist',
    focus: 'Delivery & customer satisfaction',
    summary: 'Which delays lead to the worst reviews? I’ll compare promised and actual delivery dates across Brazilian orders, then map out where to improve service first.',
    tools: 'SQL · Python · Power BI',
  },
  {
    title: 'SevaSaathi',
    focus: 'Indian government services assistant',
    summary: 'A chatbot for Aadhaar, PAN, passport and EPF questions. It will cite official sources and show when an update agent last checked each page for changes.',
    tools: 'Python · Chroma · Streamlit',
  },
];

export type Milestone = {
  id: string;
  year: string;
  dates: string;
  role: string;
  org: string;
  type: 'experience' | 'education';
  badge: string;
  points: string[];
  link?: { label: string; href: string | null } | null;
};

// Unified milestone journey (newest first: 2026 -> 2020)
export const journey: (Milestone | WorkExperience)[] = [
  jobs.benchmark,
  {
    id: 'btech-kct',
    year: '2026',
    dates: '2023 – 2026',
    role: 'B.Tech in Artificial Intelligence & Data Science',
    org: 'Kumaraguru College of Technology, Coimbatore',
    type: 'education',
    badge: 'Undergraduate Degree',
    points: [
      'Graduated with 7.0 CGPA; core emphasis on machine learning, deep learning, NLP, RAG architectures, and data engineering.',
      'Authored & presented conference paper: "Emergency-Aware Secure Electronic Health Record Sharing Using Encrypted QR Codes" at IconDeepCom 2026.',
      'Built tools for evaluating retrieval in Adaptive RAG and explored accessible learning in ENVISIO.',
    ],
    link: { label: 'Conference paper (PDF)', href: '/Secure_EHR_Sharing_Encrypted_QR.pdf' },
  },
  jobs.analytics,
  jobs.forge,
  {
    id: 'polytechnic-diploma',
    year: '2020 – 2023',
    dates: '2020 – 2023',
    role: 'Diploma in Mechatronics Engineering',
    org: 'Nachimuthu Polytechnic College, Pollachi',
    type: 'education',
    badge: 'Diploma in Engineering',
    points: [
      'Graduated with First Class with Distinction (83%).',
      'Extensive practical foundation across industrial robotics, programmable logic controllers (PLCs), sensor networks, microcontrollers, and C/C++ embedded systems.',
      'Designed electro-mechanical mechanisms and automation control logic that provided the hardware foundation for transition into AI & Data Science.',
    ],
    link: null,
  },
];

export const experience = journey;

export const research = {
  title: 'Emergency-Aware Secure Electronic Health Record Sharing Using Encrypted QR Codes',
  venue: 'IconDeepCom 2026, 5th International Conference on Deep Sciences for Computing and Communications',
  host: 'SRM Institute of Science and Technology with Southern Taiwan University of Science & Technology',
  dates: '15–16 June 2026',
  coAuthors: 'N. Rajathi, Jeevanathithya A and Chandhiraleka M',
  pdf: '/Secure_EHR_Sharing_Encrypted_QR.pdf',
  certificate: '/certificate.jpg',
};

// The plan's four skill groups, filled from the resume. Trim to what you can defend in an interview.
export const skillGroups = [
  {
    name: 'Data & analysis',
    items: [
      'Pandas',
      'Matplotlib',
      'Data analysis',
      'Data visualization',
      'Data validation',
      'LLM evaluation',
      'Inter-rater reliability',
    ],
  },
  {
    name: 'Python & automation',
    items: ['Python', 'FastAPI', 'REST APIs', 'C', 'C++'],
  },
  {
    name: 'AI & LLMs',
    items: [
      'Prompt engineering',
      'RAG',
      'LangChain',
      'Ollama',
      'Vector search',
      'BM25',
      'Semantic reranking',
      'Scikit-learn',
      'TensorFlow',
      'NLP',
      'Computer vision',
      'OpenCV',
    ],
  },
  {
    name: 'Tools',
    items: [
      'Git',
      'ReactJS',
      'JavaScript',
      'HTML',
      'CSS',
      'PHP',
      'Firebase',
      'AES encryption',
      'RBAC',
      'ROS2',
      'Fusion 360',
      '3D printing',
    ],
  },
];

export const education = [
  {
    degree: 'B.Tech, AI & Data Science',
    school: 'Kumaraguru College of Technology',
    year: '2026',
  },
  {
    degree: 'Diploma, Mechatronics',
    school: 'Nachimuthu Polytechnic College',
    year: '2023',
  },
];
