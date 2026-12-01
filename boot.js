(function () {
  function today() { var d = new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function apply(s) {
    if (!s) return;
    var ed = s.edits || {};
    cats.forEach(function (c) {
      c.items = c.items.filter(function (i) {
        var e = ed[i.id]; if (!e) return true;
        if (e.hidden) return false;
        if (e.name) i.name = e.name;
        if (e.price != null) i.price = +e.price;
        if (e.photo) i.photoUrl = e.photo;
        return true;
      });
    });
    (s.added || []).forEach(function (a) {
      var c = null; cats.forEach(function (x) { if (x.id === a.cat) c = x; }); if (!c) c = cats[cats.length - 1];
      c.items.push({ id: a.id, name: a.name, price: a.price, note: a.note || '', photoUrl: a.photo || '' });
    });
    var t = today(), offers = (s.offers || []).filter(function (o) { return !o.end || o.end >= t; });
    if (offers.length) cats.unshift({ id: 'offers', title: 'العروض', items: offers.map(function (o) { return { id: o.id, name: o.title, price: o.price, note: o.note || '', photoUrl: o.photo || '' }; }) });
    for (var k = cats.length - 1; k >= 0; k--) if (!cats[k].items.length) cats.splice(k, 1);
  }
  var done = false;
  function go() { if (done) return; done = true; window.__startMenu(); }
  var timer = setTimeout(go, 3000);
  fetch('/api/menu', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (s) { try { apply(s); } catch (e) { } clearTimeout(timer); go(); }).catch(function () { clearTimeout(timer); go(); });
})();
