import type { AppData, AuthUser } from '../types/diary';
import { createDefaultAppData } from '../data/defaults';
import { generateSalt, hashPassword } from './crypto';
import { getSupabaseClient } from './supabase';

// Strictly isolated per-user local storage keys.
// Each user's email/account maps to its own unique user ID and storage slot.
const LOCAL_USERS_KEY = 'sanctuary2027_local_users';
const LOCAL_SESSION_KEY = 'sanctuary2027_local_session';
const dataKeyFor = (userId: string) => `sanctuary2027_vault_${userId}`;

interface LocalUserRecord {
  id: string;
  email: string;
  displayName: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

function readLocalUsers(): LocalUserRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalUserRecord[]) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

export async function localSignUp(options: {
  email: string;
  password: string;
  displayName: string;
  country: 'India' | 'Pakistan' | 'Other';
  template: 'blueprint' | 'blank';
}): Promise<AuthUser> {
  const email = options.email.trim().toLowerCase();
  const users = readLocalUsers();
  if (users.some((u) => u.email === email)) {
    throw new Error('An account with this email already exists in this browser.');
  }
  const salt = generateSalt();
  const passwordHash = await hashPassword(options.password, salt);
  const id = `local_${crypto.randomUUID()}`;
  const record: LocalUserRecord = {
    id,
    email,
    displayName: options.displayName.trim() || email.split('@')[0],
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  users.push(record);
  writeLocalUsers(users);

  const initialData = createDefaultAppData({
    displayName: record.displayName,
    country: options.country,
    template: options.template,
  });
  localStorage.setItem(dataKeyFor(id), JSON.stringify(initialData));

  const sessionUser: AuthUser = { id, email, displayName: record.displayName, mode: 'local' };
  localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionUser));
  return sessionUser;
}

export async function localSignIn(emailInput: string, password: string): Promise<AuthUser> {
  const email = emailInput.trim().toLowerCase();
  const users = readLocalUsers();
  const user = users.find((u) => u.email === email);
  if (!user) {
    throw new Error('No account found for that email. Create a private account first.');
  }
  const hash = await hashPassword(password, user.salt);
  if (hash !== user.passwordHash) {
    throw new Error('Incorrect password. Please try again.');
  }
  const sessionUser: AuthUser = {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    mode: 'local',
  };
  localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(sessionUser));
  return sessionUser;
}

export function getLocalSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(LOCAL_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalSession() {
  localStorage.removeItem(LOCAL_SESSION_KEY);
}

export function loadLocalUserData(userId: string): AppData | null {
  try {
    const raw = localStorage.getItem(dataKeyFor(userId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveLocalUserData(userId: string, data: AppData) {
  localStorage.setItem(dataKeyFor(userId), JSON.stringify(data));
}

// Supabase Cloud Storage — Row Level Security guarantees auth.uid() = user_id
export async function loadSupabaseUserData(userId: string): Promise<{
  data: AppData | null;
  error: string | null;
}> {
  const client = getSupabaseClient();
  if (!client) return { data: null, error: 'Supabase client not configured.' };
  const { data, error } = await client
    .from('user_vaults')
    .select('payload')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    console.warn('Supabase load error:', error.message);
    return { data: null, error: error.message };
  }
  return { data: (data?.payload as AppData) ?? null, error: null };
}

export async function saveSupabaseUserData(userId: string, payload: AppData): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  const { error } = await client.from('user_vaults').upsert(
    {
      user_id: userId,
      payload,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );
  if (error) {
    throw new Error(error.message);
  }
}
