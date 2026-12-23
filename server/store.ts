import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ActivityLog,
  AlumniMember,
  AnnouncementItem,
  AuthUser,
  CampusBootstrapData,
  CampusLocation,
  ChatbotKnowledgeItem,
  CollegeInformation,
  Department,
  StaffMember,
  UserRole,
} from '../shared/types.ts';

export interface StoredUser extends AuthUser {
  passwordHash: string;
  passwordSalt: string;
}

export interface CampusDatabase extends CampusBootstrapData {
  users: StoredUser[];
  activities: ActivityLog[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'campus-store.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf-8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

export function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

export function verifyPassword(password: string, hash: string, salt: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(hash, 'hex');
    if (derived.length !== stored.length) return false;
    return crypto.timingSafeEqual(derived, stored);
  } catch {
    return false;
  }
}

export function sanitizeUser(user: StoredUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export function signSessionToken(user: AuthUser): string {
  const secret = getSessionSecret();
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
    })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

export function verifySessionToken(token: string): { sub: string; email: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, signature] = parts;
    const secret = getSessionSecret();
    const expected = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('base64url');
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      sub?: string;
      email?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.email || typeof decoded.exp !== 'number') return null;
    if (Date.now() > decoded.exp) return null;
    return { sub: decoded.sub, email: decoded.email };
  } catch {
    return null;
  }
}

export function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

