import {
  CATEGORIES,
  DEFAULT_JOBS,
  createApplication,
  createJob,
  filterJobs,
  formatPay,
  getJobStats,
  sortJobs
} from './jobs.js';

const STORAGE_KEYS = {
  jobs: 'minijoburi-jobs-v1',
  saved: 'minijoburi-saved-v1',
  applications: 'minijoburi-applications-v1',
  theme: 'minijoburi-theme-v1'
};

let jobs = loadJSON(STORAGE_KEYS.jobs, DEFAULT_JOBS);
let savedIds = loadJSON(STORAGE_KEYS.saved, []);
let applications = loadJSON(STORAGE_KEYS.applications, []);
let activeJobId = null;
let toastTimer = null;

const filters = {
  tab: 'all',
  query: '',
  posterType: 'all',
  duration: 'all',
  category: 'all',
  city: 'all',
  sortBy: 'newest'
};

// Elements
const statTotal = document.querySelector('#stat-total');
const statBreakdown = document.querySelector('#stat-breakdown');
const statAvgPay = document.querySelector('#stat-avg-pay');
const statApplied = document.querySelector('#stat-applied');
const statSaved = document.querySelector('#stat-saved');
const tabSavedCount = document.querySelector('#tab-saved-count');
const tabAppliedCount = document.querySelector('#tab-applied-count');

const tabButtons = document.querySelectorAll('.tab-btn');
const searchInput = document.querySelector('#search-input');
const sortSelect = document.querySelector('#sort-select');
const filterPoster = document.querySelector('#filter-poster');
const filterDuration = document.querySelector('#filter-duration');
const filterCategory = document.querySelector('#filter-category');
const filterCity = document.querySelector('#filter-city');
const resetFiltersBtn = document.querySelector('#reset-filters');

const resultsCount = document.querySelector('#results-count');
const jobsGrid = document.querySelector('#jobs-grid');
const emptyState = document.querySelector('#empty-state');
const themeToggle = document.querySelector('#theme-toggle');

const openPostModalBtn = document.querySelector('#open-post-modal');
const postModal = document.querySelector('#post-modal');
const postForm = document.querySelector('#post-form');
const postCategory = document.querySelector('#post-category');
const postError = document.querySelector('#post-error');

const detailModal = document.querySelector('#detail-modal');
const detailBadges = document.querySelector('#detail-badges');
const detailTitle = document.querySelector('#detail-title');
const detailBody = document.querySelector('#detail-body');
const applySection = document.querySelector('#apply-section');
const applyForm = document.querySelector('#apply-form');
const applyError = document.querySelector('#apply-error');
const appliedConfirmation = document.querySelector('#applied-confirmation');
const toastEl = document.querySelector('#toast');

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function persistState() {
  localStorage.setItem(STORAGE_KEYS.jobs, JSON.stringify(jobs));
  localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds));
  localStorage.setItem(STORAGE_KEYS.applications, JSON.stringify(applications));
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3000);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  themeToggle.textContent = theme === 'dark' ? 'Temă: Întunecat' : 'Temă: Luminos';
  localStorage.setItem(STORAGE_KEYS.theme, theme);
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
  const previous = filterCity.value;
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
  }
}

function createBadge(text, className) {
  const span = document.createElement('span');
  span.className = `badge ${className}`;
  span.textContent = text;
  return span;
}

function getApplicationForJob(jobId) {
  return applications.find((app) => app.jobId === jobId);
}

function toggleSave(jobId) {
  if (savedIds.includes(jobId)) {
    savedIds = savedIds.filter((id) => id !== jobId);
    showToast('Anunț eliminat din salvate.');
  } else {
    savedIds = [...savedIds, jobId];
    showToast('Anunț salvat la favorite.');
  }
  persistState();
  render();
}

function deleteUserJob(jobId) {
  jobs = jobs.filter((job) => job.id !== jobId);
  savedIds = savedIds.filter((id) => id !== jobId);
  applications = applications.filter((app) => app.jobId !== jobId);
  persistState();
  populateCityFilter();
  render();
  showToast('Anunțul tău a fost șters.');
}

function openDetailModal(jobId) {
  const job = jobs.find((item) => item.id === jobId);
  if (!job) return;
  activeJobId = jobId;

  detailBadges.innerHTML = '';
  detailBadges.append(
    createBadge(
      job.posterType === 'company' ? 'Companie' : 'Persoană fizică',
      job.posterType === 'company' ? 'badge-company' : 'badge-individual'
    ),
    createBadge(job.category, 'badge-neutral')
  );
  if (job.urgent) {
    detailBadges.append(createBadge('Urgent', 'badge-urgent'));
  }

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

  const existingApp = getApplicationForJob(job.id);
  applyError.hidden = true;
  if (existingApp) {
    applySection.hidden = true;
    appliedConfirmation.hidden = false;
    appliedConfirmation.textContent = `Ai aplicat deja ca ${existingApp.applicantName} (${existingApp.contact}). Mesaj trimis: „${existingApp.message}”`;
  } else {
    applySection.hidden = false;
    appliedConfirmation.hidden = true;
    applyForm.reset();
  }

  detailModal.hidden = false;
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) modal.hidden = true;
  if (modalId === 'detail-modal') activeJobId = null;
}

