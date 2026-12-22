const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
menuToggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
nav?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  nav.classList.remove('is-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
}));

function applyProjectFilter(filter) {
  document.querySelectorAll('.project-card').forEach(card => {
    card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.category !== filter);
  });
}
document.querySelectorAll('.filter-btn').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('.filter-btn').forEach(item => item.classList.remove('is-active'));
  button.classList.add('is-active');
  applyProjectFilter(button.dataset.filter);
}));

const projectDetails = {
  identity: { category: 'BRAND IDENTITY / VISUAL SYSTEM', title: 'Building a visual language', description: 'A visual identity direction focused on clarity, consistency and a recognisable design system. Replace this preview with an approved client case study.' },
  packaging: { category: 'PACKAGING / LABEL DESIGN', title: 'Design on the shelf', description: 'A packaging and label design direction exploring hierarchy, product communication and shelf presence. Add the original product brief and final artwork here.' },
  campaigns: { category: 'CAMPAIGN / SOCIAL CREATIVE', title: 'Stories that stop the scroll', description: 'A campaign design direction for creating a consistent visual story across digital touchpoints. Add campaign objectives, creative assets and results when verified.' },
  digital: { category: 'DIGITAL / WEB & CONTENT', title: 'Clarity across every screen', description: 'A digital content direction built around strong typography, accessible layouts and a consistent brand experience.' },
  editorial: { category: 'EDITORIAL / PRINT DESIGN', title: 'Print with a point of view', description: 'An editorial design direction for brochures, catalogues, prospectuses and other print communication.' },
  motion: { category: 'MOTION / 3D VISUALS', title: 'Beyond the flat surface', description: 'An exploration of form, depth and dimensional visual storytelling. Add original renders or motion work here.' }
};
const dialog = document.querySelector('#project-dialog');
document.querySelectorAll('.project-open').forEach(button => button.addEventListener('click', () => {
  const project = projectDetails[button.dataset.project];
  if (!project || !dialog) return;
  document.querySelector('#dialog-category').textContent = project.category;
  document.querySelector('#dialog-title').textContent = project.title;
  document.querySelector('#dialog-description').textContent = project.description;
  dialog.showModal();
}));