export function buildSeedDatabase(): CampusDatabase {
  const now = new Date().toISOString();
  const adminPw = hashPassword('Admin@123');
  const studentPw = hashPassword('Student@123');

  const users: StoredUser[] = [
    {
      id: 'usr-admin-01',
      name: 'Dr. Karthikeyan N',
      email: 'admin@smartcampus.edu',
      role: 'ADMIN',
      passwordHash: adminPw.hash,
      passwordSalt: adminPw.salt,
      createdAt: now,
    },
    {
      id: 'usr-student-01',
      name: 'Ananya Sundaram',
      email: 'student@smartcampus.edu',
      role: 'USER',
      passwordHash: studentPw.hash,
      passwordSalt: studentPw.salt,
      createdAt: now,
    },
  ];

  const departments: Department[] = [
    {
      id: 'dept-cse',
      name: 'Computer Science and Engineering',
      code: 'CSE',
      hodName: 'Dr. S. Karthikeyan',
      description: 'Focused on software engineering, cloud systems, cybersecurity, and scalable web architectures with industry-integrated labs.',
      programs: ['B.E. CSE', 'M.E. CSE', 'Ph.D. Computing'],
      intakeCount: 180,
      blockName: 'A-Block (Turing Wing)',
      updatedAt: now,
    },
    {
      id: 'dept-aids',
      name: 'Artificial Intelligence and Data Science',
      code: 'AI&DS',
      hodName: 'Dr. M. Priya Dharshini',
      description: 'Equips students with applied machine learning, natural language processing, computer vision, and big data analytics.',
      programs: ['B.Tech. AI&DS', 'M.Tech. Data Science'],
      intakeCount: 120,
      blockName: 'B-Block (Ramanujan Wing)',
      updatedAt: now,
    },
    {
      id: 'dept-ece',
      name: 'Electronics and Communication Engineering',
      code: 'ECE',
      hodName: 'Dr. R. Balasubramanian',
      description: 'Covers VLSI design, embedded systems, IoT networks, signal processing, and next-generation wireless communication.',
      programs: ['B.E. ECE', 'M.E. VLSI Design'],
      intakeCount: 120,
      blockName: 'C-Block (Bhabha Wing)',
      updatedAt: now,
    },
    {
      id: 'dept-mech',
      name: 'Mechanical Engineering',
      code: 'MECH',
      hodName: 'Dr. V. Senthil Kumar',
      description: 'Strong hands-on curriculum in CAD/CAM, robotics, thermal systems, additive manufacturing, and EV powertrain design.',
      programs: ['B.E. Mechanical', 'M.E. CAD/CAM'],
      intakeCount: 60,
      blockName: 'D-Block (Visvesvaraya Wing)',
      updatedAt: now,
    },
    {
      id: 'dept-it',
      name: 'Information Technology',
      code: 'IT',
      hodName: 'Dr. K. Kavitha',
      description: 'Prepares engineers for full-stack application development, database architecture, DevOps automation, and enterprise IT.',
      programs: ['B.Tech. IT'],
      intakeCount: 120,
      blockName: 'A-Block (Level 3)',
      updatedAt: now,
    },
    {
      id: 'dept-mba',
      name: 'Management Studies',
      code: 'MBA',
      hodName: 'Dr. L. Meenakshi',
      description: 'Postgraduate management program combining analytics, finance, marketing strategy, and technology entrepreneurship.',
      programs: ['MBA (2 Years)'],
      intakeCount: 60,
      blockName: 'Admin & PG Block',
      updatedAt: now,
    },
  ];

  const staff: StaffMember[] = [
    {
      id: 'stf-01',
      name: 'Dr. S. Karthikeyan',
      category: 'Teaching',
      department: 'Computer Science and Engineering',
      designation: 'Professor & HOD',
      qualification: 'Ph.D. (Anna University), M.E. CSE',
      email: 'karthikeyan.cse@smartcampus.edu',
      phone: '+91 422 256 1101',
      officeRoom: 'A-Block, Room 102',
      photoUrl: '/src/assets/images/staff_portrait_male_1797940940090.jpg',
      bio: '18 years of academic and research leadership in distributed computing and network security.',
      updatedAt: now,
    },
    {
      id: 'stf-02',
      name: 'Dr. M. Priya Dharshini',
      category: 'Teaching',
      department: 'Artificial Intelligence and Data Science',
      designation: 'Professor & HOD',
      qualification: 'Ph.D. (IIT Madras), M.Tech. AI',
      email: 'priya.aids@smartcampus.edu',
      phone: '+91 422 256 1104',
      officeRoom: 'B-Block, Room 201',
      photoUrl: '/src/assets/images/staff_portrait_female_1797940940028.jpg',
      bio: 'Leads the Tamil NLP and Applied Machine Learning research group with over 35 indexed publications.',
      updatedAt: now,
    },
    {
      id: 'stf-03',
      name: 'Dr. R. Balasubramanian',
      category: 'Teaching',
      department: 'Electronics and Communication Engineering',
      designation: 'Professor & HOD',
      qualification: 'Ph.D. (NIT Trichy), M.E. VLSI',
      email: 'balasubramanian.ece@smartcampus.edu',
      phone: '+91 422 256 1110',
      officeRoom: 'C-Block, Room 108',
      photoUrl: '',
      bio: 'Specialist in low-power embedded architecture, IoT sensor fabrics, and 5G RF systems.',
      updatedAt: now,
    },
    {
      id: 'stf-04',
      name: 'Prof. N. Aravind',
      category: 'Teaching',
      department: 'Computer Science and Engineering',
      designation: 'Associate Professor',
      qualification: 'M.E. Software Engineering (Ph.D. Pursuing)',
      email: 'aravind.cse@smartcampus.edu',
      phone: '+91 422 256 1118',
      officeRoom: 'A-Block, Room 214',
      photoUrl: '',
      bio: 'Faculty coordinator for cloud computing, full-stack engineering, and final-year capstone projects.',
      updatedAt: now,
    },
    {
      id: 'stf-05',
      name: 'Dr. K. Kavitha',
      category: 'Teaching',
      department: 'Information Technology',
      designation: 'Professor & HOD',
      qualification: 'Ph.D., M.Tech. Information Technology',
      email: 'kavitha.it@smartcampus.edu',
      phone: '+91 422 256 1122',
      officeRoom: 'A-Block, Room 305',
      photoUrl: '',
      bio: 'Directs curriculum modernization in database internals, enterprise UX, and DevOps delivery.',
      updatedAt: now,
    },
    {
      id: 'stf-06',
      name: 'Dr. V. Senthil Kumar',
      category: 'Teaching',
      department: 'Mechanical Engineering',
      designation: 'Professor & HOD',
      qualification: 'Ph.D. Mechanical Engineering',
      email: 'senthil.mech@smartcampus.edu',
      phone: '+91 422 256 1130',
      officeRoom: 'D-Block, Room 104',
      photoUrl: '',
      bio: 'Advises the Smart EV & Robotics Innovation Club and oversees the CNC fabrication bay.',
      updatedAt: now,
    },
    {
      id: 'stf-07',
      name: 'Mr. P. Muruganandam',
      category: 'Non-Teaching',
      department: 'Administration & Office',
      designation: 'Administrative Officer',
      qualification: 'MBA, B.Com',
      email: 'office.admin@smartcampus.edu',
      phone: '+91 422 256 1200',
      officeRoom: 'Main Admin Block, Ground Floor',
      photoUrl: '',
      bio: 'Oversees admissions verification, student certificates, scholarships, and campus operations.',
      updatedAt: now,
    },
    {
      id: 'stf-08',
      name: 'Mrs. S. Lakshmi Narayanan',
      category: 'Non-Teaching',
      department: 'Central Library',
      designation: 'Chief Librarian',
      qualification: 'M.L.I.S., M.Phil.',
      email: 'library@smartcampus.edu',
      phone: '+91 422 256 1215',
      officeRoom: 'Central Library, Help Desk',
      photoUrl: '',
      bio: 'Manages 68,000+ print volumes, IEEE/ACM digital journals, and the quiet reading lounge.',
      updatedAt: now,
    },
  ];

  const alumni: AlumniMember[] = [
    {
      id: 'alu-01',
      name: 'Harishankar Venkat',
      graduationYear: 2021,
      department: 'Computer Science and Engineering',
      currentCompany: 'Zoho Corporation',
      designation: 'Senior Software Engineer',
      location: 'Chennai, Tamil Nadu',
      email: 'harishankar.v@alumni.smartcampus.edu',
      achievements: 'Architected high-throughput workflow engines serving 10M+ business users.',
      photoUrl: '',
      updatedAt: now,
    },
    {
      id: 'alu-02',
      name: 'Divya Bharathi R',
      graduationYear: 2022,
      department: 'Artificial Intelligence and Data Science',
      currentCompany: 'Microsoft India',
      designation: 'Applied ML Scientist',
      location: 'Bengaluru, Karnataka',
      email: 'divya.b@alumni.smartcampus.edu',
      achievements: 'Gold medalist; builds multilingual speech understanding models for Indian languages.',
      photoUrl: '',
      updatedAt: now,
    },
    {
      id: 'alu-03',
      name: 'Praveen Rajendran',
      graduationYear: 2019,
      department: 'Electronics and Communication Engineering',
      currentCompany: 'Qualcomm',
      designation: 'Staff Hardware Engineer',
      location: 'Hyderabad, Telangana',
      email: 'praveen.r@alumni.smartcampus.edu',
      achievements: 'Co-holds 2 patents in energy-efficient mobile baseband verification.',
      photoUrl: '',
      updatedAt: now,
    },
    {
      id: 'alu-04',
      name: 'Nithya Shree M',
      graduationYear: 2023,
      department: 'Information Technology',
      currentCompany: 'Freshworks',
      designation: 'Product Engineer',
      location: 'Chennai, Tamil Nadu',
      email: 'nithya.m@alumni.smartcampus.edu',
      achievements: 'Winner of Smart India Hackathon 2022; actively mentors student coding clubs.',
      photoUrl: '',
      updatedAt: now,
    },
    {
      id: 'alu-05',
      name: 'Ashwin Kumar S',
      graduationYear: 2020,
      department: 'Mechanical Engineering',
      currentCompany: 'Ather Energy',
      designation: 'Lead Thermal Systems Engineer',
      location: 'Hosur, Tamil Nadu',
      email: 'ashwin.k@alumni.smartcampus.edu',
      achievements: 'Leads battery thermal optimization for next-generation electric scooters.',
      photoUrl: '',
      updatedAt: now,
    },
    {
      id: 'alu-06',
      name: 'Keerthana Balasubramaniam',
      graduationYear: 2024,
      department: 'Computer Science and Engineering',
      currentCompany: 'TCS Digital',
      designation: 'Cloud Platform Analyst',
      location: 'Coimbatore, Tamil Nadu',
      email: 'keerthana.b@alumni.smartcampus.edu',
      achievements: 'Best Outgoing Student 2024; guides campus placement preparation sessions.',
      photoUrl: '',
      updatedAt: now,
    },
  ];

  const campusLocations: CampusLocation[] = [
    {
      id: 'loc-office',
      name: 'Main Administrative Office',
      category: 'Office',
      buildingCode: 'ADM-01',
      description: 'Central reception, Admissions cell, Principal chamber, Controller of Examinations, and scholarship desk.',
      timings: 'Mon – Sat · 8:45 AM – 5:00 PM',
      floors: 'Ground & 1st Floor',
      contact: '+91 422 256 1200',
      guidance: 'Walk straight 60m north from the Main Gate along the central avenue.',
      mapX: 500,
      mapY: 420,
      updatedAt: now,
    },
    {
      id: 'loc-cse',
      name: 'A-Block · CSE & IT Departments',
      category: 'Department',
      buildingCode: 'BLK-A',
      description: 'Houses Computer Science & Engineering, Information Technology, faculty cabins, seminar hall, and smart classrooms.',
      timings: 'Mon – Sat · 8:30 AM – 6:00 PM',
      floors: '3 Floors',
      contact: '+91 422 256 1101',
      guidance: 'Located to the west of the Central Lawn, directly left of the fountain courtyard.',
      mapX: 255,
      mapY: 255,
      updatedAt: now,
    },
    {
      id: 'loc-aids',
      name: 'B-Block · AI & Data Science Lab',
      category: 'Laboratory',
      buildingCode: 'LAB-B',
      description: 'GPU-equipped Deep Learning lab, Tamil NLP studio, cloud sandbox workstations, and collaborative project pods.',
      timings: 'Mon – Sat · 8:30 AM – 7:00 PM',
      floors: '3 Floors',
      contact: '+91 422 256 1104',
      guidance: 'North-west wing connected by the covered skyway from A-Block.',
      mapX: 300,
      mapY: 118,
      updatedAt: now,
    },
    {
      id: 'loc-library',
      name: 'Central Digital Library',
      category: 'Library',
      buildingCode: 'LIB-01',
      description: 'Two-storey modern library with 68,000+ books, IEEE/Springer digital access, e-learning booths, and quiet study zones.',
      timings: 'Mon – Sat · 8:00 AM – 8:30 PM',
      floors: '2 Floors',
      contact: '+91 422 256 1215',
      guidance: 'Positioned right behind the Central Lawn fountain — the glass-fronted north-center hall.',
      mapX: 525,
      mapY: 155,
      updatedAt: now,
    },
    {
      id: 'loc-auditorium',
      name: 'Kalam Main Auditorium',
      category: 'Auditorium',
      buildingCode: 'AUD-01',
      description: '1,200-seat air-conditioned auditorium hosting convocations, technical symposiums, guest lectures, and cultural fests.',
      timings: 'Event Schedule · 8:30 AM – 9:00 PM',
      floors: 'Main Hall & Balcony',
      contact: '+91 422 256 1230',
      guidance: 'East of the Central Lawn; accessible via the landscaped stone plaza.',
      mapX: 735,
      mapY: 225,
      updatedAt: now,
    },
    {
      id: 'loc-ece',
      name: 'C-Block · ECE & Mech Wing',
      category: 'Department',
      buildingCode: 'BLK-C',
      description: 'Electronics, VLSI fabrication lab, IoT prototyping studio, robotics workshop, and CAD/CAM simulation labs.',
      timings: 'Mon – Sat · 8:30 AM – 5:45 PM',
      floors: '3 Floors',
      contact: '+91 422 256 1110',
      guidance: 'Located on the south-east corridor past the Auditorium plaza.',
      mapX: 755,
      mapY: 385,
      updatedAt: now,
    },
    {
      id: 'loc-hostel',
      name: 'Student Hostels (Cauvery & Vaigai)',
      category: 'Hostel',
      buildingCode: 'HST-01',
      description: 'Safe residential blocks with Wi-Fi, study halls, purified drinking water, indoor games, and 24/7 security.',
      timings: '24 Hours (Gate curfew 9:00 PM)',
      floors: '4 Floors each',
      contact: '+91 422 256 1300',
      guidance: 'Situated in the quiet north-east residential zone past the Central Library.',
      mapX: 845,
      mapY: 112,
      updatedAt: now,
    },
    {
      id: 'loc-canteen',
      name: 'Campus Food Court & Canteen',
      category: 'Canteen',
      buildingCode: 'CNT-01',
      description: 'Hygienic vegetarian and South Indian dining hall, juice bar, bakery counter, and outdoor shaded seating.',
      timings: 'Mon – Sat · 7:30 AM – 7:30 PM',
      floors: 'Ground Floor',
      contact: '+91 422 256 1320',
      guidance: 'South-west courtyard beside A-Block and the student walkway.',
      mapX: 210,
      mapY: 425,
      updatedAt: now,
    },
    {
      id: 'loc-parking',
      name: 'Two-Wheeler & Bus Parking',
      category: 'Parking',
      buildingCode: 'PRK-01',
      description: 'Dedicated shaded parking bays for student two-wheelers, faculty cars, EV charging points, and 22 college buses.',
      timings: 'Mon – Sat · 7:00 AM – 8:00 PM',
      floors: 'Open Bays',
      contact: '+91 422 256 1390',
      guidance: 'Immediately inside the Main Gate entrance on the right and left flanks.',
      mapX: 500,
      mapY: 530,
      updatedAt: now,
    },
  ];

  const collegeInformation: CollegeInformation = {
    collegeName: 'Smart Campus Institute of Technology',
    shortName: 'SCIT',
    tagline: 'Engineering Excellence Powered by Responsible Innovation',
    welcomeMessage: 'Welcome to Smart Campus Institute of Technology — where curiosity meets practical engineering.',
    introduction: 'An autonomous engineering institution in Coimbatore nurturing future-ready technologists through project-based learning, industry labs, and compassionate mentorship.',
    aboutText: 'Founded in 2004, Smart Campus Institute of Technology (SCIT) spans a lush 32-acre digital campus in Coimbatore, Tamil Nadu. Affiliated to Anna University and accredited with NAAC A+ grade, the institution bridges core engineering fundamentals with artificial intelligence, embedded systems, and sustainable design.',
    vision: 'To be a globally respected center for engineering education, applied research, and ethical leadership that transforms rural and urban communities.',
    mission: 'Deliver outcome-based technical education with hands-on laboratories; foster interdisciplinary research and industry partnerships; cultivate strong character, communication, and lifelong learning among every student.',
    establishedYear: '2004',
    affiliation: 'Autonomous · Affiliated to Anna University, Chennai',
    accreditation: 'NAAC A+ Grade · NBA Accredited (CSE, ECE, IT)',
    admissionDetails: 'UG Admissions (B.E. / B.Tech.) are conducted via Tamil Nadu Engineering Admissions (TNEA) single-window counselling and institutional management quota. Minimum eligibility: 45% aggregate in Physics, Chemistry, and Mathematics (40% for reserved categories). PG Admissions (M.E. / MBA) accept TANCET / GATE scores. Contact the Admissions Cell in ADM-01 or call +91 422 256 1200.',
    academicInfo: 'Follows a Choice-Based Credit System (CBCS) across two semesters per academic year (Odd: Aug–Dec, Even: Jan–May). Includes mandatory industry internships in Semester 6, mini-projects in Semester 5, and a capstone final-year project guided by faculty mentors. 75% minimum attendance is required to appear for end-semester examinations.',
    coursesOffered: [
      { name: 'B.E. Computer Science and Engineering', level: 'UG', duration: '4 Years', department: 'CSE', intake: 180 },
      { name: 'B.Tech. Artificial Intelligence and Data Science', level: 'UG', duration: '4 Years', department: 'AI&DS', intake: 120 },
      { name: 'B.E. Electronics and Communication Engineering', level: 'UG', duration: '4 Years', department: 'ECE', intake: 120 },
      { name: 'B.Tech. Information Technology', level: 'UG', duration: '4 Years', department: 'IT', intake: 120 },
      { name: 'B.E. Mechanical Engineering', level: 'UG', duration: '4 Years', department: 'MECH', intake: 60 },
      { name: 'M.E. Computer Science and Engineering', level: 'PG', duration: '2 Years', department: 'CSE', intake: 18 },
      { name: 'M.E. VLSI Design', level: 'PG', duration: '2 Years', department: 'ECE', intake: 18 },
      { name: 'Master of Business Administration (MBA)', level: 'PG', duration: '2 Years', department: 'MBA', intake: 60 },
    ],
    facilities: [
      { name: 'Central Digital Library', description: '68,000+ books, IEEE/Springer digital journals, and silent reading pods.', timing: '8:00 AM – 8:30 PM' },
      { name: 'AI & GPU Research Lab', description: 'High-performance workstations, cloud clusters, and robotics testbeds.', timing: '8:30 AM – 7:00 PM' },
      { name: 'Kalam Main Auditorium', description: '1,200-seat acoustically designed hall for symposiums and convocations.', timing: 'By Schedule' },
      { name: 'Hostel & Dining', description: 'Separate residential blocks for boys and girls with hygienic mess.', timing: '24 Hours' },
      { name: 'Campus Wi-Fi & Buses', description: '1 Gbps campus-wide fiber network and 22 bus routes across Coimbatore.', timing: '7:00 AM – 8:00 PM' },
      { name: 'Sports & Wellness Center', description: 'Basketball, cricket ground, indoor badminton court, and health clinic.', timing: '6:00 AM – 7:30 PM' },
    ],
    contactAddress: 'Smart Campus Avenue, Saravanampatti, Coimbatore – 641035, Tamil Nadu, India',
    contactEmail: 'info@smartcampus.edu',
    contactPhone: '+91 422 256 1200',
    officeHours: 'Monday to Saturday · 8:45 AM – 5:00 PM',
    website: 'https://smartcampus.edu',
    updatedAt: now,
  };

  const announcements: AnnouncementItem[] = [
    {
      id: 'ann-01',
      title: 'Admissions Open for Academic Year 2026–27 (UG & PG)',
      category: 'Announcement',
      summary: 'Enquiry desk is open at ADM-01 from 9:00 AM to 4:30 PM for B.E., B.Tech., M.E., and MBA applicants. Merit scholarships available for TNEA top rank holders.',
      date: '2026-12-28',
      venue: 'Main Administrative Office (ADM-01)',
      pinned: true,
      updatedAt: now,
    },
    {
      id: 'ann-02',
      title: 'SmartTech 2027 National Level Symposium & Hackathon',
      category: 'Event',
      summary: 'Register your 3-member student teams for AI, Full-Stack Web, Robotics, and Paper Presentation tracks. Cash prizes worth ₹1,50,000.',
      date: '2027-01-18',
      venue: 'Kalam Main Auditorium & B-Block Labs',
      pinned: true,
      updatedAt: now,
    },
    {
      id: 'ann-03',
      title: 'SCIT Awarded NAAC A+ Re-Accreditation',
      category: 'News',
      summary: 'Smart Campus Institute of Technology achieves NAAC A+ grade recognizing academic rigor, placement record, and digital campus infrastructure.',
      date: '2026-12-10',
      venue: 'Campus Wide',
      pinned: false,
      updatedAt: now,
    },
    {
      id: 'ann-04',
      title: 'Campus Placement Drive — Zoho & Freshworks',
      category: 'Announcement',
      summary: 'Final-year CSE, AI&DS, IT, and ECE students with zero standing arrears must confirm registration with the Placement Cell before Friday.',
      date: '2027-01-09',
      venue: 'A-Block Seminar Hall',
      pinned: false,
      updatedAt: now,
    },
  ];

  const chatbotKnowledge: ChatbotKnowledgeItem[] = [
    {
      id: 'kb-01',
      topic: 'College Bus & Transport',
      question: 'What bus routes and timings are available?',
      answer: 'SCIT operates 22 college buses covering Gandhipuram, Ukkadam, Peelamedu, RS Puram, Avinashi, and Tiruppur. Buses arrive on campus by 8:25 AM and depart at 4:45 PM after regular classes.',
      language: 'Bilingual',
      keywords: ['bus', 'transport', 'timing', 'route', 'பேருந்து'],
      updatedAt: now,
    },
    {
      id: 'kb-02',
      topic: 'Scholarships',
      question: 'Are merit or first-graduate scholarships available?',
      answer: 'Yes. SCIT supports Tamil Nadu Government First-Graduate Scholarships, BC/MBC/SC/ST welfare scholarships, and institutional Merit Scholarships (up to 50% tuition fee waiver) for high-scoring students. Contact the ADM-01 scholarship desk for documents.',
      language: 'Bilingual',
      keywords: ['scholarship', 'fee', 'waiver', 'first graduate', 'உதவித்தொகை'],
      updatedAt: now,
    },
    {
      id: 'kb-03',
      topic: 'Hostel Facilities',
      question: 'How to apply for hostel accommodation?',
      answer: 'Separate hostels (Cauvery for Women, Vaigai for Men) offer Wi-Fi, study halls, purified water, and nutritious South Indian dining. Submit the hostel application form at ADM-01 during admission.',
      language: 'Bilingual',
      keywords: ['hostel', 'room', 'mess', 'food', 'விடுதி'],
      updatedAt: now,
    },
    {
      id: 'kb-04',
      topic: 'Attendance & Exams',
      question: 'What is the minimum attendance requirement?',
      answer: 'Students must maintain at least 75% attendance in each semester to appear for Anna University autonomous end-semester examinations.',
      language: 'English',
      keywords: ['attendance', 'exam', 'semester', 'rules', 'வருகை'],
      updatedAt: now,
    },
  ];

  const activities: ActivityLog[] = [
    {
      id: 'act-01',
      action: 'Seeded',
      module: 'System',
      targetName: 'Initial Smart Campus dataset loaded',
      actorName: 'Dr. Karthikeyan N',
      actorEmail: 'admin@smartcampus.edu',
      createdAt: now,
    },
  ];

  return {
    users,
    staff,
    alumni,
    departments,
    campusLocations,
    collegeInformation,
    announcements,
    chatbotKnowledge,
    activities,
  };
}

