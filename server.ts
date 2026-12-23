import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import type {
  AlumniMember,
  AnnouncementCategory,
  AnnouncementItem,
  AuthUser,
  CampusLocation,
  CampusLocationCategory,
  ChatbotKnowledgeItem,
  CourseItem,
  Department,
  FacilityItem,
  KnowledgeLanguage,
  StaffCategory,
  StaffMember,
} from './shared/types.ts';
import {
  buildSeedDatabase,
  cleanString,
  cleanStringArray,
  createUserAccount,
  generateId,
  getPublicBootstrap,
  isValidEmail,
  loadDatabase,
  logActivity,
  sanitizeUser,
  saveDatabase,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './server/store.ts';

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

const VALID_STAFF_CATEGORIES: StaffCategory[] = ['Teaching', 'Non-Teaching'];
const VALID_LOCATION_CATEGORIES: CampusLocationCategory[] = [
  'Department',
  'Library',
  'Auditorium',
  'Laboratory',
  'Hostel',
  'Canteen',
  'Office',
  'Parking',
];
const VALID_ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = ['Announcement', 'Event', 'News'];
const VALID_KB_LANGUAGES: KnowledgeLanguage[] = ['Tamil', 'English', 'Tanglish', 'Bilingual'];

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return token;
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies.sc_session || null;
}

function resolveUser(req: Request): AuthUser | null {
  const token = extractToken(req);
  if (!token) return null;
  const payload = verifySessionToken(token);
  if (!payload) return null;
  const db = loadDatabase();
  const found = db.users.find((u) => u.id === payload.sub && u.email === payload.email);
  if (!found) return null;
  return sanitizeUser(found);
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = resolveUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const user = resolveUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  if (user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Administrator access required for this action.' });
    return;
  }
  req.authUser = user;
  next();
}

function setSessionCookie(res: Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    `sc_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 7}`
  );
}

