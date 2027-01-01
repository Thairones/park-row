/* Notes : en cliquant sur ↩ en bas de l'article, on revient au texte et le mot qui porte l'appel de note
   est surligné un instant (fond clair qui s'efface), pour le retrouver tout de suite. */
(function () {
  function lastWordRange(sup) {
    var n = sup.previousSibling;
    while (n && n.nodeType === 1 && !n.textContent.trim()) n = n.previousSibling;
    while (n && n.nodeType === 1) n = n.lastChild;                 // <em>…</em> juste avant : son dernier texte
    if (!n || n.nodeType !== 3) return null;
    var t = n.data.replace(/\s+$/, ''), m = /\S+$/.exec(t);
    if (!m) return null;
    var r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, t.length); return r;
  }
  function flash(id) {
    var a = document.getElementById(id), sup = a && a.closest('sup');
    if (!sup) return;
    var refs = document.querySelectorAll('.note-hl-ref');
    for (var j = 0; j < refs.length; j++) refs[j].classList.remove('note-hl-ref');
    void sup.offsetWidth; sup.classList.add('note-hl-ref');   // le chiffre de la note aussi
    var old = document.querySelectorAll('.note-hl');
    for (var i = 0; i < old.length; i++) old[i].replaceWith.apply(old[i], old[i].childNodes);
    var r = lastWordRange(sup), span = document.createElement('span');
    span.className = 'note-hl';
    if (r) { try { r.surroundContents(span); } catch (e) { span = null; } } else span = null;
    var el = span || sup;
    el.scrollIntoView({ block: 'center' });
    if (span) {
      span.addEventListener('animationend', function () { if (span.parentNode) { span.replaceWith.apply(span, span.childNodes); } });
    }
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#ref-"]');
    if (!a) return;
    e.preventDefault();
    var id = a.getAttribute('href').slice(1);
    history.pushState(null, '', '#' + id);
    flash(id);
  });
  if (/^#ref-/.test(location.hash)) window.addEventListener('load', function () { flash(location.hash.slice(1)); });
})();
