export const CATEGORIES = [
  'Curățenie & Casă',
  'Livrări & Mutări',
  'Evenimente & HoReCa',
  'IT & Digital',
  'Meditații & Suport',
  'Grădinărit & Reparații'
];

export const DURATION_GROUPS = [
  { id: 'hours', label: 'Câteva ore' },
  { id: 'days', label: '1–3 zile' },
  { id: 'week', label: '4–7 zile' }
];

export const APPLICATION_STATUS_LABELS = {
  pending: 'În așteptare',
  accepted: 'Acceptată',
  rejected: 'Respinsă'
};

export const DEFAULT_JOBS = [
  {
    id: 'job-1',
    userId: null,
    title: 'Ajutor mutare mobilier apartament 2 camere',
    posterType: 'individual',
    posterName: 'Andrei M.',
    category: 'Livrări & Mutări',
    city: 'București',
    durationLabel: '4 ore',
    durationGroup: 'hours',
    durationHours: 4,
    payAmount: 240,
    payUnit: 'total',
    schedule: 'Sâmbătă, 10:00 – 14:00',
    description:
      'Am nevoie de o persoană serioasă pentru coborât și urcat câteva piese de mobilier (canapea, birou, cutii). Lift disponibil la ambele blocuri.',
    urgent: true,
    status: 'open',
    createdAt: '2026-12-17T07:10:00Z',
    isOwner: false,
    isUserCreated: false
  },
  {
    id: 'job-2',
    userId: null,
    title: 'Promoter / Hostess eveniment tech de weekend',
    posterType: 'company',
    posterName: 'EventPulse SRL',
    category: 'Evenimente & HoReCa',
    city: 'Cluj-Napoca',
    durationLabel: '2 zile',
    durationGroup: 'days',
    durationHours: 16,
    payAmount: 520,
    payUnit: 'total',
    schedule: 'Sâmbătă – Duminică, 09:00 – 17:00',
    description:
      'Întâmpinare participanți, scanare bilete și distribuire badge-uri la o conferință IT. Asigurăm masa de prânz și contract zilier/colaborare.',
    urgent: true,
    status: 'open',
    createdAt: '2026-12-17T06:40:00Z',
    isOwner: false,
    isUserCreated: false
  },
  {
    id: 'job-3',
    userId: null,
    title: 'Plimbat câine & hrănire cât sunt plecată',
    posterType: 'individual',
    posterName: 'Elena P.',
    category: 'Curățenie & Casă',
    city: 'Brașov',
    durationLabel: '3 zile',
    durationGroup: 'days',
    durationHours: 6,
    payAmount: 210,
    payUnit: 'total',
    schedule: 'Vineri – Duminică (2 plimbări/zi)',
    description:
      'Caut pe cineva iubitor de animale pentru un Beagle prietenos de 3 ani. Două plimbări scurte de 30–40 min dimineața și seara, zona Tractorul.',
    urgent: false,
    status: 'open',
    createdAt: '2026-12-16T19:30:00Z',
    isOwner: false,
    isUserCreated: false
  },
  {
    id: 'job-4',
    userId: null,
    title: 'Asistent inventar magazin (tură de seară)',
    posterType: 'company',
    posterName: 'Nordic Retail SRL',
    category: 'Livrări & Mutări',
    city: 'Timișoara',
    durationLabel: '5 ore',
    durationGroup: 'hours',
    durationHours: 5,
    payAmount: 45,
    payUnit: 'hour',
    schedule: 'Joi, 18:00 – 23:00',
    description:
      'Scanare coduri de bare și verificare stocuri pe raft împreună cu echipa magazinului. Nu necesită experiență, instructaj inclus în prima jumătate de oră.',
    urgent: false,
    status: 'open',
    createdAt: '2026-12-16T17:00:00Z',
    isOwner: false,
    isUserCreated: false
  },
  {
    id: 'job-5',
    userId: null,
    title: 'Configurare pagină de prezentare și formular contact',
    posterType: 'company',
    posterName: 'Studio Atelier SRL',
    category: 'IT & Digital',
    city: 'Remote',
    durationLabel: '1 zi',
    durationGroup: 'days',
    durationHours: 8,
    payAmount: 480,
    payUnit: 'total',
    schedule: 'Flexibil, livrare în 24h',
    description:
      'Avem designul în Figma pentru o pagină simplă de prezentare (HTML/CSS/JS) și vrem implementare responsive + formular funcțional.',
    urgent: false,
    status: 'open',
    createdAt: '2026-12-16T14:20:00Z',
    isOwner: false,
    isUserCreated: false
  },
  {
    id: 'job-6',
    userId: null,
    title: 'Curățat curte și tuns gazon',
    posterType: 'individual',
    posterName: 'Mihai D.',
    category: 'Grădinărit & Reparații',
    city: 'Iași',
    durationLabel: '3 ore',
    durationGroup: 'hours',
    durationHours: 3,
    payAmount: 180,
    payUnit: 'total',
    schedule: 'Duminică, 11:00 – 14:00',
    description:
      'Tuns gazon ~150 mp și strâns frunze uscate. Mașina de tuns iarba, grebla și sacii sunt la locație (zona Copou).',
    urgent: false,
    status: 'open',
    createdAt: '2026-12-16T11:15:00Z',
    isOwner: false,
    isUserCreated: false
  },
  {
    id: 'job-7',
    userId: null,
    title: 'Ospătar de rezervă pentru cină corporate',
    posterType: 'company',
    posterName: 'Grand Bistro Events',
    category: 'Evenimente & HoReCa',
    city: 'București',
    durationLabel: '6 ore',
    durationGroup: 'hours',
    durationHours: 6,
    payAmount: 55,
    payUnit: 'hour',
    schedule: 'Vineri, 17:30 – 23:30',
    description:
      'Servire băuturi și aperitive pentru un eveniment de 60 de persoane. Ținută all-black. Plata se face la finalul turei.',
    urgent: true,
    status: 'open',
    createdAt: '2026-12-16T09:00:00Z',
    isOwner: false,
    isUserCreated: false
  },
  {
    id: 'job-8',
    userId: null,
    title: 'Pregătire intensivă matematică (clasa a VIII-a)',
    posterType: 'individual',
    posterName: 'Cristina V.',
    category: 'Meditații & Suport',
    city: 'Remote',
    durationLabel: '5 zile',
    durationGroup: 'week',
    durationHours: 10,
    payAmount: 75,
    payUnit: 'hour',
    schedule: 'Luni – Vineri, 2 ore/zi (după-amiază)',
    description:
      'Recapitulare pentru simularea de Evaluare Națională: algebră și geometrie plană, ședințe online pe Google Meet.',
    urgent: false,
    status: 'open',
    createdAt: '2026-12-15T20:00:00Z',
    isOwner: false,
    isUserCreated: false
  }
];

