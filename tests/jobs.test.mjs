import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPLICATION_STATUS_LABELS,
  DEFAULT_JOBS,
  createApplication,
  createJob,
  filterJobs,
  formatPay,
  getEstimatedTotalPay,
  getJobStats,
  mapApplicationFromDb,
  mapJobFromDb,
  mapJobToDb,
  normalizeDuration,
  sortJobs
} from '../src/jobs.js';

test('normalizeDuration handles hours, short days, and week-long jobs', () => {
  assert.deepEqual(normalizeDuration(4, 'hours'), {
    durationLabel: '4 ore',
    durationGroup: 'hours',
    durationHours: 4
  });
  assert.deepEqual(normalizeDuration(2, 'days'), {
    durationLabel: '2 zile',
    durationGroup: 'days',
    durationHours: 16
  });
  assert.deepEqual(normalizeDuration(5, 'days'), {
    durationLabel: '5 zile',
    durationGroup: 'week',
    durationHours: 40
  });
});

test('createJob builds a valid company mini-job and computes pay formatting', () => {
  const job = createJob(
    {
      id: 'custom-1',
      userId: 'user-1',
      title: '  Fotograf eveniment lansare  ',
      posterType: 'company',
      posterName: 'Apex Media SRL',
      category: 'Evenimente & HoReCa',
      city: 'București',
      durationValue: 4,
      durationUnit: 'hours',
      payAmount: 100,
      payUnit: 'hour',
      schedule: 'Vineri, 18:00 - 22:00',
      description: 'Căutăm fotograf pentru eveniment de seară, editare rapidă 30 de poze.',
      urgent: true
    },
    '2026-12-17T08:00:00Z'
  );

  assert.equal(job.title, 'Fotograf eveniment lansare');
  assert.equal(job.userId, 'user-1');
  assert.equal(job.posterType, 'company');
  assert.equal(job.durationGroup, 'hours');
  assert.equal(job.status, 'open');
  assert.equal(job.isOwner, true);
  assert.equal(getEstimatedTotalPay(job), 400);
  assert.equal(formatPay(job), '100 RON / oră (~400 RON)');
});

test('createJob and createApplication validate required fields', () => {
  assert.throws(() =>
    createJob({
      title: 'Ab',
      posterName: 'Test',
      city: 'Iași',
      payAmount: 50,
      durationValue: 2,
      durationUnit: 'hours',
      description: 'Descriere ok aici'
    })
  );
  assert.throws(() =>
    createJob({
      title: 'Ajutor mutat',
      posterName: 'Test',
      city: 'Iași',
      payAmount: 0,
      durationValue: 2,
      durationUnit: 'hours',
      description: 'Descriere ok aici'
    })
  );

  assert.throws(() =>
    createApplication('job-1', {
      applicantName: 'A',
      contact: '0722111222',
      message: 'Sunt disponibil'
    })
  );
  const app = createApplication('job-1', {
    applicantName: 'Radu Ionescu',
    applicantId: 'user-2',
    contact: '0722111222',
    message: 'Pot ajunge la ora 10:00.'
  });
  assert.equal(app.jobId, 'job-1');
  assert.equal(app.applicantId, 'user-2');
  assert.equal(app.status, 'pending');
  assert.equal(app.applicantName, 'Radu Ionescu');
});

