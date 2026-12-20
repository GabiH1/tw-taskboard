import {
  deleteJob,
  fetchDashboardData,
  getCurrentUser,
  isLiveBackend,
  onAuthChange,
  publishJob,
  signIn,
  signInWithGoogle,
  signOut,
  signUp,
  submitApplication,
  toggleSavedJob,
  updateApplicationStatus,
  withdrawApplication
} from './dataService.js';
import {
  APPLICATION_STATUS_LABELS,
  CATEGORIES,
  filterJobs,
  formatPay,
  getJobStats,
  sortJobs
} from './jobs.js';

const THEME_KEY = 'minijobs-theme-v1';
const LEGACY_THEME_KEY = 'minijoburi-theme-v1';

let currentUser = null;
let jobs = [];
let savedIds = [];
let myApplications = [];
let receivedApplications = [];
let activeJobId = null;
let authMode = 'login';
let pendingAction = null;
let toastTimer = null;

const filters = {
  tab: 'all',
  query: '',
  posterType: 'all',
  duration: 'all',
  category: 'all',
  city: 'all',
  urgentOnly: false,
  sortBy: 'newest'
};

// Elements
const modeBanner = document.querySelector('#mode-banner');
const userPill = document.querySelector('#user-pill');
const userNameEl = document.querySelector('#user-name');
const logoutBtn = document.querySelector('#logout-btn');
const openAuthModalBtn = document.querySelector('#open-auth-modal');

const statTotal = document.querySelector('#stat-total');
const statBreakdown = document.querySelector('#stat-breakdown');
const statAvgPay = document.querySelector('#stat-avg-pay');
const statApplied = document.querySelector('#stat-applied');
const statSaved = document.querySelector('#stat-saved');
const tabSavedCount = document.querySelector('#tab-saved-count');
const tabAppliedCount = document.querySelector('#tab-applied-count');
const tabMyJobsCount = document.querySelector('#tab-myjobs-count');

const tabButtons = document.querySelectorAll('.tab-btn');
const quickChips = document.querySelectorAll('.quick-chip');
const searchInput = document.querySelector('#search-input');
const toggleFiltersBtn = document.querySelector('#toggle-filters-btn');
const activeFiltersBadge = document.querySelector('#active-filters-badge');
const filtersDrawer = document.querySelector('#filters-drawer');
const sortSelect = document.querySelector('#sort-select');
const filterPoster = document.querySelector('#filter-poster');
const filterDuration = document.querySelector('#filter-duration');
const filterCategory = document.querySelector('#filter-category');
const filterCity = document.querySelector('#filter-city');
const resetFiltersBtn = document.querySelector('#reset-filters');

const resultsCount = document.querySelector('#results-count');
const jobsGrid = document.querySelector('#jobs-grid');
const emptyState = document.querySelector('#empty-state');
const emptyTitle = document.querySelector('#empty-title');
const emptyDesc = document.querySelector('#empty-desc');
const themeToggle = document.querySelector('#theme-toggle');

const authModal = document.querySelector('#auth-modal');
const authTabs = document.querySelectorAll('.auth-tab');
const googleAuthBtn = document.querySelector('#google-auth-btn');
const authForm = document.querySelector('#auth-form');
const authNameGroup = document.querySelector('#auth-name-group');
const authNameInput = document.querySelector('#auth-name');
const authError = document.querySelector('#auth-error');
const authSuccess = document.querySelector('#auth-success');
const authSubmitBtn = document.querySelector('#auth-submit-btn');

const openPostModalBtn = document.querySelector('#open-post-modal');
const postModal = document.querySelector('#post-modal');
const postForm = document.querySelector('#post-form');
const postCategory = document.querySelector('#post-category');
const postPosterName = document.querySelector('#post-poster-name');
const postError = document.querySelector('#post-error');
const postSubmitBtn = document.querySelector('#post-submit-btn');

