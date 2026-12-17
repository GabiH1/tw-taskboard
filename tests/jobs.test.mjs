import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_JOBS,
  createApplication,
  createJob,
  filterJobs,
  formatPay,
  getEstimatedTotalPay,
  getJobStats,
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
  assert.equal(job.posterType, 'company');
  assert.equal(job.durationGroup, 'hours');
  assert.equal(getEstimatedTotalPay(job), 400);
  assert.equal(formatPay(job), '100 RON / oră (~400 RON)');
  assert.equal(job.isUserCreated, true);
});

test('createJob and createApplication validate required fields', () => {
  assert.throws(() => createJob({ title: 'Ab', posterName: 'Test', city: 'Iași', payAmount: 50, durationValue: 2, durationUnit: 'hours', description: 'Descriere ok aici' }));
  assert.throws(() => createJob({ title: 'Ajutor mutat', posterName: 'Test', city: 'Iași', payAmount: 0, durationValue: 2, durationUnit: 'hours', description: 'Descriere ok aici' }));

  assert.throws(() => createApplication('job-1', { applicantName: 'A', contact: '0722111222', message: 'Sunt disponibil' }));
  const app = createApplication('job-1', {
    applicantName: 'Radu Ionescu',
    contact: '0722111222',
    message: 'Pot ajunge la ora 10:00.'
  });
  assert.equal(app.jobId, 'job-1');
  assert.equal(app.applicantName, 'Radu Ionescu');
});

test('filterJobs filters by posterType, duration, city, search, saved and applied tabs', () => {
  const companies = filterJobs(DEFAULT_JOBS, { posterType: 'company' });
  assert.ok(companies.length > 0);
  assert.ok(companies.every((j) => j.posterType === 'company'));

  const hourJobs = filterJobs(DEFAULT_JOBS, { duration: 'hours' });
  assert.ok(hourJobs.every((j) => j.durationGroup === 'hours'));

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
