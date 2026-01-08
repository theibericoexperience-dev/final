window.addEventListener('DOMContentLoaded', ()=>{
  const video = document.getElementById('bgvideo');
  const muteToggle = document.getElementById('muteToggle');
  const playToggle = document.getElementById('playToggle');
  const openModalBtn = document.getElementById('openModalBtn');
  const demoModal = document.getElementById('demoModal');

  if(!video) return;

  // initialize state
  muteToggle.textContent = video.muted ? 'Unmute' : 'Mute';
  playToggle.textContent = video.paused ? 'Play' : 'Pause';

  muteToggle.addEventListener('click', ()=>{
    video.muted = !video.muted;
    muteToggle.textContent = video.muted ? 'Unmute' : 'Mute';
  });

  playToggle.addEventListener('click', ()=>{
    if(video.paused) video.play(); else video.pause();
    playToggle.textContent = video.paused ? 'Play' : 'Pause';
  });

  // Modal helpers: open/close and pause/resume landing video
  function openModal(modalEl){
    if(!modalEl) return;
    modalEl.style.display = 'flex';
    modalEl.setAttribute('aria-hidden','false');
    // pause landing video for external components
    window.dispatchEvent(new CustomEvent('pauseLandingVideo'));
  }

  function closeModal(modalEl){
    if(!modalEl) return;
    modalEl.style.display = 'none';
    modalEl.setAttribute('aria-hidden','true');
    // resume landing video when modal closes
    window.dispatchEvent(new CustomEvent('resumeLandingVideo'));
  }

  if(openModalBtn && demoModal){
    openModalBtn.addEventListener('click', ()=> openModal(demoModal));
  }

  // Click handlers for any element with data-close (backdrop or close buttons)
  document.addEventListener('click', (e)=>{
    const target = e.target;
    if(!(target instanceof Element)) return;
    if(target.hasAttribute('data-close')){
      const modal = target.closest('.modal');
      closeModal(modal);
    }
  });

  // Allow ESC to close modals
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape'){
      const open = document.querySelector('.modal[aria-hidden="false"]');
      if(open) closeModal(open);
    }
  });
});