function clearSessionCookie(res: Response): void {
  res.setHeader('Set-Cookie', 'sc_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
}

function sanitizeImageUrl(raw: unknown): string {
  const url = cleanString(raw, 400);
  if (!url) return '';
  if (url.startsWith('/src/assets/') || url.startsWith('https://') || url.startsWith('http://')) {
    return url;
  }
  return '';
}

function clampNumber(raw: unknown, min: number, max: number, fallback: number): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function buildCampusContextPrompt(): string {
  const db = loadDatabase();
  const info = db.collegeInformation;

  const staffLines = db.staff
    .map(
      (s) =>
        `- ${s.name} | ${s.category} | Dept: ${s.department} | Designation: ${s.designation} | Qual: ${s.qualification} | Email: ${s.email} | Room: ${s.officeRoom}`
    )
    .join('\n');

  const alumniLines = db.alumni
    .map(
      (a) =>
        `- ${a.name} | Batch: ${a.graduationYear} | Dept: ${a.department} | ${a.designation} at ${a.currentCompany} (${a.location})`
    )
    .join('\n');

  const deptLines = db.departments
    .map(
      (d) =>
        `- ${d.name} (${d.code}) | HOD: ${d.hodName} | Block: ${d.blockName} | Intake: ${d.intakeCount} | Programs: ${d.programs.join(', ')}`
    )
    .join('\n');

  const locationLines = db.campusLocations
    .map(
      (l) =>
        `- ${l.name} [${l.category}, Code: ${l.buildingCode}] | Timings: ${l.timings} | Floors: ${l.floors} | Guide: ${l.guidance} | Details: ${l.description}`
    )
    .join('\n');

  const announcementLines = db.announcements
    .map((an) => `- [${an.category}] ${an.title} (${an.date}, Venue: ${an.venue}): ${an.summary}`)
    .join('\n');

  const kbLines = db.chatbotKnowledge
    .map((k) => `- Topic: ${k.topic} | Q: ${k.question} | A: ${k.answer}`)
    .join('\n');

  const courseLines = info.coursesOffered
    .map((c) => `- ${c.name} (${c.level}, ${c.duration}, Intake: ${c.intake})`)
    .join('\n');

  const facilityLines = info.facilities
    .map((f) => `- ${f.name}: ${f.description} (${f.timing})`)
    .join('\n');

  return `
COLLEGE PROFILE:
Name: ${info.collegeName} (${info.shortName})
Tagline: ${info.tagline}
Established: ${info.establishedYear}
Affiliation: ${info.affiliation}
Accreditation: ${info.accreditation}
About: ${info.aboutText}
Vision: ${info.vision}
Mission: ${info.mission}
Admissions: ${info.admissionDetails}
Academics: ${info.academicInfo}
Contact: ${info.contactAddress} | Phone: ${info.contactPhone} | Email: ${info.contactEmail} | Hours: ${info.officeHours} | Website: ${info.website}

COURSES OFFERED:
${courseLines}

DEPARTMENTS:
${deptLines}

FACILITIES:
${facilityLines}

STAFF DIRECTORY (Teaching & Non-Teaching):
${staffLines}

ALUMNI DIRECTORY:
${alumniLines}

CAMPUS MAP LOCATIONS:
${locationLines}

LATEST ANNOUNCEMENTS, EVENTS & NEWS:
${announcementLines}

ADMIN KNOWLEDGE BASE (FAQs):
${kbLines}
`.trim();
}

async function startServer(): Promise<void> {
  // Ensure database initializes on boot
  loadDatabase();

  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Smart Campus AI' });
  });

  // ── AUTH ROUTES ──────────────────────────────────────────────
  app.get('/api/auth/me', (req, res) => {
    const user = resolveUser(req);
    res.json({ user });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || password.length < 4) {
      res.status(400).json({ error: 'Please enter a valid email and password.' });
      return;
    }

    const db = loadDatabase();
    const found = db.users.find((u) => u.email.toLowerCase() === email);
    if (!found || !verifyPassword(password, found.passwordHash, found.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const user = sanitizeUser(found);
    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.json({ user, token });
  });

  app.post('/api/auth/register', (req, res) => {
    const name = cleanString(req.body?.name, 80);
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const db = loadDatabase();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    // Security guarantee: Self-registration ALWAYS assigns USER role; ignores any client-supplied role.
    const created = createUserAccount(db, name, email, password, 'USER');
    const user = sanitizeUser(created);
    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.status(201).json({ user, token });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // ── PUBLIC READ BOOTSTRAP ────────────────────────────────────
  app.get('/api/bootstrap', (_req, res) => {
    const db = loadDatabase();
    res.json(getPublicBootstrap(db));
  });

  // ── ADMIN OVERVIEW ───────────────────────────────────────────
  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const db = loadDatabase();
    res.json({
      counts: {
        staff: db.staff.length,
        alumni: db.alumni.length,
        departments: db.departments.length,
        announcements: db.announcements.length,
        campusLocations: db.campusLocations.length,
        chatbotKnowledge: db.chatbotKnowledge.length,
        users: db.users.length,
      },
      activities: db.activities.slice(0, 25),
      users: db.users.map(sanitizeUser),
    });
  });

  app.post('/api/admin/reset-seed', requireAdmin, (req: AuthenticatedRequest, res) => {
    const fresh = buildSeedDatabase();
    // Preserve current admin account if different from default seed
    const db = loadDatabase();
    for (const u of db.users) {
      if (!fresh.users.some((fu) => fu.email === u.email)) {
        fresh.users.push(u);
      }
    }
    logActivity(fresh, 'Seeded', 'System', 'Restored sample Smart Campus records', req.authUser!);
    saveDatabase(fresh);
    res.json(getPublicBootstrap(fresh));
  });

  // ── STAFF CRUD (ADMIN ONLY) ──────────────────────────────────
  app.post('/api/staff', requireAdmin, (req: AuthenticatedRequest, res) => {
    const name = cleanString(req.body?.name, 100);
    const department = cleanString(req.body?.department, 120);
    const designation = cleanString(req.body?.designation, 100);
    const qualification = cleanString(req.body?.qualification, 140);
    const email = cleanString(req.body?.email, 120);
    const category = VALID_STAFF_CATEGORIES.includes(req.body?.category)
      ? (req.body.category as StaffCategory)
      : 'Teaching';

    if (!name || !department || !designation || !isValidEmail(email)) {
      res.status(400).json({ error: 'Name, department, designation, and a valid email are required.' });
      return;
    }

    const db = loadDatabase();
    const record: StaffMember = {
      id: generateId('stf'),
      name,
      category,
      department,
      designation,
      qualification: qualification || 'Not specified',
      email,
      phone: cleanString(req.body?.phone, 40),
      officeRoom: cleanString(req.body?.officeRoom, 80),
      photoUrl: sanitizeImageUrl(req.body?.photoUrl),
      bio: cleanString(req.body?.bio, 400),
      updatedAt: new Date().toISOString(),
    };
    db.staff.unshift(record);
    logActivity(db, 'Created', 'Staff Directory', record.name, req.authUser!);
    saveDatabase(db);
    res.status(201).json(record);
  });

  app.put('/api/staff/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.staff.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    const name = cleanString(req.body?.name, 100);
    const department = cleanString(req.body?.department, 120);
    const designation = cleanString(req.body?.designation, 100);
    const email = cleanString(req.body?.email, 120);
    if (!name || !department || !designation || !isValidEmail(email)) {
      res.status(400).json({ error: 'Name, department, designation, and a valid email are required.' });
      return;
    }

    const current = db.staff[idx];
    const updated: StaffMember = {
      ...current,
      name,
      category: VALID_STAFF_CATEGORIES.includes(req.body?.category)
        ? (req.body.category as StaffCategory)
        : current.category,
      department,
      designation,
      qualification: cleanString(req.body?.qualification, 140) || current.qualification,
      email,
      phone: cleanString(req.body?.phone, 40),
      officeRoom: cleanString(req.body?.officeRoom, 80),
      photoUrl: sanitizeImageUrl(req.body?.photoUrl),
      bio: cleanString(req.body?.bio, 400),
      updatedAt: new Date().toISOString(),
    };
    db.staff[idx] = updated;
    logActivity(db, 'Updated', 'Staff Directory', updated.name, req.authUser!);
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/staff/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.staff.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Staff member not found.' });
      return;
    }
    const [removed] = db.staff.splice(idx, 1);
    logActivity(db, 'Deleted', 'Staff Directory', removed.name, req.authUser!);
    saveDatabase(db);
    res.json({ ok: true, id: removed.id });
  });

  // ── ALUMNI CRUD (ADMIN ONLY) ─────────────────────────────────
  app.post('/api/alumni', requireAdmin, (req: AuthenticatedRequest, res) => {
    const name = cleanString(req.body?.name, 100);
    const department = cleanString(req.body?.department, 120);
    const currentCompany = cleanString(req.body?.currentCompany, 100);
    const designation = cleanString(req.body?.designation, 100);
    const graduationYear = Math.round(clampNumber(req.body?.graduationYear, 1980, 2035, 2024));

    if (!name || !department || !currentCompany || !designation) {
      res.status(400).json({ error: 'Name, department, company, and designation are required.' });
      return;
    }

    const db = loadDatabase();
    const record: AlumniMember = {
      id: generateId('alu'),
      name,
      graduationYear,
      department,
      currentCompany,
      designation,
      location: cleanString(req.body?.location, 100) || 'India',
      email: cleanString(req.body?.email, 120),
      achievements: cleanString(req.body?.achievements, 350),
      photoUrl: sanitizeImageUrl(req.body?.photoUrl),
      updatedAt: new Date().toISOString(),
    };
    db.alumni.unshift(record);
    logActivity(db, 'Created', 'Alumni Directory', record.name, req.authUser!);
    saveDatabase(db);
    res.status(201).json(record);
  });

  app.put('/api/alumni/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.alumni.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Alumni profile not found.' });
      return;
    }
    const name = cleanString(req.body?.name, 100);
    const department = cleanString(req.body?.department, 120);
    const currentCompany = cleanString(req.body?.currentCompany, 100);
    const designation = cleanString(req.body?.designation, 100);
    if (!name || !department || !currentCompany || !designation) {
      res.status(400).json({ error: 'Name, department, company, and designation are required.' });
      return;
    }

    const current = db.alumni[idx];
    const updated: AlumniMember = {
      ...current,
      name,
      graduationYear: Math.round(
        clampNumber(req.body?.graduationYear, 1980, 2035, current.graduationYear)
      ),
      department,
      currentCompany,
      designation,
      location: cleanString(req.body?.location, 100) || current.location,
      email: cleanString(req.body?.email, 120),
      achievements: cleanString(req.body?.achievements, 350),
      photoUrl: sanitizeImageUrl(req.body?.photoUrl),
      updatedAt: new Date().toISOString(),
    };
    db.alumni[idx] = updated;
    logActivity(db, 'Updated', 'Alumni Directory', updated.name, req.authUser!);
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/alumni/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.alumni.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Alumni profile not found.' });
      return;
    }
    const [removed] = db.alumni.splice(idx, 1);
    logActivity(db, 'Deleted', 'Alumni Directory', removed.name, req.authUser!);
    saveDatabase(db);
    res.json({ ok: true, id: removed.id });
  });

  // ── DEPARTMENTS CRUD (ADMIN ONLY) ────────────────────────────
  app.post('/api/departments', requireAdmin, (req: AuthenticatedRequest, res) => {
    const name = cleanString(req.body?.name, 120);
    const code = cleanString(req.body?.code, 20).toUpperCase();
    const hodName = cleanString(req.body?.hodName, 100);
    if (!name || !code) {
      res.status(400).json({ error: 'Department name and code are required.' });
      return;
    }
    const db = loadDatabase();
    const record: Department = {
      id: generateId('dept'),
      name,
      code,
      hodName: hodName || 'TBA',
      description: cleanString(req.body?.description, 450),
      programs: cleanStringArray(req.body?.programs, 8, 60),
      intakeCount: Math.round(clampNumber(req.body?.intakeCount, 10, 600, 60)),
      blockName: cleanString(req.body?.blockName, 80) || 'Main Campus',
      updatedAt: new Date().toISOString(),
    };
    db.departments.push(record);
    logActivity(db, 'Created', 'Departments', `${record.name} (${record.code})`, req.authUser!);
    saveDatabase(db);
    res.status(201).json(record);
  });

  app.put('/api/departments/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.departments.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }
    const name = cleanString(req.body?.name, 120);
    const code = cleanString(req.body?.code, 20).toUpperCase();
    if (!name || !code) {
      res.status(400).json({ error: 'Department name and code are required.' });
      return;
    }
    const current = db.departments[idx];
    const updated: Department = {
      ...current,
      name,
      code,
      hodName: cleanString(req.body?.hodName, 100) || current.hodName,
      description: cleanString(req.body?.description, 450),
      programs: cleanStringArray(req.body?.programs, 8, 60),
      intakeCount: Math.round(clampNumber(req.body?.intakeCount, 10, 600, current.intakeCount)),
      blockName: cleanString(req.body?.blockName, 80) || current.blockName,
      updatedAt: new Date().toISOString(),
    };
    db.departments[idx] = updated;
    logActivity(db, 'Updated', 'Departments', `${updated.name} (${updated.code})`, req.authUser!);
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/departments/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.departments.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Department not found.' });
      return;
    }
    const [removed] = db.departments.splice(idx, 1);
    logActivity(db, 'Deleted', 'Departments', removed.name, req.authUser!);
    saveDatabase(db);
    res.json({ ok: true, id: removed.id });
  });

  // ── CAMPUS LOCATIONS CRUD (ADMIN ONLY) ───────────────────────
  app.post('/api/campus-locations', requireAdmin, (req: AuthenticatedRequest, res) => {
    const name = cleanString(req.body?.name, 120);
    const category = VALID_LOCATION_CATEGORIES.includes(req.body?.category)
      ? (req.body.category as CampusLocationCategory)
      : 'Department';
    if (!name) {
      res.status(400).json({ error: 'Location name is required.' });
      return;
    }
    const db = loadDatabase();
    const record: CampusLocation = {
      id: generateId('loc'),
      name,
      category,
      buildingCode: cleanString(req.body?.buildingCode, 20).toUpperCase() || 'BLD',
      description: cleanString(req.body?.description, 450),
      timings: cleanString(req.body?.timings, 100) || 'Mon – Sat · 8:30 AM – 5:30 PM',
      floors: cleanString(req.body?.floors, 60) || 'Ground Floor',
      contact: cleanString(req.body?.contact, 50),
      guidance: cleanString(req.body?.guidance, 300),
      mapX: Math.round(clampNumber(req.body?.mapX, 60, 940, 500)),
      mapY: Math.round(clampNumber(req.body?.mapY, 60, 540, 300)),
      updatedAt: new Date().toISOString(),
    };
    db.campusLocations.push(record);
    logActivity(db, 'Created', 'Campus Map', record.name, req.authUser!);
    saveDatabase(db);
    res.status(201).json(record);
  });

  app.put('/api/campus-locations/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.campusLocations.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Campus location not found.' });
      return;
    }
    const name = cleanString(req.body?.name, 120);
    if (!name) {
      res.status(400).json({ error: 'Location name is required.' });
      return;
    }
    const current = db.campusLocations[idx];
    const updated: CampusLocation = {
      ...current,
      name,
      category: VALID_LOCATION_CATEGORIES.includes(req.body?.category)
        ? (req.body.category as CampusLocationCategory)
        : current.category,
      buildingCode: cleanString(req.body?.buildingCode, 20).toUpperCase() || current.buildingCode,
      description: cleanString(req.body?.description, 450),
      timings: cleanString(req.body?.timings, 100) || current.timings,
      floors: cleanString(req.body?.floors, 60) || current.floors,
      contact: cleanString(req.body?.contact, 50),
      guidance: cleanString(req.body?.guidance, 300),
      mapX: Math.round(clampNumber(req.body?.mapX, 60, 940, current.mapX)),
      mapY: Math.round(clampNumber(req.body?.mapY, 60, 540, current.mapY)),
      updatedAt: new Date().toISOString(),
    };
    db.campusLocations[idx] = updated;
    logActivity(db, 'Updated', 'Campus Map', updated.name, req.authUser!);
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/campus-locations/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.campusLocations.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Campus location not found.' });
      return;
    }
    const [removed] = db.campusLocations.splice(idx, 1);
    logActivity(db, 'Deleted', 'Campus Map', removed.name, req.authUser!);
    saveDatabase(db);
    res.json({ ok: true, id: removed.id });
  });

  // ── COLLEGE INFORMATION (ADMIN ONLY UPDATE) ──────────────────
  app.put('/api/college-info', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const current = db.collegeInformation;
    const collegeName = cleanString(req.body?.collegeName, 140);
    if (!collegeName) {
      res.status(400).json({ error: 'College name is required.' });
      return;
    }

    const coursesOffered: CourseItem[] = Array.isArray(req.body?.coursesOffered)
      ? req.body.coursesOffered.slice(0, 30).map((c: Record<string, unknown>) => ({
          name: cleanString(c?.name, 120),
          level: c?.level === 'PG' || c?.level === 'Research' ? c.level : 'UG',
          duration: cleanString(c?.duration, 30) || '4 Years',
          department: cleanString(c?.department, 30),
          intake: Math.round(clampNumber(c?.intake, 1, 600, 60)),
        })).filter((c: CourseItem) => Boolean(c.name))
      : current.coursesOffered;

    const facilities: FacilityItem[] = Array.isArray(req.body?.facilities)
      ? req.body.facilities.slice(0, 24).map((f: Record<string, unknown>) => ({
          name: cleanString(f?.name, 100),
          description: cleanString(f?.description, 260),
          timing: cleanString(f?.timing, 60),
        })).filter((f: FacilityItem) => Boolean(f.name))
      : current.facilities;

    db.collegeInformation = {
      ...current,
      collegeName,
      shortName: cleanString(req.body?.shortName, 16) || current.shortName,
      tagline: cleanString(req.body?.tagline, 160),
      welcomeMessage: cleanString(req.body?.welcomeMessage, 220),
      introduction: cleanString(req.body?.introduction, 500),
      aboutText: cleanString(req.body?.aboutText, 1200),
      vision: cleanString(req.body?.vision, 500),
      mission: cleanString(req.body?.mission, 700),
      establishedYear: cleanString(req.body?.establishedYear, 12),
      affiliation: cleanString(req.body?.affiliation, 160),
      accreditation: cleanString(req.body?.accreditation, 160),
      admissionDetails: cleanString(req.body?.admissionDetails, 1200),
      academicInfo: cleanString(req.body?.academicInfo, 1200),
      coursesOffered,
      facilities,
      contactAddress: cleanString(req.body?.contactAddress, 260),
      contactEmail: cleanString(req.body?.contactEmail, 120),
      contactPhone: cleanString(req.body?.contactPhone, 40),
      officeHours: cleanString(req.body?.officeHours, 100),
      website: cleanString(req.body?.website, 160),
      updatedAt: new Date().toISOString(),
    };
    logActivity(db, 'Updated', 'College Information', db.collegeInformation.collegeName, req.authUser!);
    saveDatabase(db);
    res.json(db.collegeInformation);
  });

  // ── ANNOUNCEMENTS CRUD (ADMIN ONLY) ──────────────────────────
  app.post('/api/announcements', requireAdmin, (req: AuthenticatedRequest, res) => {
    const title = cleanString(req.body?.title, 160);
    const summary = cleanString(req.body?.summary, 600);
    if (!title || !summary) {
      res.status(400).json({ error: 'Title and summary are required.' });
      return;
    }
    const db = loadDatabase();
    const record: AnnouncementItem = {
      id: generateId('ann'),
      title,
      category: VALID_ANNOUNCEMENT_CATEGORIES.includes(req.body?.category)
        ? (req.body.category as AnnouncementCategory)
        : 'Announcement',
      summary,
      date: cleanString(req.body?.date, 20) || new Date().toISOString().slice(0, 10),
      venue: cleanString(req.body?.venue, 120) || 'Campus Wide',
      pinned: Boolean(req.body?.pinned),
      updatedAt: new Date().toISOString(),
    };
    db.announcements.unshift(record);
    logActivity(db, 'Created', 'Announcements', record.title, req.authUser!);
    saveDatabase(db);
    res.status(201).json(record);
  });

  app.put('/api/announcements/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    const title = cleanString(req.body?.title, 160);
    const summary = cleanString(req.body?.summary, 600);
    if (!title || !summary) {
      res.status(400).json({ error: 'Title and summary are required.' });
      return;
    }
    const current = db.announcements[idx];
    const updated: AnnouncementItem = {
      ...current,
      title,
      category: VALID_ANNOUNCEMENT_CATEGORIES.includes(req.body?.category)
        ? (req.body.category as AnnouncementCategory)
        : current.category,
      summary,
      date: cleanString(req.body?.date, 20) || current.date,
      venue: cleanString(req.body?.venue, 120) || current.venue,
      pinned: Boolean(req.body?.pinned),
      updatedAt: new Date().toISOString(),
    };
    db.announcements[idx] = updated;
    logActivity(db, 'Updated', 'Announcements', updated.title, req.authUser!);
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/announcements/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.announcements.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Announcement not found.' });
      return;
    }
    const [removed] = db.announcements.splice(idx, 1);
    logActivity(db, 'Deleted', 'Announcements', removed.title, req.authUser!);
    saveDatabase(db);
    res.json({ ok: true, id: removed.id });
  });

  // ── CHATBOT KNOWLEDGE CRUD (ADMIN ONLY) ──────────────────────
  app.post('/api/chatbot-knowledge', requireAdmin, (req: AuthenticatedRequest, res) => {
    const topic = cleanString(req.body?.topic, 100);
    const question = cleanString(req.body?.question, 240);
    const answer = cleanString(req.body?.answer, 900);
    if (!topic || !question || !answer) {
      res.status(400).json({ error: 'Topic, question, and answer are required.' });
      return;
    }
    const db = loadDatabase();
    const record: ChatbotKnowledgeItem = {
      id: generateId('kb'),
      topic,
      question,
      answer,
      language: VALID_KB_LANGUAGES.includes(req.body?.language)
        ? (req.body.language as KnowledgeLanguage)
        : 'Bilingual',
      keywords: cleanStringArray(req.body?.keywords, 12, 40),
      updatedAt: new Date().toISOString(),
    };
    db.chatbotKnowledge.unshift(record);
    logActivity(db, 'Created', 'Chatbot Knowledge', record.topic, req.authUser!);
    saveDatabase(db);
    res.status(201).json(record);
  });

  app.put('/api/chatbot-knowledge/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.chatbotKnowledge.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Knowledge entry not found.' });
      return;
    }
    const topic = cleanString(req.body?.topic, 100);
    const question = cleanString(req.body?.question, 240);
    const answer = cleanString(req.body?.answer, 900);
    if (!topic || !question || !answer) {
      res.status(400).json({ error: 'Topic, question, and answer are required.' });
      return;
    }
    const current = db.chatbotKnowledge[idx];
    const updated: ChatbotKnowledgeItem = {
      ...current,
      topic,
      question,
      answer,
      language: VALID_KB_LANGUAGES.includes(req.body?.language)
        ? (req.body.language as KnowledgeLanguage)
        : current.language,
      keywords: cleanStringArray(req.body?.keywords, 12, 40),
      updatedAt: new Date().toISOString(),
    };
    db.chatbotKnowledge[idx] = updated;
    logActivity(db, 'Updated', 'Chatbot Knowledge', updated.topic, req.authUser!);
    saveDatabase(db);
    res.json(updated);
  });

  app.delete('/api/chatbot-knowledge/:id', requireAdmin, (req: AuthenticatedRequest, res) => {
    const db = loadDatabase();
    const idx = db.chatbotKnowledge.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Knowledge entry not found.' });
      return;
    }
    const [removed] = db.chatbotKnowledge.splice(idx, 1);
    logActivity(db, 'Deleted', 'Chatbot Knowledge', removed.topic, req.authUser!);
    saveDatabase(db);
    res.json({ ok: true, id: removed.id });
  });

  // ── GEMINI AI CHATBOT (SERVER-SIDE INTERACTIONS API) ─────────
  app.post('/api/chat', async (req, res) => {
    const message = cleanString(req.body?.message, 1500);
    if (!message) {
      res.status(400).json({ error: 'Please type a question to send.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured yet. Please check Settings > Secrets.',
      });
      return;
    }

    const rawHistory: unknown[] = Array.isArray(req.body?.history)
      ? req.body.history.slice(-10)
      : [];
    const formattedHistory = rawHistory
      .filter(
        (h: unknown): h is { role: 'user' | 'assistant'; text: string } =>
          typeof h === 'object' &&
          h !== null &&
          ((h as { role?: string }).role === 'user' || (h as { role?: string }).role === 'assistant') &&
          typeof (h as { text?: string }).text === 'string' &&
          (h as { text: string }).text.trim().length > 0
      )
      .map((h: { role: 'user' | 'assistant'; text: string }) => ({
        type: h.role === 'user' ? ('user_input' as const) : ('model_output' as const),
        content: [{ type: 'text' as const, text: h.text.slice(0, 1200) }],
      }));

    const campusContext = buildCampusContextPrompt();

    const systemInstruction = `You are "Smart Campus AI", the official warm, helpful multilingual virtual assistant for Smart Campus Institute of Technology (SCIT).

STRICT LANGUAGE RULES:
1. You must understand Tamil script (தமிழ்), Tanglish (Tamil written using English letters, e.g., "CSE HOD yaaru?", "Library eppo open agum?", "Hostel details sollunga"), and English.
2. If the user writes in Tamil script → Reply clearly in natural, polite Tamil script.
3. If the user writes in Tanglish → Reply in friendly, simple Tanglish (or easy Tamil script if clearer).
4. If the user writes in English → Reply primarily in Tamil with helpful English proper nouns/emails/timings so it stays easy to read (unless the user explicitly says "English only").
5. Keep responses concise, structured with clean spacing/bullet points when listing details, and easy for students to scan.

STRICT FACTUAL GROUNDING RULES:
1. ONLY use facts explicitly present in the LIVE CAMPUS DATA below.
2. NEVER invent staff names, phone numbers, fees, dates, courses, room numbers, alumni companies, or policies.
3. If the requested information is NOT in the data below, politely say it is currently unavailable and advise contacting the Main Administrative Office (ADM-01) at +91 422 256 1200 or info@smartcampus.edu.
   - Tamil example: "மன்னிக்கவும், அந்தத் தகவல் தற்போது எங்கள் கல்லூரி தரவுத்தளத்தில் இல்லை. மேலும் விவரங்களுக்கு நிர்வாக அலுவலகத்தை (ADM-01, +91 422 256 1200) தொடர்பு கொள்ளவும்."
   - Tanglish example: "Mannikavum, indha thagaval ippo database-la illa. Further details-kku Main Admin Office (ADM-01, +91 422 256 1200) contact pannunga."

LIVE CAMPUS DATA:
${campusContext}`;

    try {
      const inputPayload =
        formattedHistory.length > 0
          ? [
              ...formattedHistory,
              { type: 'user_input' as const, content: [{ type: 'text' as const, text: message }] },
            ]
          : message;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputPayload,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'The AI assistant returned an empty response. Please try asking again.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.error('Gemini API error:', errMsg);
      if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('PERMISSION_DENIED') || errMsg.includes('403')) {
        res.status(502).json({
          error: 'Invalid or restricted Gemini API key. Please verify your key in Settings > Secrets.',
        });
        return;
      }
      if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
        res.status(429).json({
          error: 'AI assistant quota reached temporarily. Please wait a moment and try again.',
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to reach the AI assistant right now. Please try again shortly.',
      });
    }
  });

  // Return JSON 404 for unknown /api routes
  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  // ── VITE / STATIC SERVING ────────────────────────────────────
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Campus AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