/**
 * Compute estimated total pay in RON for sorting and statistics.
 */
export function getEstimatedTotalPay(job) {
  if (job.payUnit === 'hour') {
    return Math.round(job.payAmount * Math.max(1, job.durationHours || 1));
  }
  return Math.round(job.payAmount);
}

/**
 * Format pay label for display.
 */
export function formatPay(job) {
  if (job.payUnit === 'hour') {
    const estTotal = getEstimatedTotalPay(job);
    return `${job.payAmount} RON / oră (~${estTotal} RON)`;
  }
  return `${job.payAmount} RON / total`;
}

/**
 * Derive duration group and approximate hours from numeric value + unit.
 */
export function normalizeDuration(value, unit) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    throw new Error('Durata trebuie să fie un număr pozitiv.');
  }

  if (unit === 'hours') {
    const rounded = Math.round(num);
    return {
      durationLabel: rounded === 1 ? '1 oră' : `${rounded} ore`,
      durationGroup: 'hours',
      durationHours: rounded
    };
  }

  const days = Math.round(num);
  return {
    durationLabel: days === 1 ? '1 zi' : `${days} zile`,
    durationGroup: days <= 3 ? 'days' : 'week',
    durationHours: days * 8
  };
}

/**
 * Create and validate a new mini-job listing.
 */
export function createJob(input, now = new Date().toISOString()) {
  const title = (input.title || '').trim();
  const posterName = (input.posterName || '').trim();
  const city = (input.city || '').trim();
  const schedule = (input.schedule || '').trim();
  const description = (input.description || '').trim();
  const payAmount = Number(input.payAmount);

  if (title.length < 4) {
    throw new Error('Titlul trebuie să aibă cel puțin 4 caractere.');
  }
  if (!posterName) {
    throw new Error('Introdu numele persoanei sau al companiei.');
  }
  if (!city) {
    throw new Error('Specifică orașul sau „Remote”.');
  }
  if (!Number.isFinite(payAmount) || payAmount <= 0) {
    throw new Error('Bugetul trebuie să fie mai mare decât 0 RON.');
  }
  if (description.length < 10) {
    throw new Error('Descrierea trebuie să aibă cel puțin 10 caractere.');
  }

  const posterType = input.posterType === 'company' ? 'company' : 'individual';
  const payUnit = input.payUnit === 'hour' ? 'hour' : 'total';
  const category = CATEGORIES.includes(input.category) ? input.category : CATEGORIES[0];
  const { durationLabel, durationGroup, durationHours } = normalizeDuration(
    input.durationValue,
    input.durationUnit === 'days' ? 'days' : 'hours'
  );

  return {
    id: input.id || `job-${Date.now()}`,
    userId: input.userId || null,
    title,
    posterType,
    posterName,
    category,
    city,
    durationLabel,
    durationGroup,
    durationHours,
    payAmount: Math.round(payAmount),
    payUnit,
    schedule: schedule || 'Program flexibil',
    description,
    urgent: Boolean(input.urgent),
    status: input.status || 'open',
    createdAt: now,
    isOwner: Boolean(input.isOwner ?? true),
    isUserCreated: Boolean(input.isUserCreated ?? true)
  };
}

