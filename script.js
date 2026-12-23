// Reads the runs listed in index.html, crosses out past ones and shows the next one up top.
{
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map(n => String(n).padStart(2, '0')).join('-');
  const runs = [...document.querySelectorAll('[data-date]')]
    .sort((a, b) => a.dataset.date.localeCompare(b.dataset.date));

  for (const run of runs) if (run.dataset.date < today) run.classList.add('past');

  const next = runs.find(run => run.dataset.date >= today);
  const set = (id, text) => { document.getElementById(id).textContent = text; };
  if (next) {
    set('next-date', next.querySelector('time').textContent);
    set('next-place', next.dataset.place || 'location to be announced');
    set('next-detail', next.dataset.detail || 'Saturday at 0900. The meeting spot goes out in the group chats first.');
  } else {
    document.getElementById('next').hidden = true;
  }
}
