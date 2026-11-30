/* Park Row Magazine — lecteur du PDF du numéro (read.html), avec PDF.js.
   Sert aux téléphones qui ne savent pas afficher un PDF (Android : le PDF se télécharge au lieu de s'ouvrir),
   et aux téléphones en général, pour ouvrir le PDF à la page d'un article : read.html?page=35.
   Les pages ne sont dessinées que près de l'écran (et effacées loin de lui), pour ménager la mémoire du téléphone ;
   le PDF est lu par morceaux (requêtes « Range »), sans tout télécharger d'abord. */
(() => {
  'use strict';
  const PDF = 'pdf/ParkRow_ToUtopia_Issue1.pdf';
  const main = document.querySelector('.reader-pages');
  const status = main.querySelector('.reader-status');
  const count = document.querySelector('.reader-count');
  const back = document.querySelector('.reader-back');

  // Retour : vers la page d'où l'on vient (Issues ou accueil), sinon vers Issues
  try {
    const ref = document.referrer && new URL(document.referrer);
    if (ref && ref.origin === location.origin && history.length > 1) {
      back.addEventListener('click', (e) => { e.preventDefault(); history.back(); });
    }
  } catch (e) { /* referrer illisible : lien normal vers Issues */ }

  const fail = () => {
    status.innerHTML = 'This browser can’t display the PDF here. <a href="' + PDF + '">Open or download the PDF</a>.';
  };
  const lib = window.pdfjsLib;
  if (!lib || !window.IntersectionObserver) { fail(); return; }
  lib.GlobalWorkerOptions.workerSrc = 'js/pdfjs/pdf.worker.js';

  const want = Math.max(1, parseInt(new URLSearchParams(location.search).get('page'), 10) || 1);

  lib.getDocument({ url: PDF, disableAutoFetch: true, disableStream: true, rangeChunkSize: 262144 }).promise.then(async (doc) => {
    const n = doc.numPages;
    const first = await doc.getPage(1);
    const base = first.getViewport({ scale: 1 });
    const ratio = base.height / base.width;
    status.remove();

    // une place par page, à la bonne proportion, avant de dessiner quoi que ce soit (pour pouvoir sauter à la page voulue)
    const slots = [];
    for (let i = 1; i <= n; i++) {
      const s = document.createElement('div');
      s.className = 'reader-page';
      s.style.aspectRatio = base.width + ' / ' + base.height;
      s.style.setProperty('--ratio', ratio);   // pour les navigateurs sans aspect-ratio (voir le CSS)
      s.dataset.page = i;
      s.setAttribute('aria-label', 'Page ' + i);
      main.appendChild(s);
      slots.push(s);
    }

    const drawn = new Map();   // numéro → { canvas, task }
    const draw = async (i) => {
      if (drawn.has(i)) return;
      const slot = slots[i - 1];
      const entry = { canvas: null, task: null, gone: false };
      drawn.set(i, entry);
      try {
        const page = i === 1 ? first : await doc.getPage(i);
        if (entry.gone) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const vp = page.getViewport({ scale: (slot.clientWidth / base.width) * dpr });
        const c = document.createElement('canvas');
        c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
        entry.canvas = c;
        entry.task = page.render({ canvasContext: c.getContext('2d', { alpha: false }), viewport: vp });
        await entry.task.promise;
        if (!entry.gone) slot.appendChild(c);
      } catch (e) {
        if (!entry.gone) drawn.delete(i);
      }
    };
    const erase = (i) => {
      const entry = drawn.get(i);
      if (!entry) return;
      entry.gone = true;
      if (entry.task) entry.task.cancel();
      if (entry.canvas) { entry.canvas.remove(); entry.canvas.width = entry.canvas.height = 0; }
      drawn.delete(i);
    };

    // dessiner ce qui approche de l'écran, effacer ce qui s'en éloigne
    const near = new IntersectionObserver((list) => {
      list.forEach((e) => { if (e.isIntersecting) draw(+e.target.dataset.page); });
    }, { rootMargin: '150% 0px' });
    const far = new IntersectionObserver((list) => {
      list.forEach((e) => { if (!e.isIntersecting) erase(+e.target.dataset.page); });
    }, { rootMargin: '500% 0px' });
    slots.forEach((s) => { near.observe(s); far.observe(s); });

    // numéro de la page en cours, et adresse à jour (le retour arrière revient à la même page)
    let current = 0;
    const update = () => {
      const mid = window.innerHeight / 3;
      let k = 1;
      for (const s of slots) { if (s.getBoundingClientRect().top <= mid) k = +s.dataset.page; else break; }
      if (k !== current) {
        current = k;
        count.textContent = k + ' / ' + n;
        try { history.replaceState(null, '', location.pathname + '?page=' + k); } catch (e) { /* sans importance */ }
      }
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; update(); }); }
    }, { passive: true });

    // la largeur change (téléphone tourné) : redessiner à la nouvelle taille
    let w = main.clientWidth, t;
    window.addEventListener('resize', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (main.clientWidth === w) return;
        w = main.clientWidth;
        const keep = current;
        [...drawn.keys()].forEach(erase);
        slots[keep - 1].scrollIntoView();
        slots.forEach((s) => { near.unobserve(s); near.observe(s); });
      }, 200);
    });

    const target = slots[Math.min(want, n) - 1];
    target.scrollIntoView();
    update();
  }).catch(fail);
})();