test('Supabase mappers convert between snake_case and camelCase cleanly', () => {
  const job = createJob({
    title: 'Asistent eveniment facultate',
    posterType: 'company',
    posterName: 'ASMI',
    category: 'Evenimente & HoReCa',
    city: 'București',
    durationValue: 6,
    durationUnit: 'hours',
    payAmount: 300,
    payUnit: 'total',
    schedule: 'Sâmbătă',
    description: 'Logistică sală și înregistrare participanți.',
    urgent: true
  });

  const dbPayload = mapJobToDb(job, 'owner-uuid');
  assert.equal(dbPayload.user_id, 'owner-uuid');
  assert.equal(dbPayload.poster_type, 'company');
  assert.equal(dbPayload.duration_hours, 6);
  assert.equal(dbPayload.pay_amount, 300);

  const mappedOwner = mapJobFromDb(
    { ...dbPayload, id: 'db-job-1', created_at: '2026-12-20T10:00:00Z' },
    'owner-uuid'
  );
  assert.equal(mappedOwner.id, 'db-job-1');
  assert.equal(mappedOwner.isOwner, true);

  const mappedVisitor = mapJobFromDb(
    { ...dbPayload, id: 'db-job-1', created_at: '2026-12-20T10:00:00Z' },
    'other-uuid'
  );
  assert.equal(mappedVisitor.isOwner, false);

  const mappedApp = mapApplicationFromDb({
    id: 'app-uuid',
    job_id: 'db-job-1',
    applicant_id: 'other-uuid',
    applicant_name: 'Maria I.',
    contact: 'maria@student.ro',
    message: 'Pot veni la timp.',
    status: 'accepted',
    created_at: '2026-12-20T11:00:00Z'
  });
  assert.equal(mappedApp.jobId, 'db-job-1');
  assert.equal(mappedApp.status, 'accepted');
  assert.equal(APPLICATION_STATUS_LABELS[mappedApp.status], 'Acceptată');
});

test('filterJobs filters by posterType, duration, city, search, saved, applied and my-jobs tabs', () => {
  const companies = filterJobs(DEFAULT_JOBS, { posterType: 'company' });
  assert.ok(companies.length > 0);
  assert.ok(companies.every((j) => j.posterType === 'company'));

  const hourJobs = filterJobs(DEFAULT_JOBS, { duration: 'hours' });
  assert.ok(hourJobs.every((j) => j.durationGroup === 'hours'));

  const urgentJobs = filterJobs(DEFAULT_JOBS, { urgentOnly: true });
  assert.ok(urgentJobs.length > 0);
  assert.ok(urgentJobs.every((j) => j.urgent === true));

  const search = filterJobs(DEFAULT_JOBS, { query: 'gazon' });
  assert.equal(search.length, 1);
  assert.equal(search[0].id, 'job-6');

  const saved = filterJobs(DEFAULT_JOBS, { tab: 'saved' }, ['job-1', 'job-5'], []);
  assert.deepEqual(
    saved.map((j) => j.id),
    ['job-1', 'job-5']
  );

  const applied = filterJobs(DEFAULT_JOBS, { tab: 'applied' }, [], ['job-2']);
  assert.deepEqual(
    applied.map((j) => j.id),
    ['job-2']
  );

  const ownedList = [
    { ...DEFAULT_JOBS[0], userId: 'u-1', isOwner: true },
    { ...DEFAULT_JOBS[1], userId: 'u-2', isOwner: false }
  ];
  const mine = filterJobs(ownedList, { tab: 'my-jobs' }, [], [], 'u-1');
  assert.deepEqual(
    mine.map((j) => j.id),
    [DEFAULT_JOBS[0].id]
  );
});

test('sortJobs and getJobStats return accurate ordering and metrics', () => {
  const byPay = sortJobs(DEFAULT_JOBS, 'pay-desc');
  assert.ok(getEstimatedTotalPay(byPay[0]) >= getEstimatedTotalPay(byPay[byPay.length - 1]));

  const byShortest = sortJobs(DEFAULT_JOBS, 'shortest');
  assert.ok(byShortest[0].durationHours <= byShortest[byShortest.length - 1].durationHours);

  const stats = getJobStats(DEFAULT_JOBS, [{ jobId: 'job-1' }]);
  assert.equal(stats.total, DEFAULT_JOBS.length);
  assert.equal(stats.companies + stats.individuals, DEFAULT_JOBS.length);
  assert.equal(stats.appliedCount, 1);
  assert.ok(stats.avgPay > 0);
});
