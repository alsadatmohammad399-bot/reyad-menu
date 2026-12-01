(function () {
  var $ = function (id) { return document.getElementById(id); };
  var pin = '', S = { edits: {}, added: [], offers: [] }, dirty = false;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function api(action, extra) {
    var b = Object.assign({ action: action, pin: pin }, extra || {});
    return fetch('/api/admin', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json().then(function (j) { j.httpStatus = r.status; return j; }); });
  }
  function msg(t, bad) { var m = $('msg'); m.textContent = t; m.className = 'amsg ' + (bad ? 'bad' : 'good'); m.hidden = !t; if (t) setTimeout(function () { m.hidden = true; }, 4000); }
  function mark() { dirty = true; $('save').disabled = false; }
  function resize(file) {
    return new Promise(function (ok, no) {
      var fr = new FileReader();
      fr.onload = function () {
        var im = new Image();
        im.onload = function () {
          var m = 720, s = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.82));
        };
        im.onerror = no; im.src = fr.result;
      };
      fr.onerror = no; fr.readAsDataURL(file);
    });
  }
  function upload(file) { return resize(file).then(function (d) { return api('upload', { data: d }); }).then(function (r) { if (!r.ok) throw new Error('upload'); return r.url; }); }
  function uid(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }

  function catOptions() { return cats.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.title) + '</option>'; }).join(''); }
  function renderItems() {
    var h = '';
    cats.forEach(function (c) {
      h += '<h3>' + esc(c.title) + '</h3>';
      c.items.forEach(function (i) {
        var e = S.edits[i.id] || {};
        h += '<div class="arow' + (e.hidden ? ' off' : '') + '" data-id="' + i.id + '"><input class="n" value="' + esc(e.name || i.name) + '" aria-label="الاسم"><input class="p" type="number" inputmode="decimal" min="0" value="' + esc(e.price != null ? e.price : (i.price == null ? '' : i.price)) + '" aria-label="السعر">' +
          '<label class="chk"><input type="checkbox" class="hd"' + (e.hidden ? ' checked' : '') + '> إخفاء</label>' +
          '<label class="photo">' + (e.photo ? '<img src="' + esc(e.photo) + '" alt="">' : '') + '<span>صورة</span><input type="file" accept="image/*" class="ph" hidden></label></div>';
      });
      S.added.filter(function (a) { return a.cat === c.id; }).forEach(function (a) {
        h += '<div class="arow added" data-aid="' + a.id + '"><input class="n" value="' + esc(a.name) + '"><input class="p" type="number" inputmode="decimal" min="0" value="' + esc(a.price == null ? '' : a.price) + '">' +
          '<button type="button" class="del">حذف</button><label class="photo">' + (a.photo ? '<img src="' + esc(a.photo) + '" alt="">' : '') + '<span>صورة</span><input type="file" accept="image/*" class="ph" hidden></label></div>';
      });
    });
    $('items').innerHTML = h;
  }
  function renderOffers() {
    $('offers').innerHTML = S.offers.length ? S.offers.map(function (o) {
      return '<div class="arow added" data-oid="' + o.id + '"><input class="n" value="' + esc(o.title) + '"><input class="p" type="number" inputmode="decimal" min="0" value="' + esc(o.price == null ? '' : o.price) + '">' +
        '<input class="d" type="date" value="' + esc(o.end || '') + '" aria-label="ينتهي في"><button type="button" class="del">حذف</button>' +
        '<label class="photo">' + (o.photo ? '<img src="' + esc(o.photo) + '" alt="">' : '') + '<span>صورة</span><input type="file" accept="image/*" class="ph" hidden></label></div>';
    }).join('') : '<p class="hint">مفيش عروض دلوقتي.</p>';
  }
  function renderAll() { $('acat').innerHTML = catOptions(); renderItems(); renderOffers(); }
  function find(el) { var r = el.closest('.arow'); if (!r) return null; return r; }

  document.addEventListener('input', function (ev) {
    var t = ev.target, r = find(t); if (!r || t.type === 'file') return;
    if (r.dataset.id) { var e = S.edits[r.dataset.id] = S.edits[r.dataset.id] || {};
      if (t.classList.contains('n')) e.name = t.value; if (t.classList.contains('p')) e.price = t.value === '' ? null : t.value; if (t.classList.contains('hd')) { e.hidden = t.checked; r.classList.toggle('off', t.checked); } }
    else if (r.dataset.aid) { var a = S.added.filter(function (x) { return x.id === r.dataset.aid; })[0]; if (a) { if (t.classList.contains('n')) a.name = t.value; if (t.classList.contains('p')) a.price = t.value; } }
    else if (r.dataset.oid) { var o = S.offers.filter(function (x) { return x.id === r.dataset.oid; })[0]; if (o) { if (t.classList.contains('n')) o.title = t.value; if (t.classList.contains('p')) o.price = t.value; if (t.classList.contains('d')) o.end = t.value; } }
    mark();
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target; if (!t.classList.contains('ph') || !t.files[0]) return; var r = find(t); if (!r) return;
    msg('بيرفع الصورة...');
    upload(t.files[0]).then(function (url) {
      if (r.dataset.id) { (S.edits[r.dataset.id] = S.edits[r.dataset.id] || {}).photo = url; }
      else if (r.dataset.aid) S.added.forEach(function (a) { if (a.id === r.dataset.aid) a.photo = url; });
      else if (r.dataset.oid) S.offers.forEach(function (a) { if (a.id === r.dataset.oid) a.photo = url; });
      mark(); renderItems(); renderOffers(); msg('تم رفع الصورة. اضغط حفظ ونشر.');
    }).catch(function () { msg('الصورة معملتش رفع. جرب صورة تانية.', true); });
  });
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (t.classList.contains('del')) { var r = find(t);
      if (r.dataset.aid) S.added = S.added.filter(function (x) { return x.id !== r.dataset.aid; });
      if (r.dataset.oid) S.offers = S.offers.filter(function (x) { return x.id !== r.dataset.oid; });
      mark(); renderItems(); renderOffers(); }
    if (t.dataset && t.dataset.tab) { ['tItems', 'tOffers', 'tSec'].forEach(function (id) { $(id).hidden = id !== t.dataset.tab; }); document.querySelectorAll('.atabs button').forEach(function (b) { b.setAttribute('aria-pressed', b === t ? 'true' : 'false'); }); }
  });
  function pendingPhoto(inputId) { var f = $(inputId).files[0]; return f ? upload(f) : Promise.resolve(''); }
  $('addItem').addEventListener('click', function () {
    var name = $('aname').value.trim(); if (!name) return msg('اكتب اسم الصنف', true);
    var btn = this; btn.disabled = true;
    pendingPhoto('aphoto').then(function (url) {
      S.added.push({ id: uid('x'), cat: $('acat').value, name: name, price: $('aprice').value, note: $('anote').value.trim(), photo: url });
      $('aname').value = ''; $('aprice').value = ''; $('anote').value = ''; $('aphoto').value = ''; mark(); renderItems(); msg('اتضاف. اضغط حفظ ونشر.');
    }).catch(function () { msg('الصورة معملتش رفع', true); }).then(function () { btn.disabled = false; });
  });
  $('addOffer').addEventListener('click', function () {
    var title = $('otitle').value.trim(); if (!title) return msg('اكتب عنوان العرض', true);
    var btn = this; btn.disabled = true;
    pendingPhoto('ophoto').then(function (url) {
      S.offers.push({ id: uid('o'), title: title, price: $('oprice').value, note: $('onote').value.trim(), end: $('oend').value, photo: url });
      ['otitle', 'oprice', 'onote', 'oend', 'ophoto'].forEach(function (k) { $(k).value = ''; }); mark(); renderOffers(); msg('اتضاف. اضغط حفظ ونشر.');
    }).catch(function () { msg('الصورة معملتش رفع', true); }).then(function () { btn.disabled = false; });
  });
  $('save').addEventListener('click', function () {
    var b = this; b.disabled = true; msg('بيحفظ...');
    api('save', { state: S }).then(function (r) { if (r.ok) { S = r.state; dirty = false; renderAll(); msg('اتحفظ واتنشر على الموقع'); } else { b.disabled = false; msg('مفيش حفظ. حاول تاني.', true); } }).catch(function () { b.disabled = false; msg('مشكلة في النت', true); });
  });
  $('out').addEventListener('click', function () { try { localStorage.removeItem('admk'); } catch (e) { } location.href = './'; });
  function enter(state) { S = state || S; S.edits = S.edits || {}; S.added = S.added || []; S.offers = S.offers || []; $('gate').hidden = true; $('panel').hidden = false; renderAll(); }
  function tryLogin(k) { pin = k; return api('login').then(function (r) { if (r.ok) { try { localStorage.setItem('admk', k); } catch (e) { } enter(r.state); return true; } return false; }); }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  var key = ''; var m = /[#&?]k=([A-Za-z0-9_-]{20,80})/.exec(location.hash || ''); if (m) { key = m[1]; try { history.replaceState(null, '', location.pathname); } catch (e) { } }
  if (!key) { try { key = localStorage.getItem('admk') || ''; } catch (e) { } }
  if (key) tryLogin(key).then(function (ok) { if (!ok) { try { localStorage.removeItem('admk'); } catch (e) { } $('gate').hidden = false; } }).catch(function () { $('gate').hidden = false; });
  else $('gate').hidden = false;
})();
