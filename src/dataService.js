import {
  DEFAULT_JOBS,
  createApplication,
  createJob,
  mapApplicationFromDb,
  mapJobFromDb,
  mapJobToDb
} from './jobs.js';
import { isSupabaseConfigured, supabase } from './supabase.js';

const STORAGE_KEYS = {
  jobs: 'minijoburi-jobs-v1',
  saved: 'minijoburi-saved-v1',
  applications: 'minijoburi-applications-v1',
  demoUser: 'minijoburi-demo-user-v1'
};

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function readLocalArray(key, fallback) {
  const value = readLocal(key, fallback);
  return Array.isArray(value) ? value : fallback;
}

function mapAuthUser(rawUser) {
  if (!rawUser) return null;
  const fullName =
    rawUser.user_metadata?.full_name ||
    rawUser.user_metadata?.name ||
    rawUser.email?.split('@')[0] ||
    'Utilizator';
  return {
    id: rawUser.id,
    email: rawUser.email || '',
    fullName
  };
}

function makeDemoUserId(email) {
  const normalized = email.trim().toLowerCase();
  let hash = 0;
  for (let i = 0; i < normalized.length; i += 1) {
    hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
  }
  return `demo-${hash.toString(16)}`;
}

export function isLiveBackend() {
  return isSupabaseConfigured;
}

export async function getCurrentUser() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.getUser();
    if (error) return null;
    return mapAuthUser(data?.user);
  }
  return readLocal(STORAGE_KEYS.demoUser, null);
}

export function onAuthChange(callback) {
  if (!isSupabaseConfigured) {
    return () => {};
  }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(mapAuthUser(session?.user || null));
  });
  return () => data.subscription.unsubscribe();
}

export async function signUp({ email, password, fullName }) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanName = (fullName || '').trim();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Introdu o adresă de email validă.');
  }
  if (!password || password.length < 6) {
    throw new Error('Parola trebuie să aibă cel puțin 6 caractere.');
  }
  if (cleanName.length < 2) {
    throw new Error('Introdu numele tău complet.');
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: cleanName }
      }
    });
    if (error) throw new Error(error.message);

    return {
      user: mapAuthUser(data.user),
      needsEmailConfirmation: Boolean(data.user && !data.session)
    };
  }

  const demoUser = {
    id: makeDemoUserId(cleanEmail),
    email: cleanEmail,
    fullName: cleanName
  };
  writeLocal(STORAGE_KEYS.demoUser, demoUser);
  return { user: demoUser, needsEmailConfirmation: false };
}

export async function signIn({ email, password }) {
  const cleanEmail = (email || '').trim().toLowerCase();

  if (!cleanEmail || !cleanEmail.includes('@')) {
    throw new Error('Introdu o adresă de email validă.');
  }
  if (!password || password.length < 6) {
    throw new Error('Parola trebuie să aibă cel puțin 6 caractere.');
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password
    });
    if (error) throw new Error(error.message);
    return { user: mapAuthUser(data.user) };
  }

  const existing = readLocal(STORAGE_KEYS.demoUser, null);
  const fullName =
    existing && existing.email === cleanEmail
      ? existing.fullName
      : cleanEmail.split('@')[0];

  const demoUser = {
    id: makeDemoUserId(cleanEmail),
    email: cleanEmail,
    fullName
  };
  writeLocal(STORAGE_KEYS.demoUser, demoUser);
  return { user: demoUser };
}

export async function signInWithGoogle() {
  if (isSupabaseConfigured) {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) {
      if (/provider is not enabled|unsupported provider/i.test(error.message)) {
        throw new Error(
          'Conectarea cu Google nu este activată încă în Supabase (Authentication → Providers → Google).'
        );
      }
      throw new Error(error.message);
    }
    return { redirected: true, url: data?.url || null };
  }

  const demoUser = {
    id: makeDemoUserId('demo-google@minijobs.local'),
    email: 'demo-google@minijobs.local',
    fullName: 'Utilizator Google'
  };
  writeLocal(STORAGE_KEYS.demoUser, demoUser);
  return { redirected: false, user: demoUser };
}

export async function signOut() {
  if (isSupabaseConfigured) {
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    return;
  }
  localStorage.removeItem(STORAGE_KEYS.demoUser);
}

export async function fetchDashboardData(user) {
  if (isSupabaseConfigured) {
    const { data: jobRows, error: jobsError } = await supabase
      .from('jobs')
      .select('*')
      .order('created_at', { ascending: false });
    if (jobsError) throw new Error(jobsError.message);

    const jobs = (jobRows || []).map((row) => mapJobFromDb(row, user?.id || null));
    const ownedJobIds = new Set(jobs.filter((job) => job.isOwner).map((job) => job.id));

    if (!user) {
      return {
        jobs,
        savedIds: readLocalArray(STORAGE_KEYS.saved, []),
        myApplications: [],
        receivedApplications: []
      };
    }

    const [savedRes, appsRes] = await Promise.all([
      supabase.from('saved_jobs').select('job_id').eq('user_id', user.id),
      supabase.from('applications').select('*').order('created_at', { ascending: false })
    ]);

    if (savedRes.error) throw new Error(savedRes.error.message);
    if (appsRes.error) throw new Error(appsRes.error.message);

    const savedIds = (savedRes.data || []).map((row) => row.job_id);
    const allApps = (appsRes.data || []).map(mapApplicationFromDb);

    return {
      jobs,
      savedIds,
      myApplications: allApps.filter((app) => app.applicantId === user.id),
      receivedApplications: allApps.filter((app) => ownedJobIds.has(app.jobId))
    };
  }

  const rawJobs = readLocalArray(STORAGE_KEYS.jobs, DEFAULT_JOBS);
  const jobs = rawJobs.map((job) => {
    const isOwner = Boolean(
      (user && job.userId && job.userId === user.id) ||
        (!job.userId && job.isUserCreated)
    );
    return {
      ...job,
      status: job.status || 'open',
      isOwner
    };
  });
  const ownedJobIds = new Set(jobs.filter((job) => job.isOwner).map((job) => job.id));
  const savedIds = readLocalArray(STORAGE_KEYS.saved, []);
  const allApps = readLocalArray(STORAGE_KEYS.applications, []).map((app) => ({
    ...app,
    id: app.id || `app-${app.jobId}`,
    status: app.status || 'pending'
  }));

  const myApplications = user
    ? allApps.filter((app) => app.applicantId === user.id || !app.applicantId)
    : allApps.filter((app) => !app.applicantId);

  const receivedApplications = allApps.filter((app) => ownedJobIds.has(app.jobId));

  return {
    jobs,
    savedIds,
    myApplications,
    receivedApplications
  };
}

