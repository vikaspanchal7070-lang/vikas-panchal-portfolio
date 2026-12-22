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

function normalizeCategory(value) {
  return String(value || '').trim().toLowerCase().replace(/[ _]+/g, '-');
}
function applyProjectFilter(filter) {
  const selected = normalizeCategory(filter);
  document.querySelectorAll('.project-card').forEach(card => {
    const category = normalizeCategory(card.dataset.category);
    card.classList.toggle('is-hidden', selected !== 'all' && category !== selected);
  });
  document.querySelectorAll('.filter-btn').forEach(button => {
    const active = normalizeCategory(button.dataset.filter) === selected;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}
document.querySelectorAll('.filter-btn').forEach(button => button.addEventListener('click', () => {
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
    const pdf = await pdfjsLib.getDocument({url, disableRange:true, disableStream:true, isEvalSupported:false}).promise;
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
  if (activeFlipbook && typeof activeFlipbook.destroy === 'function') {
    try { activeFlipbook.destroy(); } catch {}
  }
  activeFlipbook = null;
  root.replaceChildren();
  root.textContent = 'Loading brochure pages…';
  if (!window.pdfjsLib) {
    root.textContent = 'PDF viewer library could not load. Please refresh and try again.';
    return;
  }
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    // Disable range/stream requests for consistent delivery from the R2 media route.
    const pdf = await pdfjsLib.getDocument({url, disableRange:true, disableStream:true, isEvalSupported:false}).promise;
    if (!pdf.numPages) throw new Error('This PDF has no readable pages.');
    const first = await pdf.getPage(1);
    const base = first.getViewport({scale:1});
    const mobile = window.matchMedia('(max-width: 760px)').matches;
    const availableWidth = Math.max(260, root.parentElement.clientWidth - 24);
    const availableHeight = Math.max(320, window.innerHeight - 90);
    const pageWidth = mobile
      ? Math.min(availableWidth, 520, Math.floor(availableHeight * base.width / base.height))
      : Math.min(720, Math.floor((availableWidth - 30) / 2), Math.floor(availableHeight * base.width / base.height));
    const scale = pageWidth / base.width;
    const width = Math.round(base.width * scale);
    const height = Math.round(base.height * scale);
    const pages = [];
    for (let n=1; n<=pdf.numPages; n++) {
      const page = n === 1 ? first : await pdf.getPage(n);
      const renderScale = Math.min(scale * 1.25, 1.65);
      const viewport = page.getViewport({scale:renderScale});
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const context = canvas.getContext('2d', {alpha:false});
      context.fillStyle = '#ffffff';
      context.fillRect(0,0,canvas.width,canvas.height);
      await page.render({canvasContext:context,viewport,background:'rgb(255,255,255)'}).promise;
      // Visible portfolio watermark discourages casual reuse; it is not DRM.
      context.save();
      context.globalAlpha = 0.22;
      context.fillStyle = '#555555';
      context.font = `bold ${Math.max(14, Math.round(canvas.width/34))}px Arial`;
      context.textAlign = 'center';
      context.translate(canvas.width/2, canvas.height/2);
      context.rotate(-Math.PI/5);
      context.fillText('VIKAS PANCHAL  •  PORTFOLIO',0,0);
      context.restore();
      const section = document.createElement('div');
      section.className = 'flip-page';
      const img = document.createElement('img');
      img.src = canvas.toDataURL('image/jpeg',0.9);
      img.alt = 'Brochure page '+n;
      img.draggable = false;
      section.append(img);
      pages.push(section);
      canvas.width = 0; canvas.height = 0;
    }
    root.replaceChildren(...pages);
    root.style.width = (mobile ? width : width*2) + 'px';
    root.style.height = height + 'px';
    if (window.St && window.St.PageFlip) {
      activeFlipbook = new St.PageFlip(root,{
        width,height,size:'fixed',minWidth:220,maxWidth:width,minHeight:280,maxHeight:height,
        showCover:true,usePortrait:mobile,drawShadow:true,maxShadowOpacity:0.28,
        mobileScrollSupport:false, flippingTime:650, useMouseEvents:true
      });
      activeFlipbook.loadFromHTML(root.querySelectorAll('.flip-page'));
    } else {
      root.classList.add('flipbook-fallback');
      root.textContent = '';
      pages.forEach((page,index) => {
        page.classList.add('fallback-page');
        page.hidden = index > 0;
        root.append(page);
      });
      let current = 0;
      const controls = document.createElement('div');
      controls.className = 'flip-fallback-controls';
      const prev = document.createElement('button'); prev.type='button'; prev.textContent='← Previous';
      const next = document.createElement('button'); next.type='button'; next.textContent='Next →';
      const count = document.createElement('span'); count.textContent='1 / '+pages.length;
      prev.onclick=()=>{current=Math.max(0,current-1);update();};
      next.onclick=()=>{current=Math.min(pages.length-1,current+1);update();};
      function update(){pages.forEach((p,i)=>p.hidden=i!==current);count.textContent=(current+1)+' / '+pages.length;prev.disabled=current===0;next.disabled=current===pages.length-1;}
      controls.append(prev,count,next); root.after(controls); update();
    }
  } catch (error) {
    console.error('Brochure viewer error:',error);
    root.replaceChildren();
    const message=document.createElement('p');
    message.className='flipbook-error';
    message.textContent='Brochure load nahi ho paya. PDF file corrupt ya unsupported ho sakti hai. Admin se PDF dobara upload karein.';
    root.append(message);
  }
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
  const visual = document.querySelector('.pin-main-visual');
  let embed = document.querySelector('#behance-project-frame');
  if (embed) embed.remove();
  flipShell.hidden = true; image.hidden = false; image.src = item.imageUrl || ''; image.alt = item.title;
  dialog?.classList.toggle('pdf-fullscreen', Boolean(item.pdfUrl || item.embedUrl));
  if (item.embedUrl) {
    image.hidden = true;
    embed = document.createElement('iframe');
    embed.id = 'behance-project-frame';
    embed.src = item.embedUrl;
    embed.title = item.title;
    embed.allowFullscreen = true;
    embed.setAttribute('loading','lazy');
    embed.setAttribute('allow','clipboard-write');
    embed.referrerPolicy = 'strict-origin-when-cross-origin';
    visual.append(embed);
  }
  if (item.pdfUrl) {
    image.hidden = true;
    flipShell.hidden = false;
    buildFlipbook(item.pdfUrl);
  }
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
    thumb.src = candidate.imageUrl || '';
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
      thumb.src = candidate.imageUrl || '';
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
    const data = response.ok ? await response.json() : {};
    const projects = Array.isArray(data.projects) ? data.projects : [];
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
        card.dataset.category = normalizeCategory(project.category);
        const open = document.createElement('button');
        open.className = 'project-open uploaded-project-open';
        open.type = 'button';
        open.setAttribute('aria-label','View '+project.title);
        const art = document.createElement('div');
        art.className = 'art uploaded-project-art';
        const img = document.createElement('img');
        if (imageUrl) img.src = imageUrl;
        else {
          img.alt = project.title + ' brochure cover preview';
          img.className = 'pdf-cover-placeholder';
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560"><rect width="800" height="560" fill="#eeeae2"/><rect x="285" y="95" width="230" height="320" rx="5" fill="#fff" stroke="#c8c2b8" stroke-width="3"/><path d="M325 165h150M325 195h150M325 225h110" stroke="#b8b1a5" stroke-width="9"/><text x="400" y="365" text-anchor="middle" font-family="Arial" font-size="25" fill="#777">BROCHURE</text></svg>');
        }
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
        open.addEventListener('click', () => { if (!dialog?.open) dialog?.showModal(); showPin(pinIndex); });
      });
    });
    const behanceProjects = [
      {title:'Corporate Gift Packaging',category:'packaging',embedUrl:'https://www.behance.net/embed/project/247808413?ilo0=1',description:'Behance project preview.'},
      {title:'Behance Project 254268281',category:'other',embedUrl:'https://www.behance.net/embed/project/254268281?ilo0=1',description:'Behance project preview.'},
      {title:'Behance Project 229661239',category:'other',embedUrl:'https://www.behance.net/embed/project/229661239?ilo0=1',description:'Behance project preview.'},
      {title:'Behance Project 229517409',category:'other',embedUrl:'https://www.behance.net/embed/project/229517409?ilo0=1',description:'Behance project preview.'},
      {title:'Behance Project 218611691',category:'other',embedUrl:'https://www.behance.net/embed/project/218611691?ilo0=1',description:'Behance project preview.'}
    ];
    const behanceCards = behanceProjects.map(project => {
      const pinIndex = pinItems.push({...project,client:'Behance'}) - 1;
      const card = document.createElement('article');
      card.className = 'project-card uploaded-project-card behance-project-card';
      card.dataset.category = project.category;
      const open = document.createElement('button');
      open.className = 'project-open uploaded-project-open';
      open.type = 'button';
      open.setAttribute('aria-label','View '+project.title);
      const art = document.createElement('div');
      art.className = 'art uploaded-project-art behance-embed-cover';
      const preview = document.createElement('iframe');
      preview.src = project.embedUrl;
      preview.title = project.title + ' preview';
      preview.loading = 'lazy';
      preview.tabIndex = -1;
      preview.setAttribute('aria-hidden','true');
      preview.setAttribute('sandbox','allow-scripts allow-same-origin allow-popups');
      art.append(preview);
      const meta = document.createElement('div'); meta.className = 'project-meta';
      const info = document.createElement('div');
      const type = document.createElement('span'); type.className = 'project-type'; type.textContent = categoryLabels[project.category] || 'CREATIVE PROJECT';
      const title = document.createElement('h3'); title.textContent = project.title;
      info.append(type,title);
      const arrow = document.createElement('span'); arrow.className = 'project-arrow'; arrow.textContent = '↗';
      meta.append(info,arrow); open.append(art,meta); card.append(open);
      open.addEventListener('click', () => { if (!dialog?.open) dialog?.showModal(); showPin(pinIndex); });
      return card;
    });
    // Interleave Behance cards with uploaded work instead of stacking them together.
    const existingCards = Array.from(grid.children);
    const insertionSlots = behanceCards.map((_, i) => Math.min(existingCards.length, Math.floor((i + 1) * existingCards.length / (behanceCards.length + 1))));
    behanceCards.forEach((card, i) => {
      const before = grid.children[insertionSlots[i] + i];
      grid.insertBefore(card, before || null);
    });
    const note = document.querySelector('.work-note');
    if (note) note.hidden = true;
    document.querySelectorAll('.filter-btn').forEach(button => {
      const key = normalizeCategory(button.dataset.filter);
      if (key === 'all') {
        button.innerHTML = 'ALL WORK <span>' + pinItems.length + '</span>';
      } else {
        const count = pinItems.filter(item => normalizeCategory(item.category) === key).length;
        button.innerHTML = button.textContent.trim().replace(/\s+\d+$/, '') + ' <span>' + count + '</span>';
        button.disabled = count === 0;
      }
    });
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

// Discourage casual saving of portfolio previews. This cannot prevent screenshots or browser-level extraction.
document.querySelector('#flipbook-shell')?.addEventListener('contextmenu',event=>event.preventDefault());
document.querySelector('#flipbook-shell')?.addEventListener('dragstart',event=>event.preventDefault());

// Discourage casual saving of portfolio assets (not a guarantee against screenshots or extraction).
['.project-grid','.pin-main-visual','.pin-related-grid'].forEach(selector=>{
  document.querySelector(selector)?.addEventListener('contextmenu',event=>event.preventDefault());
  document.querySelector(selector)?.addEventListener('dragstart',event=>event.preventDefault());
});