const detailModal = document.querySelector('#detail-modal');
const detailBadges = document.querySelector('#detail-badges');
const detailTitle = document.querySelector('#detail-title');
const detailBody = document.querySelector('#detail-body');
const applyAuthPrompt = document.querySelector('#apply-auth-prompt');
const detailLoginBtn = document.querySelector('#detail-login-btn');
const applySection = document.querySelector('#apply-section');
const applyForm = document.querySelector('#apply-form');
const applyNameInput = document.querySelector('#apply-name');
const applyContactInput = document.querySelector('#apply-contact');
const applyError = document.querySelector('#apply-error');
const applySubmitBtn = document.querySelector('#apply-submit-btn');
const appliedConfirmation = document.querySelector('#applied-confirmation');
const appliedStatusBadge = document.querySelector('#applied-status-badge');
const appliedSummary = document.querySelector('#applied-summary');
const withdrawAppBtn = document.querySelector('#withdraw-app-btn');
const ownerInbox = document.querySelector('#owner-inbox');
const ownerInboxTitle = document.querySelector('#owner-inbox-title');
const applicantsList = document.querySelector('#applicants-list');
const ownerDeleteJobBtn = document.querySelector('#owner-delete-job-btn');
const toastEl = document.querySelector('#toast');

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3200);
}

function applyTheme(theme) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = normalized;
  themeToggle.textContent = normalized === 'dark' ? '☀️' : '🌙';
  themeToggle.setAttribute(
    'aria-label',
    normalized === 'dark' ? 'Comută la tema luminoasă' : 'Comută la tema întunecată'
  );
  localStorage.setItem(THEME_KEY, normalized);
}

function syncBodyScrollLock() {
  const anyOpen = !authModal.hidden || !postModal.hidden || !detailModal.hidden;
  document.body.classList.toggle('modal-open', anyOpen);
}

