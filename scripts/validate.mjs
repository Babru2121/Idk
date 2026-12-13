import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const categories = ['gaming', 'educational', 'medical', 'science'];

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

for (const cat of categories) {
  const file = path.join('data', `${cat}.json`);
  const raw = fs.readFileSync(file, 'utf8');
  const data = JSON.parse(raw);

  assert(typeof data.category === 'string', `${file}: missing category`);
  assert(typeof data.updatedAt === 'string', `${file}: missing updatedAt`);
  assert(Array.isArray(data.updates) && data.updates.length >= 1, `${file}: updates must be non-empty array`);
  for (const u of data.updates) {
    assert(typeof u.title === 'string' && u.title.length > 0, `${file}: update missing title`);
    assert(typeof u.summary === 'string' && u.summary.length > 0, `${file}: update missing summary`);
  }
  assert(Array.isArray(data.quiz) && data.quiz.length >= 1, `${file}: quiz must be non-empty array`);
  for (const q of data.quiz) {
    assert(typeof q.question === 'string' && q.question.length > 0, `${file}: quiz missing question`);
    assert(Array.isArray(q.options) && q.options.length >= 2, `${file}: quiz options invalid`);
    assert(Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex < q.options.length, `${file}: invalid answerIndex`);
  }
}

for (const jsFile of ['assets/app.js', 'scripts/hourly-update.mjs', 'scripts/validate.mjs']) {
  execFileSync('node', ['--check', jsFile], { stdio: 'inherit' });
}

console.log('Validation passed for all JSON data and JS files.');
