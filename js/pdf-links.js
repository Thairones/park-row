/* Park Row Magazine — liens vers le PDF du numéro.
   Un ordinateur ouvre le PDF dans son propre lecteur (à la bonne page grâce à #page=N).
   Les téléphones et tablettes, eux, passent par notre lecteur (read.html) : sur Android le PDF se téléchargerait
   au lieu de s'ouvrir, et sur iPhone il s'ouvrirait toujours à la première page. */
(() => {
  'use strict';
  const touch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  const viewer = navigator.pdfViewerEnabled;
  const noViewer = viewer === false || (viewer === undefined && /Android/i.test(navigator.userAgent));
  if (!touch && !noViewer) return;
  document.querySelectorAll('a[href^="pdf/ParkRow_ToUtopia_Issue1.pdf"]').forEach((a) => {
    const m = a.getAttribute('href').match(/#page=(\d+)/);
    a.setAttribute('href', 'read.html' + (m ? '?page=' + m[1] : ''));
  });
})();