/**
 * Validate a candidate's quick application.
 */
export function createApplication(jobId, input, now = new Date().toISOString()) {
  const applicantName = (input.applicantName || '').trim();
  const contact = (input.contact || '').trim();
  const message = (input.message || '').trim();

  if (applicantName.length < 2) {
    throw new Error('Introdu numele tău complet.');
  }
  if (contact.length < 5) {
    throw new Error('Introdu un număr de telefon sau un email valid.');
  }
  if (message.length < 5) {
    throw new Error('Adaugă un scurt mesaj despre disponibilitatea ta.');
  }

  return {
    id: input.id || `app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    jobId,
    applicantId: input.applicantId || null,
    applicantName,
    contact,
    message,
    status: input.status || 'pending',
    appliedAt: now
  };
}

/**
 * Map a snake_case row from Supabase `public.jobs` to UI camelCase shape.
 */
export function mapJobFromDb(row, currentUserId = null) {
  const isOwner = Boolean(currentUserId && row.user_id && row.user_id === currentUserId);
  return {
    id: row.id,
    userId: row.user_id || null,
    title: row.title,
    posterType: row.poster_type,
    posterName: row.poster_name,
    category: row.category,
    city: row.city,
    durationLabel: row.duration_label,
    durationGroup: row.duration_group,
    durationHours: Number(row.duration_hours),
    payAmount: Number(row.pay_amount),
    payUnit: row.pay_unit,
    schedule: row.schedule || 'Program flexibil',
    description: row.description,
    urgent: Boolean(row.urgent),
    status: row.status || 'open',
    createdAt: row.created_at,
    isOwner,
    isUserCreated: isOwner
  };
}

/**
 * Map a validated UI job object to a Supabase `public.jobs` insert payload.
 */
export function mapJobToDb(job, userId) {
  return {
    user_id: userId,
    title: job.title,
    poster_type: job.posterType,
    poster_name: job.posterName,
    category: job.category,
    city: job.city,
    duration_label: job.durationLabel,
    duration_group: job.durationGroup,
    duration_hours: job.durationHours,
    pay_amount: job.payAmount,
    pay_unit: job.payUnit,
    schedule: job.schedule,
    description: job.description,
    urgent: Boolean(job.urgent),
    status: 'open'
  };
}

/**
 * Map a snake_case row from Supabase `public.applications` to UI camelCase shape.
 */
export function mapApplicationFromDb(row) {
  return {
    id: row.id,
    jobId: row.job_id,
    applicantId: row.applicant_id,
    applicantName: row.applicant_name,
    contact: row.contact,
    message: row.message,
    status: row.status || 'pending',
    appliedAt: row.created_at
  };
}

/**
 * Filter jobs by search text, poster type, duration group, category, city, and active tab.
 */
export function filterJobs(jobs, filters, savedIds = [], appliedIds = [], currentUserId = null) {
  const query = (filters.query || '').trim().toLowerCase();
  const savedSet = new Set(savedIds);
  const appliedSet = new Set(appliedIds);

  return jobs.filter((job) => {
    if (filters.tab === 'saved' && !savedSet.has(job.id)) return false;
    if (filters.tab === 'applied' && !appliedSet.has(job.id)) return false;
    if (filters.tab === 'my-jobs') {
      const ownsJob = Boolean(job.isOwner || (currentUserId && job.userId === currentUserId));
      if (!ownsJob) return false;
    }
    if (filters.urgentOnly && !job.urgent) {
      return false;
    }
    if (filters.posterType && filters.posterType !== 'all' && job.posterType !== filters.posterType) {
      return false;
    }
    if (filters.duration && filters.duration !== 'all' && job.durationGroup !== filters.duration) {
      return false;
    }
    if (filters.category && filters.category !== 'all' && job.category !== filters.category) {
      return false;
    }
    if (filters.city && filters.city !== 'all' && job.city.toLowerCase() !== filters.city.toLowerCase()) {
      return false;
    }
    if (query) {
      const haystack = `${job.title} ${job.description} ${job.city} ${job.posterName} ${job.category}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/**
 * Sort jobs by newest, highest estimated pay, or shortest duration.
 */
export function sortJobs(jobs, sortBy = 'newest') {
  const copy = [...jobs];
  if (sortBy === 'pay-desc') {
    return copy.sort((a, b) => getEstimatedTotalPay(b) - getEstimatedTotalPay(a));
  }
  if (sortBy === 'shortest') {
    return copy.sort((a, b) => a.durationHours - b.durationHours);
  }
  return copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Aggregate dashboard metrics.
 */
export function getJobStats(jobs, applications = []) {
  const total = jobs.length;
  const companies = jobs.filter((j) => j.posterType === 'company').length;
  const individuals = jobs.filter((j) => j.posterType === 'individual').length;
  const avgPay =
    total === 0
      ? 0
      : Math.round(jobs.reduce((sum, job) => sum + getEstimatedTotalPay(job), 0) / total);

  return {
    total,
    companies,
    individuals,
    appliedCount: applications.length,
    avgPay
  };
}
