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

async function renderPdfCover(url, img) {
  try {
    if (!window.pdfjsLib) return;
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument(url).promise;
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({scale:1.2});
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
    img.src = canvas.toDataURL('image/jpeg',0.82);
    img.alt = 'Cover of '+(img.alt||'brochure');
  } catch (error) { console.warn('Could not render brochure cover.',error); }
}
async function buildFlipbook(url) {
  const root = document.querySelector('#flipbook');
  if (!root) return;
  if (activeFlipbook && typeof activeFlipbook.destroy === 'function') { try { activeFlipbook.destroy(); } catch {} }
  root.replaceChildren();
  if (!window.pdfjsLib || !window.St || !window.St.PageFlip) {
    root.textContent = 'Flipbook viewer is loading. Please refresh and try again.';
    return;
  }
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument(url).promise;
    const first = await pdf.getPage(1);
    const base = first.getViewport({scale:1});
    const maxWidth = Math.min(520, Math.max(280, root.parentElement.clientWidth/2));
    const scale = maxWidth/base.width;
    const width = Math.round(base.width*scale), height = Math.round(base.height*scale);
    const pages = [];
    for (let n=1;n<=pdf.numPages;n++) {
      const page = n===1 ? first : await pdf.getPage(n);
      const viewport = page.getViewport({scale:Math.min(scale*1.5,2)});
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width); canvas.height = Math.ceil(viewport.height);
      await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;
      const section = document.createElement('div');
      section.className = 'flip-page';
      const img = document.createElement('img');
      img.src = canvas.toDataURL('image/jpeg',0.88); img.alt = 'Page '+n;
      section.append(img); pages.push(section);
    }
    root.style.width = width+'px'; root.style.height = height+'px';
    root.replaceChildren(...pages);
    activeFlipbook = new St.PageFlip(root,{width,height,size:'fixed',minWidth:250,maxWidth:width,minHeight:300,maxHeight:height,showCover:true,drawShadow:true,maxShadowOpacity:.35, mobileScrollSupport:true});
    activeFlipbook.loadFromHTML(root.querySelectorAll('.flip-page'));
  } catch (error) { console.error('Brochure viewer error',error); root.textContent='This PDF could not be opened. Please try downloading it.'; }
}

let activePinIndex = 0;
let activeFlipbook = null;
let pdfRenderTask = null;
function showPin(index) {
  if (!pinItems.length || !dialog) return;
  activePinIndex = (index + pinItems.length) % pinItems.length;
  const item = pinItems[activePinIndex];
  const image = document.querySelector('#pin-image');
  const flipShell = document.querySelector('#flipbook-shell');
  flipShell.hidden = true; image.hidden = false; image.src = item.imageUrl || ''; image.alt = item.title;
  const download = document.querySelector('#pin-download');
  download.hidden = !item.pdfUrl;
  if (item.pdfUrl) { download.href = item.pdfUrl; download.setAttribute('download',''); image.hidden = true; flipShell.hidden = false; buildFlipbook(item.pdfUrl); }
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
      if (project.category === 'brochure' && project.pdf_url && !images.length) images = [project.pdf_url];
      images.forEach((imageUrl, imageIndex) => {
        const isPdf = String(imageUrl).toLowerCase().endsWith('.pdf');
        if (isPdf) imageUrl = '';
        if (!imageUrl && !project.pdf_url) return;
        const pinIndex = pinItems.push({imageUrl,title:project.title,category:project.category,description:project.description||'',client:project.client||'',year:project.year||'',pdfUrl:project.pdf_url||''}) - 1;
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
        if (imageUrl) img.src = imageUrl;
        else { img.alt = project.title + ' brochure cover'; img.className = 'pdf-cover-placeholder'; img.dataset.pdf = project.pdf_url; }
        img.alt = project.title + (images.length > 1 ? ' — image ' + (imageIndex + 1) : '');
        img.loading = 'lazy';
        img.decoding = 'async';
        art.append(img);
        if (!imageUrl && project.pdf_url) renderPdfCover(project.pdf_url, img);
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