let cachedDb: CampusDatabase | null = null;

export function loadDatabase(): CampusDatabase {
  if (cachedDb) return cachedDb;
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as CampusDatabase;
      if (parsed && Array.isArray(parsed.staff) && Array.isArray(parsed.users) && parsed.collegeInformation) {
        cachedDb = parsed;
        return cachedDb;
      }
    } catch (err) {
      console.error('Failed to read existing campus store, recreating seed:', err);
    }
  }
  const seeded = buildSeedDatabase();
  saveDatabase(seeded);
  cachedDb = seeded;
  return cachedDb;
}

export function saveDatabase(db: CampusDatabase): void {
  ensureDataDir();
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tempPath, DB_FILE);
  cachedDb = db;
}

export function logActivity(
  db: CampusDatabase,
  action: ActivityLog['action'],
  moduleName: string,
  targetName: string,
  actor: AuthUser
): void {
  db.activities.unshift({
    id: generateId('act'),
    action,
    module: moduleName,
    targetName: targetName.slice(0, 120),
    actorName: actor.name,
    actorEmail: actor.email,
    createdAt: new Date().toISOString(),
  });
  if (db.activities.length > 60) {
    db.activities = db.activities.slice(0, 60);
  }
}

export function getPublicBootstrap(db: CampusDatabase): CampusBootstrapData {
  return {
    staff: db.staff,
    alumni: db.alumni,
    departments: db.departments,
    campusLocations: db.campusLocations,
    collegeInformation: db.collegeInformation,
    announcements: db.announcements,
    chatbotKnowledge: db.chatbotKnowledge,
  };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function cleanStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => cleanString(item, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim().slice(0, maxLen))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

export function createUserAccount(
  db: CampusDatabase,
  name: string,
  email: string,
  password: string,
  role: UserRole
): StoredUser {
  const { hash, salt } = hashPassword(password);
  const newUser: StoredUser = {
    id: generateId('usr'),
    name: cleanString(name, 80),
    email: email.trim().toLowerCase(),
    role,
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  saveDatabase(db);
  return newUser;
}