export async function publishJob(input, user) {
  if (!user) {
    throw new Error('Autentifică-te pentru a publica un minijob.');
  }

  const validated = createJob({
    ...input,
    userId: user.id,
    isOwner: true,
    isUserCreated: true
  });

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('jobs')
      .insert(mapJobToDb(validated, user.id))
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapJobFromDb(data, user.id);
  }

  const rawJobs = readLocalArray(STORAGE_KEYS.jobs, DEFAULT_JOBS);
  writeLocal(STORAGE_KEYS.jobs, [validated, ...rawJobs]);
  return validated;
}

export async function deleteJob(jobId, user) {
  if (!user) {
    throw new Error('Autentifică-te pentru a șterge un anunț.');
  }

  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('jobs')
      .delete()
      .eq('id', jobId)
      .eq('user_id', user.id);
    if (error) throw new Error(error.message);
    return;
  }

  const rawJobs = readLocalArray(STORAGE_KEYS.jobs, DEFAULT_JOBS).filter((j) => j.id !== jobId);
  const savedIds = readLocalArray(STORAGE_KEYS.saved, []).filter((id) => id !== jobId);
  const apps = readLocalArray(STORAGE_KEYS.applications, []).filter((a) => a.jobId !== jobId);
  writeLocal(STORAGE_KEYS.jobs, rawJobs);
  writeLocal(STORAGE_KEYS.saved, savedIds);
  writeLocal(STORAGE_KEYS.applications, apps);
}

export async function toggleSavedJob(jobId, currentlySaved, user) {
  if (isSupabaseConfigured && user) {
    if (currentlySaved) {
      const { error } = await supabase
        .from('saved_jobs')
        .delete()
        .eq('user_id', user.id)
        .eq('job_id', jobId);
      if (error) throw new Error(error.message);
      return false;
    }

    const { error } = await supabase
      .from('saved_jobs')
      .insert({ user_id: user.id, job_id: jobId });
    if (error && error.code !== '23505') throw new Error(error.message);
    return true;
  }

  const savedIds = readLocalArray(STORAGE_KEYS.saved, []);
  const next = currentlySaved
    ? savedIds.filter((id) => id !== jobId)
    : [...new Set([...savedIds, jobId])];
  writeLocal(STORAGE_KEYS.saved, next);
  return !currentlySaved;
}

export async function submitApplication(jobId, input, user) {
  if (!user) {
    throw new Error('Autentifică-te pentru a aplica la acest minijob.');
  }

  const validated = createApplication(jobId, {
    ...input,
    applicantId: user.id
  });

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('applications')
      .insert({
        job_id: jobId,
        applicant_id: user.id,
        applicant_name: validated.applicantName,
        contact: validated.contact,
        message: validated.message
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        throw new Error('Ai aplicat deja la acest minijob.');
      }
      throw new Error(error.message);
    }
    return mapApplicationFromDb(data);
  }

  const apps = readLocalArray(STORAGE_KEYS.applications, []);
  const duplicate = apps.some((a) => a.jobId === jobId && a.applicantId === user.id);
  if (duplicate) {
    throw new Error('Ai aplicat deja la acest minijob.');
  }
  writeLocal(STORAGE_KEYS.applications, [validated, ...apps]);
  return validated;
}

export async function withdrawApplication(applicationId, user) {
  if (!user) {
    throw new Error('Autentifică-te pentru a retrage aplicația.');
  }

  if (isSupabaseConfigured) {
    const { error } = await supabase
      .from('applications')
      .delete()
      .eq('id', applicationId)
      .eq('applicant_id', user.id);
    if (error) throw new Error(error.message);
    return;
  }

  const apps = readLocalArray(STORAGE_KEYS.applications, []).filter((a) => a.id !== applicationId);
  writeLocal(STORAGE_KEYS.applications, apps);
}

export async function updateApplicationStatus(applicationId, status, user) {
  if (!user) {
    throw new Error('Autentifică-te pentru a gestiona aplicațiile.');
  }
  if (status !== 'accepted' && status !== 'rejected') {
    throw new Error('Status invalid.');
  }

  if (isSupabaseConfigured) {
    const { data, error } = await supabase
      .from('applications')
      .update({ status })
      .eq('id', applicationId)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return mapApplicationFromDb(data);
  }

  const apps = readLocalArray(STORAGE_KEYS.applications, []);
  const updated = apps.map((app) => (app.id === applicationId ? { ...app, status } : app));
  writeLocal(STORAGE_KEYS.applications, updated);
  return updated.find((app) => app.id === applicationId);
}
