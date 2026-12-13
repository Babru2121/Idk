import fs from 'node:fs';
import path from 'node:path';

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Missing GEMINI_API_KEY environment variable.');
  process.exit(1);
}

const CATEGORIES = ['gaming', 'educational', 'medical', 'science'];
const hourIndex = new Date().getUTCHours() % CATEGORIES.length;
const targetCategory = process.env.FORCE_CATEGORY || CATEGORIES[hourIndex];

const MODEL = 'gemini-2.5-flash';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

function validateCategoryPayload(obj, expectedCat) {
  if (!obj || typeof obj !== 'object') throw new Error('Payload must be a JSON object');
  if (!Array.isArray(obj.updates) || obj.updates.length < 2) throw new Error('updates must have at least 2 items');
  for (const u of obj.updates) {
    if (!u.title || !u.summary) throw new Error('Each update needs title and summary');
  }
  if (!Array.isArray(obj.quiz) || obj.quiz.length < 2) throw new Error('quiz must have at least 2 items');
  for (const q of obj.quiz) {
    if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) {
      throw new Error('Each quiz item must have question and 4 options');
    }
    if (!Number.isInteger(q.answerIndex) || q.answerIndex < 0 || q.answerIndex > 3) {
      throw new Error('answerIndex must be 0..3');
    }
  }
  obj.category = expectedCat;
  obj.updatedAt = new Date().toISOString();
  return obj;
}

async function callGemini(prompt) {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.8
      }
    })
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  const json = await res.json();
  const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty response from Gemini');
  return JSON.parse(rawText);
}

async function run() {
  const basePrompt = `Generate fresh hourly content for the "${targetCategory}" page of an interactive learning & gaming website.
Return ONLY valid JSON matching this exact structure:
{
  "updates": [
    {
      "title": "short title",
      "tag": "1-2 word tag",
      "difficulty": "Intro | Medium | Hard",
      "summary": "2 concise sentences of accurate, interesting info",
      "interactiveTip": "1 short action the user can try on the page"
    }
  ],
  "quiz": [
    {
      "question": "clear question",
      "options": ["A", "B", "C", "D"],
      "answerIndex": 0,
      "explanation": "1 concise sentence explaining the answer"
    }
  ]
}
Include 3 items in "updates" and 3 items in "quiz". Keep medical content strictly educational.`;

  let lastErr = null;
  let validData = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const prompt = lastErr
        ? `${basePrompt}

Your previous output failed validation with this error: ${lastErr.message}. Fix it and return valid JSON.`
        : basePrompt;
      const raw = await callGemini(prompt);
      validData = validateCategoryPayload(raw, targetCategory);
      break;
    } catch (err) {
      lastErr = err;
      console.warn(`Attempt ${attempt} failed:`, err.message);
    }
  }

  const statusPath = path.join('data', 'status.json');
  const status = fs.existsSync(statusPath)
    ? JSON.parse(fs.readFileSync(statusPath, 'utf8'))
    : { totalUpdates: 0 };

  if (!validData) {
    status.health = `Error on ${targetCategory}: ${lastErr?.message || 'Unknown error'} (kept previous working data)`;
    status.lastUpdated = new Date().toISOString();
    fs.writeFileSync(statusPath, JSON.stringify(status, null, 2) + '\n');
    console.error('All attempts failed. Previous working data preserved.');
    process.exit(1);
  }

  const outPath = path.join('data', `${targetCategory}.json`);
  fs.writeFileSync(outPath, JSON.stringify(validData, null, 2) + '\n');

  status.lastUpdated = validData.updatedAt;
  status.lastCategory = targetCategory;
  status.health = 'OK';
  status.totalUpdates = (status.totalUpdates || 0) + 1;
  fs.writeFileSync(statusPath, JSON.stringify(status, null, 2) + '\n');

  console.log(`Successfully updated ${outPath}`);
}

run();
