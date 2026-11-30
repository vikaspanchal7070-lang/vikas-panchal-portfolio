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

document.querySelectorAll('.filter-btn').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(item => item.classList.remove('is-active'));
    button.classList.add('is-active');
    const filter = button.dataset.filter;
    document.querySelectorAll('.project-card').forEach(card => {
      card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.category !== filter);
    });
  });
});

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