const categoryLabels = {
  "social-media":"SOCIAL MEDIA CREATIVES & ADS","website-banner":"WEBSITE BANNERS","poster":"POSTERS",
  "packaging":"PACKAGING DESIGN","brochure":"BROCHURE DESIGN","logo":"LOGO DESIGN",
  "event-branding":"EVENT BRANDING","web-design":"WEBSITE / DIGITAL","other":"OTHER"
};
const pinItems = [];
let activePinIndex = 0;
function showPin(index) {
  if (!pinItems.length || !dialog) return;
  activePinIndex = (index + pinItems.length) % pinItems.length;
  const item = pinItems[activePinIndex];
  const image = document.querySelector('#pin-image');
  image.src = item.imageUrl;
  image.alt = item.title;
  document.querySelector('#dialog-category').textContent = categoryLabels[item.category] || 'CREATIVE PROJECT';
  document.querySelector('#dialog-title').textContent = item.title;
  document.querySelector('#dialog-description').textContent = item.description || '';
  document.querySelector('.dialog-note').textContent = [item.client, item.year].filter(Boolean).join(' · ');
  const related = document.querySelector('#pin-related-grid');
  related.replaceChildren();
  pinItems.forEach((candidate, candidateIndex) => {
    if (candidateIndex === activePinIndex || candidate.category !== item.category) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pin-related-item';
    const thumb = document.createElement('img');
    thumb.src = candidate.imageUrl;
    thumb.alt = candidate.title;
    thumb.loading = 'lazy';
    button.append(thumb);
    button.addEventListener('click', () => showPin(candidateIndex));
    related.append(button);
  });
  if (!related.children.length) {
    pinItems.forEach((candidate, candidateIndex) => {
      if (candidateIndex === activePinIndex) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pin-related-item';
      const thumb = document.createElement('img');
      thumb.src = candidate.imageUrl;
      thumb.alt = candidate.title;
      thumb.loading = 'lazy';
      button.append(thumb);
      button.addEventListener('click', () => showPin(candidateIndex));
      related.append(button);
    });
  }
  document.querySelector('#pin-prev').disabled = pinItems.length < 2;
  document.querySelector('#pin-next').disabled = pinItems.length < 2;
}
document.querySelector('#pin-prev')?.addEventListener('click', () => showPin(activePinIndex - 1));
document.querySelector('#pin-next')?.addEventListener('click', () => showPin(activePinIndex + 1));
document.addEventListener('keydown', event => {
  if (!dialog?.open) return;
  if (event.key === 'ArrowLeft') showPin(activePinIndex - 1);
  if (event.key === 'ArrowRight') showPin(activePinIndex + 1);
});
async function loadPublishedProjects() {
  const grid = document.querySelector('.project-grid');
  if (!grid) return;
  try {
    const response = await fetch('/api/admin/projects');
    if (!response.ok) return;
    const data = await response.json();
    const projects = Array.isArray(data.projects) ? data.projects : [];
    if (!projects.length) return;
    grid.replaceChildren();
    projects.forEach(project => {
      let images = [];
      try { images = JSON.parse(project.images || '[]'); } catch {}
      images.forEach((imageUrl, imageIndex) => {
        if (!imageUrl) return;
        const pinIndex = pinItems.push({imageUrl,title:project.title,category:project.category,description:project.description||'',client:project.client||'',year:project.year||''}) - 1;
        const card = document.createElement('article');
        card.className = 'project-card uploaded-project-card';
        card.dataset.category = project.category;
        const open = document.createElement('button');
        open.className = 'project-open uploaded-project-open';
        open.type = 'button';
        open.setAttribute('aria-label','View '+project.title);
        const art = document.createElement('div');
        art.className = 'art uploaded-project-art';
        const img = document.createElement('img');
        img.src = imageUrl;
        img.alt = project.title + (images.length > 1 ? ' — image ' + (imageIndex + 1) : '');
        img.loading = 'lazy';
        img.decoding = 'async';
        art.append(img);
        const meta = document.createElement('div'); meta.className = 'project-meta';
        const info = document.createElement('div');
        const type = document.createElement('span'); type.className = 'project-type'; type.textContent = categoryLabels[project.category] || 'CREATIVE PROJECT';
        const title = document.createElement('h3'); title.textContent = project.title;
        info.append(type,title);
        const arrow = document.createElement('span'); arrow.className = 'project-arrow'; arrow.textContent = '↗';
        meta.append(info,arrow); open.append(art,meta); card.append(open); grid.append(card);
        open.addEventListener('click', () => { showPin(pinIndex); dialog?.showModal(); });
      });
    });
    const note = document.querySelector('.work-note');
    if (note) note.hidden = true;
    const allButton = document.querySelector('.filter-btn[data-filter="all"]');
    if (allButton) allButton.innerHTML = 'ALL WORK <span>' + pinItems.length + '</span>';
    applyProjectFilter(document.querySelector('.filter-btn.is-active')?.dataset.filter || 'all');
  } catch (error) { console.warn('Portfolio projects could not be loaded.', error); }
}
loadPublishedProjects();

document.querySelector('.dialog-close')?.addEventListener('click', () => dialog.close());
dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

document.querySelector('#year').textContent = new Date().getFullYear();
const contactForm = document.querySelector('#contact-form');
const formStatus = document.querySelector('#form-status');
contactForm?.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = contactForm.querySelector('button[type="submit"]');
  const formData = new FormData(contactForm);
  const payload = Object.fromEntries(formData.entries());
  submit.disabled = true;
  formStatus.textContent = 'Sending your message…';
  try {
    const response = await fetch('/api/contact', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Message could not be sent.');
    contactForm.reset();
    formStatus.textContent = 'Thank you — your message has been received.';
  } catch (error) {
    formStatus.textContent = error.message === 'Failed to fetch' || error.message.includes('404')
      ? 'The contact service is being connected. Please try again after the website is published.'
      : error.message;
  } finally { submit.disabled = false; }
});
