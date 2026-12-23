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

// Reels with a data-video file play silently while they are on screen and pause when they aren't.
// Tapping one still opens it on Instagram, with sound.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const onScreen = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) target.play().catch(() => {}); else target.pause();
    }
  }, { threshold: 0.5 });

  for (const reel of document.querySelectorAll('.reel[data-video]')) {
    const image = reel.querySelector('img');
    const video = document.createElement('video');
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'none', src: reel.dataset.video });
    video.setAttribute('aria-hidden', 'true');
    // The photo stays underneath until the video is really playing.
    video.addEventListener('playing', () => reel.classList.add('playing'));
    image.after(video);
    onScreen.observe(video);
  }
}
