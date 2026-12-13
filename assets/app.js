async function loadCategoryData(category) {
  try {
    const res = await fetch(`data/${category}.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`Could not load data/${category}.json:`, err);
    return null;
  }
}

async function loadStatus() {
  try {
    const res = await fetch(`data/status.json?t=${Date.now()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function renderHourlyUpdates(containerId, items) {
  const el = document.getElementById(containerId);
  if (!el) return;
  if (!items || !items.length) {
    el.innerHTML = '<p class="muted">No hourly updates yet.</p>';
    return;
  }
  el.innerHTML = items.map(item => `
    <div class="card">
      <div class="badge-row">
        <span class="badge">${escapeHtml(item.tag || 'Hourly Update')}</span>
        ${item.difficulty ? `<span class="badge">${escapeHtml(item.difficulty)}</span>` : ''}
      </div>
      <h3>${escapeHtml(item.title)}</h3>
      <p class="muted">${escapeHtml(item.summary)}</p>
      ${item.interactiveTip ? `<div class="stat-bar"><strong>Try this:</strong>&nbsp;${escapeHtml(item.interactiveTip)}</div>` : ''}
    </div>
  `).join('');
}

function renderQuizWidget(containerId, questions) {
  const el = document.getElementById(containerId);
  if (!el || !questions || !questions.length) return;
  let index = 0;
  let score = 0;

  function draw() {
    if (index >= questions.length) {
      el.innerHTML = `
        <h3>Quiz Complete</h3>
        <p class="muted">Score: <strong>${score} / ${questions.length}</strong></p>
        <button class="btn" id="${containerId}-restart">Play Again</button>
      `;
      document.getElementById(`${containerId}-restart`).onclick = () => {
        index = 0; score = 0; draw();
      };
      return;
    }
    const q = questions[index];
    el.innerHTML = `
      <div class="stat-bar">
        <span>Question ${index + 1} / ${questions.length}</span>
        <span>Score: ${score}</span>
      </div>
      <h3>${escapeHtml(q.question)}</h3>
      <div id="${containerId}-opts" style="display:flex;flex-direction:column;gap:0.5rem;"></div>
      <p id="${containerId}-exp" class="muted"></p>
    `;
    const optsEl = document.getElementById(`${containerId}-opts`);
    const expEl = document.getElementById(`${containerId}-exp`);
    q.options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.className = 'quiz-option';
      btn.textContent = opt;
      btn.onclick = () => {
        const all = optsEl.querySelectorAll('button');
        all.forEach(b => b.disabled = true);
        if (i === q.answerIndex) {
          btn.classList.add('correct');
          score++;
        } else {
          btn.classList.add('wrong');
          if (all[q.answerIndex]) all[q.answerIndex].classList.add('correct');
        }
        expEl.textContent = q.explanation || '';
        setTimeout(() => { index++; draw(); }, 1300);
      };
      optsEl.appendChild(btn);
    });
  }
  draw();
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