function renderStats() {
  const stats = getJobStats(jobs, applications);
  statTotal.textContent = String(stats.total);
  statBreakdown.textContent = `${stats.individuals} pers. fizice · ${stats.companies} companii`;
  statAvgPay.textContent = `${stats.avgPay} RON`;
  statApplied.textContent = String(stats.appliedCount);
  statSaved.textContent = `${savedIds.length} salvate`;
  tabSavedCount.textContent = String(savedIds.length);
  tabAppliedCount.textContent = String(stats.appliedCount);
}

function renderJobs() {
  const appliedIds = applications.map((a) => a.jobId);
  const filtered = filterJobs(jobs, filters, savedIds, appliedIds);
  const visible = sortJobs(filtered, filters.sortBy);

  resultsCount.textContent =
    visible.length === 1 ? '1 minijob găsit' : `${visible.length} minijoburi găsite`;

  jobsGrid.innerHTML = '';
  emptyState.hidden = visible.length > 0;

  for (const job of visible) {
    const isSaved = savedIds.includes(job.id);
    const hasApplied = Boolean(getApplicationForJob(job.id));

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
    if (hasApplied) badges.append(createBadge('Ai aplicat ✓', 'badge-applied'));

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = `save-btn${isSaved ? ' saved' : ''}`;
    saveBtn.textContent = isSaved ? '★ Salvat' : '☆ Salvează';
    saveBtn.addEventListener('click', () => toggleSave(job.id));

    top.append(badges, saveBtn);

    const title = document.createElement('h3');
    title.className = 'job-title';
    title.textContent = job.title;

    const poster = document.createElement('p');
    poster.className = 'job-poster';
    poster.textContent = `Postat de ${job.posterName} · ${job.schedule}`;

    const desc = document.createElement('p');
    desc.className = 'job-desc';
    desc.textContent = job.description;

    const meta = document.createElement('div');
    meta.className = 'job-meta';
    meta.innerHTML = '';
    const durSpan = document.createElement('span');
    durSpan.textContent = `⏱ ${job.durationLabel}`;
    const citySpan = document.createElement('span');
    citySpan.textContent = `📍 ${job.city}`;
    meta.append(durSpan, citySpan);

    const footer = document.createElement('div');
    footer.className = 'card-footer';

    const pay = document.createElement('span');
    pay.className = 'pay-tag';
    pay.textContent = formatPay(job);

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    if (job.isUserCreated) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger-ghost btn-sm';
      delBtn.textContent = 'Șterge';
      delBtn.addEventListener('click', () => deleteUserJob(job.id));
      actions.append(delBtn);
    }

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = hasApplied ? 'btn btn-ghost btn-sm' : 'btn btn-primary btn-sm';
    detailBtn.textContent = hasApplied ? 'Vezi aplicația' : 'Detalii & Aplică';
    detailBtn.addEventListener('click', () => openDetailModal(job.id));
    actions.append(detailBtn);

    footer.append(pay, actions);
    card.append(top, title, poster, desc, meta, footer);
    jobsGrid.append(card);
  }
}

function render() {
  renderStats();
  renderJobs();
}

// Event bindings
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

openPostModalBtn.addEventListener('click', () => {
  postError.hidden = true;
  postForm.reset();
  postModal.hidden = false;
});

for (const closeBtn of document.querySelectorAll('[data-close-modal]')) {
  closeBtn.addEventListener('click', () => closeModal(closeBtn.dataset.closeModal));
}

for (const backdrop of [postModal, detailModal]) {
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeModal(backdrop.id);
  });
}

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    if (!postModal.hidden) closeModal('post-modal');
    if (!detailModal.hidden) closeModal('detail-modal');
  }
});

postForm.addEventListener('submit', (event) => {
  event.preventDefault();
  postError.hidden = true;
  const data = new FormData(postForm);

  try {
    const newJob = createJob({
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
    });

    jobs = [newJob, ...jobs];
    persistState();
    populateCityFilter();
    closeModal('post-modal');
    render();
    showToast('Minijob publicat cu succes!');
  } catch (err) {
    postError.textContent = err.message;
    postError.hidden = false;
  }
});

applyForm.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!activeJobId) return;
  applyError.hidden = true;
  const data = new FormData(applyForm);

  try {
    const app = createApplication(activeJobId, {
      applicantName: data.get('applicantName'),
      contact: data.get('contact'),
      message: data.get('message')
    });
    applications = [app, ...applications];
    persistState();
    openDetailModal(activeJobId);
    render();
    showToast('Aplicația a fost trimisă!');
  } catch (err) {
    applyError.textContent = err.message;
    applyError.hidden = false;
  }
});

populateCategoryOptions();
populateCityFilter();
applyTheme(localStorage.getItem(STORAGE_KEYS.theme) || 'light');
render();