function formatDateRo(iso) {
  try {
    return new Date(iso).toLocaleDateString('ro-RO', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '';
  }
}

function statusBadgeClass(status) {
  if (status === 'accepted') return 'badge-accepted';
  if (status === 'rejected') return 'badge-rejected';
  return 'badge-pending';
}

function createBadge(text, className) {
  const span = document.createElement('span');
  span.className = `badge ${className}`;
  span.textContent = text;
  return span;
}

function populateCategoryOptions() {
  for (const cat of CATEGORIES) {
    const filterOpt = document.createElement('option');
    filterOpt.value = cat;
    filterOpt.textContent = cat;
    filterCategory.append(filterOpt);

    const postOpt = document.createElement('option');
    postOpt.value = cat;
    postOpt.textContent = cat;
    postCategory.append(postOpt);
  }
}

function populateCityFilter() {
  const previous = filters.city !== 'all' ? filters.city : filterCity.value;
  const cities = [...new Set(jobs.map((j) => j.city))].sort((a, b) => a.localeCompare(b, 'ro'));

  filterCity.innerHTML = '<option value="all">Toate orașele</option>';
  for (const city of cities) {
    const opt = document.createElement('option');
    opt.value = city;
    opt.textContent = city;
    filterCity.append(opt);
  }
  if (cities.includes(previous)) {
    filterCity.value = previous;
  } else if (filters.city !== 'all') {
    filters.city = 'all';
    filterCity.value = 'all';
  }
}

function countActiveFilters() {
  let count = 0;
  if (filters.posterType !== 'all') count += 1;
  if (filters.duration !== 'all') count += 1;
  if (filters.category !== 'all') count += 1;
  if (filters.city !== 'all') count += 1;
  if (filters.urgentOnly) count += 1;
  if (filters.sortBy !== 'newest') count += 1;
  return count;
}

function syncFilterIndicators() {
  const activeCount = countActiveFilters();
  activeFiltersBadge.textContent = String(activeCount);
  activeFiltersBadge.hidden = activeCount === 0;

  for (const chip of quickChips) {
    const type = chip.dataset.quick;
    let isActive = false;
    if (type === 'urgent') isActive = filters.urgentOnly;
    if (type === 'hours') isActive = filters.duration === 'hours';
    if (type === 'remote') isActive = filters.city.toLowerCase() === 'remote';
    if (type === 'company') isActive = filters.posterType === 'company';
    if (type === 'individual') isActive = filters.posterType === 'individual';
    chip.classList.toggle('active', isActive);
    chip.setAttribute('aria-pressed', String(isActive));
  }
}

function renderAuthBar() {
  modeBanner.hidden = isLiveBackend();
  if (currentUser) {
    userPill.hidden = false;
    userNameEl.textContent = currentUser.fullName || currentUser.email;
    openAuthModalBtn.hidden = true;
  } else {
    userPill.hidden = true;
    openAuthModalBtn.hidden = false;
  }
}

function getMyApplicationForJob(jobId) {
  return myApplications.find((app) => app.jobId === jobId);
}

function getReceivedForJob(jobId) {
  return receivedApplications.filter((app) => app.jobId === jobId);
}

function renderStats() {
  const stats = getJobStats(jobs, myApplications);
  const myJobsCount = jobs.filter((job) => job.isOwner).length;

  statTotal.textContent = String(stats.total);
  statBreakdown.textContent = `${stats.individuals} pers. · ${stats.companies} firme`;
  statAvgPay.textContent = `${stats.avgPay} RON`;
  statApplied.textContent = String(stats.appliedCount);
  statSaved.textContent = `${savedIds.length} salvate`;
  tabSavedCount.textContent = String(savedIds.length);
  tabAppliedCount.textContent = String(stats.appliedCount);
  tabMyJobsCount.textContent = String(myJobsCount);
}

function renderJobs() {
  syncFilterIndicators();
  const appliedIds = myApplications.map((a) => a.jobId);
  const filtered = filterJobs(jobs, filters, savedIds, appliedIds, currentUser?.id || null);
  const visible = sortJobs(filtered, filters.sortBy);

  resultsCount.textContent =
    visible.length === 1 ? '1 job găsit' : `${visible.length} joburi găsite`;

  jobsGrid.innerHTML = '';
  emptyState.hidden = visible.length > 0;

  if (visible.length === 0) {
    if (filters.tab === 'my-jobs' && !currentUser) {
      emptyTitle.textContent = 'Autentifică-te pentru a vedea anunțurile tale';
      emptyDesc.textContent = 'Aici apar joburile publicate de tine și candidații care au aplicat.';
    } else if (filters.tab === 'applied' && !currentUser) {
      emptyTitle.textContent = 'Autentifică-te pentru a vedea aplicațiile tale';
      emptyDesc.textContent = 'Intră în cont pentru a urmări statusul aplicațiilor trimise.';
    } else {
      emptyTitle.textContent = 'Niciun job nu corespunde filtrelor';
      emptyDesc.textContent = 'Încearcă să ștergi un filtru sau publică chiar tu un anunț nou.';
    }
    return;
  }

  for (const job of visible) {
    const isSaved = savedIds.includes(job.id);
    const myApp = getMyApplicationForJob(job.id);
    const received = getReceivedForJob(job.id);

    const card = document.createElement('article');
    card.className = 'job-card';

    const top = document.createElement('div');
    top.className = 'card-top';

    const badges = document.createElement('div');
    badges.className = 'badges-row';
    badges.append(
      createBadge(
        job.posterType === 'company' ? 'Companie' : 'Persoană fizică',
        job.posterType === 'company' ? 'badge-company' : 'badge-individual'
      ),
      createBadge(job.category, 'badge-neutral')
    );
    if (job.urgent) badges.append(createBadge('Urgent', 'badge-urgent'));
    if (job.isOwner) {
      const label = received.length > 0 ? `Anunțul tău · ${received.length} apl.` : 'Anunțul tău';
      badges.append(createBadge(label, 'badge-owner'));
    } else if (myApp) {
      badges.append(
        createBadge(APPLICATION_STATUS_LABELS[myApp.status] || 'Ai aplicat', statusBadgeClass(myApp.status))
      );
    }

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = `save-btn${isSaved ? ' saved' : ''}`;
    saveBtn.textContent = isSaved ? '★ Salvat' : '☆ Salvează';
    saveBtn.addEventListener('click', () => handleToggleSave(job.id, isSaved));

    top.append(badges, saveBtn);

    const title = document.createElement('h3');
    title.className = 'job-title';
    title.textContent = job.title;

    const poster = document.createElement('p');
    poster.className = 'job-poster';
    poster.textContent = `Postat de ${job.posterName}`;

    const desc = document.createElement('p');
    desc.className = 'job-desc';
    desc.textContent = job.description;

    const meta = document.createElement('div');
    meta.className = 'job-meta';
    const durSpan = document.createElement('span');
    durSpan.textContent = `⏱ ${job.durationLabel}`;
    const citySpan = document.createElement('span');
    citySpan.textContent = `📍 ${job.city}`;
    const schedSpan = document.createElement('span');
    schedSpan.textContent = `🗓 ${job.schedule}`;
    meta.append(durSpan, citySpan, schedSpan);

    const footer = document.createElement('div');
    footer.className = 'card-footer';

    const pay = document.createElement('span');
    pay.className = 'pay-tag';
    pay.textContent = formatPay(job);

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    if (job.isOwner) {
      detailBtn.className = 'btn btn-ghost btn-sm';
      detailBtn.textContent = `Gestionează (${received.length})`;
    } else if (myApp) {
      detailBtn.className = 'btn btn-ghost btn-sm';
      detailBtn.textContent = 'Vezi aplicația';
    } else {
      detailBtn.className = 'btn btn-primary btn-sm';
      detailBtn.textContent = 'Detalii & Aplică';
    }
    detailBtn.addEventListener('click', () => openDetailModal(job.id));
    actions.append(detailBtn);

    footer.append(pay, actions);
    card.append(top, title, poster, desc, meta, footer);
    jobsGrid.append(card);
  }
}

function render() {
  renderAuthBar();
  renderStats();
  renderJobs();
}

async function refreshData() {
  try {
    const data = await fetchDashboardData(currentUser);
    jobs = data.jobs;
    savedIds = data.savedIds;
    myApplications = data.myApplications;
    receivedApplications = data.receivedApplications;
    populateCityFilter();
    render();
    if (activeJobId && !detailModal.hidden) {
      openDetailModal(activeJobId);
    }
  } catch (err) {
    resultsCount.textContent = 'Eroare la încărcarea datelor';
    showToast(err.message || 'Nu am putut încărca anunțurile.');
  }
}

function setAuthMode(mode) {
  authMode = mode;
  authError.hidden = true;
  authSuccess.hidden = true;

  for (const tab of authTabs) {
    tab.classList.toggle('active', tab.dataset.authMode === mode);
  }

  const isSignup = mode === 'signup';
  authNameGroup.hidden = !isSignup;
  authNameInput.required = isSignup;
  authSubmitBtn.textContent = isSignup ? 'Creează cont' : 'Intră în cont';
}

function openAuthModal(mode = 'login') {
  setAuthMode(mode);
  authForm.reset();
  authModal.hidden = false;
  syncBodyScrollLock();
}

function openPostModal() {
  if (!currentUser) {
    pendingAction = { type: 'post' };
    showToast('Autentifică-te pentru a publica un job.');
    openAuthModal('login');
    return;
  }
  postError.hidden = true;
  postForm.reset();
  if (!postPosterName.value && currentUser.fullName) {
    postPosterName.value = currentUser.fullName;
  }
  postModal.hidden = false;
  syncBodyScrollLock();
}

function renderOwnerInbox(job) {
  const received = getReceivedForJob(job.id);
  ownerInboxTitle.textContent = `Aplicații primite (${received.length})`;
  applicantsList.innerHTML = '';

  if (received.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'inbox-empty';
    empty.textContent = 'Încă nu a aplicat nimeni la acest anunț.';
    applicantsList.append(empty);
    return;
  }

  for (const app of received) {
    const card = document.createElement('div');
    card.className = 'applicant-card';

    const top = document.createElement('div');
    top.className = 'applicant-top';
    const name = document.createElement('strong');
    name.textContent = app.applicantName;
    const badge = createBadge(
      APPLICATION_STATUS_LABELS[app.status] || app.status,
      statusBadgeClass(app.status)
    );
    top.append(name, badge);

    const meta = document.createElement('div');
    meta.className = 'applicant-meta';
    meta.textContent = `${app.contact} · ${formatDateRo(app.appliedAt)}`;

    const msg = document.createElement('p');
    msg.className = 'applicant-msg';
    msg.textContent = app.message;

    const actions = document.createElement('div');
    actions.className = 'applicant-actions';

    const acceptBtn = document.createElement('button');
    acceptBtn.type = 'button';
    acceptBtn.className = 'btn btn-success btn-sm';
    acceptBtn.textContent = 'Acceptă';
    acceptBtn.disabled = app.status === 'accepted';
    acceptBtn.addEventListener('click', () => handleApplicationStatus(app.id, 'accepted'));

    const rejectBtn = document.createElement('button');
    rejectBtn.type = 'button';
    rejectBtn.className = 'btn btn-danger-outline btn-sm';
    rejectBtn.textContent = 'Respinge';
    rejectBtn.disabled = app.status === 'rejected';
    rejectBtn.addEventListener('click', () => handleApplicationStatus(app.id, 'rejected'));

    actions.append(acceptBtn, rejectBtn);
    card.append(top, meta, msg, actions);
    applicantsList.append(card);
  }
}

function openDetailModal(jobId) {
  const job = jobs.find((item) => item.id === jobId);
  if (!job) {
    closeModal('detail-modal');
    return;
  }
  activeJobId = jobId;

  detailBadges.innerHTML = '';
  detailBadges.append(
    createBadge(
      job.posterType === 'company' ? 'Companie' : 'Persoană fizică',
      job.posterType === 'company' ? 'badge-company' : 'badge-individual'
    ),
    createBadge(job.category, 'badge-neutral')
  );
  if (job.urgent) detailBadges.append(createBadge('Urgent', 'badge-urgent'));
  if (job.isOwner) detailBadges.append(createBadge('Anunțul tău', 'badge-owner'));

  detailTitle.textContent = job.title;

  detailBody.innerHTML = '';
  const facts = document.createElement('div');
  facts.className = 'detail-facts';

  const items = [
    ['Publicat de', job.posterName],
    ['Plată', formatPay(job)],
    ['Durată', job.durationLabel],
    ['Oraș / Locație', job.city],
    ['Program', job.schedule]
  ];
  for (const [label, value] of items) {
    const row = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = `${label}: `;
    row.append(strong, document.createTextNode(value));
    facts.append(row);
  }

  const desc = document.createElement('p');
  desc.style.margin = '0';
  desc.textContent = job.description;
  detailBody.append(facts, desc);

  applyAuthPrompt.hidden = true;
  applySection.hidden = true;
  appliedConfirmation.hidden = true;
  ownerInbox.hidden = true;
  applyError.hidden = true;

  if (job.isOwner) {
    ownerInbox.hidden = false;
    renderOwnerInbox(job);
  } else if (!currentUser) {
    applyAuthPrompt.hidden = false;
  } else {
    const existingApp = getMyApplicationForJob(job.id);
    if (existingApp) {
      appliedConfirmation.hidden = false;
      appliedStatusBadge.className = `badge ${statusBadgeClass(existingApp.status)}`;
      appliedStatusBadge.textContent =
        APPLICATION_STATUS_LABELS[existingApp.status] || existingApp.status;
      appliedSummary.textContent = `${existingApp.applicantName} (${existingApp.contact}) — „${existingApp.message}”`;
      withdrawAppBtn.dataset.appId = existingApp.id;
    } else {
      applySection.hidden = false;
      applyForm.reset();
      applyNameInput.value = currentUser.fullName || '';
      applyContactInput.value = currentUser.email || '';
    }
  }

  detailModal.hidden = false;
  syncBodyScrollLock();
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.hidden = true;
  if (modalId === 'detail-modal') activeJobId = null;
  syncBodyScrollLock();
}

async function handleToggleSave(jobId, currentlySaved) {
  try {
    await toggleSavedJob(jobId, currentlySaved, currentUser);
    savedIds = currentlySaved
      ? savedIds.filter((id) => id !== jobId)
      : [...new Set([...savedIds, jobId])];
    render();
    showToast(currentlySaved ? 'Anunț eliminat din salvate.' : 'Anunț salvat la favorite.');
  } catch (err) {
    showToast(err.message || 'Nu am putut actualiza favoritele.');
  }
}

async function handleApplicationStatus(applicationId, status) {
  try {
    await updateApplicationStatus(applicationId, status, currentUser);
    await refreshData();
    showToast(status === 'accepted' ? 'Candidat acceptat!' : 'Candidat respins.');
  } catch (err) {
    showToast(err.message || 'Nu am putut actualiza statusul aplicației.');
  }
}

async function resumePendingAction() {
  if (!pendingAction || !currentUser) return;
  const action = pendingAction;
  pendingAction = null;

  if (action.type === 'post') {
    openPostModal();
  } else if (action.type === 'apply' && action.jobId) {
    openDetailModal(action.jobId);
  }
}

// Event listeners
for (const btn of tabButtons) {
  btn.addEventListener('click', () => {
    filters.tab = btn.dataset.tab;
    for (const item of tabButtons) {
      const active = item === btn;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    }
    renderJobs();
  });
}

for (const chip of quickChips) {
  chip.addEventListener('click', () => {
    const type = chip.dataset.quick;
    if (type === 'urgent') {
      filters.urgentOnly = !filters.urgentOnly;
    } else if (type === 'hours') {
      filters.duration = filters.duration === 'hours' ? 'all' : 'hours';
      filterDuration.value = filters.duration;
    } else if (type === 'remote') {
      filters.city = filters.city.toLowerCase() === 'remote' ? 'all' : 'Remote';
      const hasRemoteOption = [...filterCity.options].some((o) => o.value === 'Remote');
      filterCity.value = filters.city === 'Remote' && hasRemoteOption ? 'Remote' : 'all';
    } else if (type === 'company') {
      filters.posterType = filters.posterType === 'company' ? 'all' : 'company';
      filterPoster.value = filters.posterType;
    } else if (type === 'individual') {
      filters.posterType = filters.posterType === 'individual' ? 'all' : 'individual';
      filterPoster.value = filters.posterType;
    }
    renderJobs();
  });
}

toggleFiltersBtn.addEventListener('click', () => {
  const isOpen = filtersDrawer.classList.toggle('open');
  toggleFiltersBtn.setAttribute('aria-expanded', String(isOpen));
});

searchInput.addEventListener('input', () => {
  filters.query = searchInput.value;
  renderJobs();
});

sortSelect.addEventListener('change', () => {
  filters.sortBy = sortSelect.value;
  renderJobs();
});

filterPoster.addEventListener('change', () => {
  filters.posterType = filterPoster.value;
  renderJobs();
});

filterDuration.addEventListener('change', () => {
  filters.duration = filterDuration.value;
  renderJobs();
});

filterCategory.addEventListener('change', () => {
  filters.category = filterCategory.value;
  renderJobs();
});

filterCity.addEventListener('change', () => {
  filters.city = filterCity.value;
  renderJobs();
});

resetFiltersBtn.addEventListener('click', () => {
  filters.query = '';
  filters.posterType = 'all';
  filters.duration = 'all';
  filters.category = 'all';
  filters.city = 'all';
  filters.urgentOnly = false;
  filters.sortBy = 'newest';

  searchInput.value = '';
  sortSelect.value = 'newest';
  filterPoster.value = 'all';
  filterDuration.value = 'all';
  filterCategory.value = 'all';
  filterCity.value = 'all';
  renderJobs();
});

themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

openAuthModalBtn.addEventListener('click', () => openAuthModal('login'));
openPostModalBtn.addEventListener('click', openPostModal);

logoutBtn.addEventListener('click', async () => {
  try {
    await signOut();
    currentUser = null;
    await refreshData();
    showToast('Te-ai delogat.');
  } catch (err) {
    showToast(err.message || 'Eroare la delogare.');
  }
});

for (const tab of authTabs) {
  tab.addEventListener('click', () => setAuthMode(tab.dataset.authMode));
}

googleAuthBtn.addEventListener('click', async () => {
  authError.hidden = true;
  authSuccess.hidden = true;
  const labelSpan = googleAuthBtn.querySelector('span');
  const originalLabel = labelSpan ? labelSpan.textContent : '';
  googleAuthBtn.disabled = true;
  if (labelSpan) labelSpan.textContent = 'Se redirecționează...';

  try {
    const result = await signInWithGoogle();
    if (!result.redirected && result.user) {
      currentUser = result.user;
      closeModal('auth-modal');
      await refreshData();
      showToast('Autentificat cu Google!');
      await resumePendingAction();
    }
  } catch (err) {
    authError.textContent = err.message || 'Conectarea cu Google a eșuat.';
    authError.hidden = false;
  } finally {
    googleAuthBtn.disabled = false;
    if (labelSpan) labelSpan.textContent = originalLabel || 'Continuă cu Google';
  }
});

detailLoginBtn.addEventListener('click', () => {
  pendingAction = activeJobId ? { type: 'apply', jobId: activeJobId } : null;
  closeModal('detail-modal');
  openAuthModal('login');
});

for (const closeBtn of document.querySelectorAll('[data-close-modal]')) {
  closeBtn.addEventListener('click', () => closeModal(closeBtn.dataset.closeModal));
}

for (const backdrop of [authModal, postModal, detailModal]) {
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeModal(backdrop.id);
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!authModal.hidden) closeModal('auth-modal');
    if (!postModal.hidden) closeModal('post-modal');
    if (!detailModal.hidden) closeModal('detail-modal');
  }
});

authForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  authError.hidden = true;
  authSuccess.hidden = true;
  authSubmitBtn.disabled = true;

  const data = new FormData(authForm);
  const email = data.get('email');
  const password = data.get('password');
  const fullName = data.get('fullName');

  try {
    if (authMode === 'signup') {
      const result = await signUp({ email, password, fullName });
      if (result.needsEmailConfirmation) {
        authSuccess.textContent =
          'Cont creat! Verifică emailul pentru confirmare, apoi revino și intră în cont.';
        authSuccess.hidden = false;
        return;
      }
      currentUser = result.user;
      closeModal('auth-modal');
      await refreshData();
      showToast('Cont creat și autentificat!');
      await resumePendingAction();
    } else {
      const result = await signIn({ email, password });
      currentUser = result.user;
      closeModal('auth-modal');
      await refreshData();
      showToast('Autentificat cu succes!');
      await resumePendingAction();
    }
  } catch (err) {
    authError.textContent = err.message || 'Autentificarea a eșuat.';
    authError.hidden = false;
  } finally {
    authSubmitBtn.disabled = false;
  }
});

postForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  postError.hidden = true;
  postSubmitBtn.disabled = true;

  const data = new FormData(postForm);
  try {
    await publishJob(
      {
        title: data.get('title'),
        posterType: data.get('posterType'),
        posterName: data.get('posterName'),
        category: data.get('category'),
        city: data.get('city'),
        durationValue: data.get('durationValue'),
        durationUnit: data.get('durationUnit'),
        payAmount: data.get('payAmount'),
        payUnit: data.get('payUnit'),
        schedule: data.get('schedule'),
        description: data.get('description'),
        urgent: data.get('urgent') === 'on'
      },
      currentUser
    );
    closeModal('post-modal');
    await refreshData();
    showToast('Job publicat cu succes!');
  } catch (err) {
    postError.textContent = err.message || 'Nu am putut publica anunțul.';
    postError.hidden = false;
  } finally {
    postSubmitBtn.disabled = false;
  }
});

applyForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!activeJobId) return;
  applyError.hidden = true;
  applySubmitBtn.disabled = true;

  const data = new FormData(applyForm);
  try {
    await submitApplication(
      activeJobId,
      {
        applicantName: data.get('applicantName'),
        contact: data.get('contact'),
        message: data.get('message')
      },
      currentUser
    );
    await refreshData();
    showToast('Aplicația a fost trimisă!');
  } catch (err) {
    applyError.textContent = err.message || 'Nu am putut trimite aplicația.';
    applyError.hidden = false;
  } finally {
    applySubmitBtn.disabled = false;
  }
});

withdrawAppBtn.addEventListener('click', async () => {
  const appId = withdrawAppBtn.dataset.appId;
  if (!appId) return;
  try {
    await withdrawApplication(appId, currentUser);
    await refreshData();
    showToast('Aplicația a fost retrasă.');
  } catch (err) {
    showToast(err.message || 'Nu am putut retrage aplicația.');
  }
});

ownerDeleteJobBtn.addEventListener('click', async () => {
  if (!activeJobId) return;
  try {
    await deleteJob(activeJobId, currentUser);
    closeModal('detail-modal');
    await refreshData();
    showToast('Anunțul a fost șters.');
  } catch (err) {
    showToast(err.message || 'Nu am putut șterge anunțul.');
  }
});

function handleAuthRedirectError() {
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
  const hashParams = new URLSearchParams(hashRaw);
  const errorDesc = searchParams.get('error_description') || hashParams.get('error_description');

  if (errorDesc) {
    showToast(`Autentificare: ${errorDesc.replace(/\+/g, ' ')}`);
    window.history.replaceState({}, '', window.location.pathname);
  }
}

async function init() {
  populateCategoryOptions();
  applyTheme(localStorage.getItem(THEME_KEY) || localStorage.getItem(LEGACY_THEME_KEY) || 'light');
  handleAuthRedirectError();
  currentUser = await getCurrentUser();
  await refreshData();

  onAuthChange(async (user) => {
    const prevId = currentUser?.id || null;
    const nextId = user?.id || null;
    if (prevId !== nextId) {
      currentUser = user;
      await refreshData();
    }
  });
}

init();
