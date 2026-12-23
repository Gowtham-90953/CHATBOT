export type UserRole = 'ADMIN' | 'USER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export type StaffCategory = 'Teaching' | 'Non-Teaching';

export interface StaffMember {
  id: string;
  name: string;
  category: StaffCategory;
  department: string;
  designation: string;
  qualification: string;
  email: string;
  phone: string;
  officeRoom: string;
  photoUrl: string;
  bio: string;
  updatedAt: string;
}

export interface AlumniMember {
  id: string;
  name: string;
  graduationYear: number;
  department: string;
  currentCompany: string;
  designation: string;
  location: string;
  email: string;
  achievements: string;
  photoUrl: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  hodName: string;
  description: string;
  programs: string[];
  intakeCount: number;
  blockName: string;
  updatedAt: string;
}

export type CampusLocationCategory =
  | 'Department'
  | 'Library'
  | 'Auditorium'
  | 'Laboratory'
  | 'Hostel'
  | 'Canteen'
  | 'Office'
  | 'Parking';

export interface CampusLocation {
  id: string;
  name: string;
  category: CampusLocationCategory;
  buildingCode: string;
  description: string;
  timings: string;
  floors: string;
  contact: string;
  guidance: string;
  mapX: number; // 0 - 1000 SVG coordinate
  mapY: number; // 0 - 600 SVG coordinate
  updatedAt: string;
}

export interface CourseItem {
  name: string;
  level: 'UG' | 'PG' | 'Research';
  duration: string;
  department: string;
  intake: number;
}

export interface FacilityItem {
  name: string;
  description: string;
  timing: string;
}

export interface CollegeInformation {
  collegeName: string;
  shortName: string;
  tagline: string;
  welcomeMessage: string;
  introduction: string;
  aboutText: string;
  vision: string;
  mission: string;
  establishedYear: string;
  affiliation: string;
  accreditation: string;
  admissionDetails: string;
  academicInfo: string;
  coursesOffered: CourseItem[];
  facilities: FacilityItem[];
  contactAddress: string;
  contactEmail: string;
  contactPhone: string;
  officeHours: string;
  website: string;
  updatedAt: string;
}

export type AnnouncementCategory = 'Announcement' | 'Event' | 'News';

export interface AnnouncementItem {
  id: string;
  title: string;
  category: AnnouncementCategory;
  summary: string;
  date: string;
  venue: string;
  pinned: boolean;
  updatedAt: string;
}

export type KnowledgeLanguage = 'Tamil' | 'English' | 'Tanglish' | 'Bilingual';

export interface ChatbotKnowledgeItem {
  id: string;
  topic: string;
  question: string;
  answer: string;
  language: KnowledgeLanguage;
  keywords: string[];
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  action: 'Created' | 'Updated' | 'Deleted' | 'Seeded';
  module: string;
  targetName: string;
  actorName: string;
  actorEmail: string;
  createdAt: string;
}

export interface CampusBootstrapData {
  staff: StaffMember[];
  alumni: AlumniMember[];
  departments: Department[];
  campusLocations: CampusLocation[];
  collegeInformation: CollegeInformation;
  announcements: AnnouncementItem[];
  chatbotKnowledge: ChatbotKnowledgeItem[];
}

export interface AdminOverviewData {
  counts: {
    staff: number;
    alumni: number;
    departments: number;
    announcements: number;
    campusLocations: number;
    chatbotKnowledge: number;
    users: number;
  };
  activities: ActivityLog[];
  users: AuthUser[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isError?: boolean;
}
