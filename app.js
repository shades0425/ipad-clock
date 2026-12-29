/* 時計と月カレンダー。iOS 12 の Safari で動くよう ES5 とタッチイベントで書く。 */
(function () {
  var W = ['日', '月', '火', '水', '木', '金', '土'];
  var RETURN_MS = 60000;                 // 別の月を見たまま放置したら今月へ戻す
  var MIN = 2022 * 12, MAX = 2099 * 12 + 11;  // 祝日の計算が正しい範囲
  // 1月〜12月の色。白い文字が読める濃さにそろえる
  var COLORS = [
    '#7a1f2b', // 1月 紅
    '#33475b', // 2月 雪空
    '#4f5614', // 3月 菜の花の葉
    '#8a3458', // 4月 桜
    '#265c33', // 5月 若葉
    '#46418a', // 6月 紫陽花
    '#0f4c81', // 7月 海
    '#0a5a66', // 8月 浅瀬
    '#5a2f70', // 9月 桔梗
    '#87401a', // 10月 柿
    '#654a10', // 11月 銀杏
    '#0f3b40'  // 12月 常磐
  ];
  function $(id) { return document.getElementById(id); }
  var strip = $('strip'), view = $('view'), digits = $('clock').getElementsByTagName('i');
  var today = new Date(), thisMonth = monthOf(today), shown = thisMonth;
  var dayKey = '', returnTimer = 0, finish = null;

  function monthOf(d) { return d.getFullYear() * 12 + d.getMonth(); }
  function two(n) { return (n < 10 ? '0' : '') + n; }

  function weeks(idx) {
    var y = Math.floor(idx / 12), m = idx % 12, out = [], row = [], i;
    var lead = new Date(y, m, 1).getDay(), last = new Date(y, m + 1, 0).getDate();
    for (i = 0; i < lead; i++) row.push(null);
    for (i = 1; i <= last; i++) {
      var dow = row.length, name = holiday(y, m + 1, i);
      row.push({
        d: i, name: name,
        cls: (name ? 'hol' : dow === 0 ? 'sun' : dow === 6 ? 'sat' : '') +
             (idx === thisMonth && i === today.getDate() ? ' today' : '')
      });
      if (row.length === 7) { out.push(row); row = []; }
    }
    if (row.length) { while (row.length < 7) row.push(null); out.push(row); }
    return out;
  }
  function headClass(i) { return i === 0 ? 'sun' : i === 6 ? 'sat' : ''; }

  function monthHtml(idx) {
    var s = '<div class="month"><div class="week head">';
    W.forEach(function (w, i) { s += '<div class="' + headClass(i) + '">' + w + '</div>'; });
    s += '</div>';
    weeks(idx).forEach(function (r) {
      s += '<div class="week">';
      r.forEach(function (c) {
        s += c ? '<div class="' + c.cls + '"><span class="n">' + c.d + '</span>' +
          (c.name ? '<span class="h">' + c.name + '</span>' : '') + '</div>' : '<div></div>';
      });
      s += '</div>';
    });
    return s + '</div>';
  }
  function miniHtml(idx) {
    var s = '<div class="mini"><h2>' + Math.floor(idx / 12) + '年 ' + (idx % 12 + 1) + '月</h2><table><tr>';
    W.forEach(function (w, i) { s += '<th class="' + headClass(i) + '">' + w + '</th>'; });
    s += '</tr>';
    weeks(idx).forEach(function (r) {
      s += '<tr>';
      r.forEach(function (c) { s += c ? '<td class="' + c.cls + '">' + c.d + '</td>' : '<td></td>'; });
      s += '</tr>';
    });
    return s + '</table></div>';
  }

  function paint() {
    var root = document.documentElement, c = COLORS[shown % 12], dark = root.className === 'dark';
    // 暗い表示では同じ色を暗く落とす
    if (dark) c = 'rgb(' + [1, 3, 5].map(function (i) { return Math.round(parseInt(c.substr(i, 2), 16) * 0.42); }).join(',') + ')';
    root.style.setProperty('--panel', c);
    if (dark) root.style.removeProperty('--today'); else root.style.setProperty('--today', c);
  }

  function render() {
    paint();
    place(0, false);
    strip.innerHTML = monthHtml(shown - 1) + monthHtml(shown) + monthHtml(shown + 1);
    $('title').innerHTML = Math.floor(shown / 12) + '年<b>' + (shown % 12 + 1) + '</b>月';
    $('next').innerHTML = miniHtml(shown + 1);
    $('cal').className = shown === thisMonth ? '' : 'away';
    $('prev').disabled = shown <= MIN;
    $('fwd').disabled = shown >= MAX;
  }

  function place(px, animate) {
    var t = animate ? 'transform .28s ease-out' : 'none';
    var v = 'translate3d(' + px + 'px,0,0)';
    strip.style.webkitTransition = animate ? '-webkit-' + t : t;
    strip.style.transition = t;
    strip.style.webkitTransform = v;
    strip.style.transform = v;
  }
  function allowed(dir) { return shown + dir >= MIN && shown + dir <= MAX; }
  // dir: 1=次の月, -1=前の月, 0=元の位置へ戻す
  function slide(dir) {
    if (finish) finish();
    if (!allowed(dir)) dir = 0;
    place(-dir * view.clientWidth, true);
    var timer = setTimeout(done, 300);
    function done() {
      clearTimeout(timer);
      finish = null;
      shown += dir;
      if (dir) render(); else place(0, false);
    }
    finish = done;
    keepAlive();
  }
  function goHome() {
    if (finish) finish();
    shown = thisMonth;
    render();
  }
  function keepAlive() {
    clearTimeout(returnTimer);
    returnTimer = setTimeout(goHome, RETURN_MS);
  }

  var start = null, cal = $('cal');
  function down(x, y) {
    if (finish) finish();
    start = { x: x, y: y, t: Date.now(), dx: 0 };
  }
  function move(x) {
    if (!start) return;
    start.dx = x - start.x;
    place(allowed(start.dx < 0 ? 1 : -1) ? start.dx : start.dx / 4, false);
  }
  function up() {
    if (!start) return;
    var dx = start.dx, fast = Math.abs(dx) / Math.max(1, Date.now() - start.t) > 0.4;
    start = null;
    if (!dx) return;
    slide(Math.abs(dx) > view.clientWidth / 4 || (fast && Math.abs(dx) > 20) ? (dx < 0 ? 1 : -1) : 0);
  }
  cal.addEventListener('touchstart', function (e) {
    if (e.touches.length === 1) down(e.touches[0].clientX, e.touches[0].clientY); else up();
  }, { passive: true });
  cal.addEventListener('touchmove', function (e) { move(e.touches[0].clientX); }, { passive: true });
  cal.addEventListener('touchend', up);
  cal.addEventListener('touchcancel', up);
  // 画面全体のゴム状スクロールを止める
  document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

  $('prev').addEventListener('click', function () { slide(-1); });
  $('fwd').addEventListener('click', function () { slide(1); });
  $('back').addEventListener('click', goHome);

  function theme(dark) { document.documentElement.className = dark ? 'dark' : ''; }
  try { theme(localStorage.getItem('dark') === '1'); } catch (e) {}
  $('clock').addEventListener('click', function () {
    var dark = document.documentElement.className !== 'dark';
    theme(dark);
    paint();
    try { localStorage.setItem('dark', dark ? '1' : '0'); } catch (e) {}
  });

  function tick() {
    var n = new Date(), t = two(n.getHours()) + two(n.getMinutes()), i;
    for (i = 0; i < 4; i++) if (digits[i].textContent !== t.charAt(i)) digits[i].textContent = t.charAt(i);
    $('sec').firstChild.style.width = (n.getSeconds() / 59 * 100) + '%';
    var k = n.toDateString();
    if (k !== dayKey) {                  // 起動時と、日付が変わったとき
      dayKey = k;
      var follow = shown === thisMonth;
      today = n; thisMonth = monthOf(n);
      if (follow) shown = thisMonth;
      var name = holiday(n.getFullYear(), n.getMonth() + 1, n.getDate());
      $('date').textContent = (n.getMonth() + 1) + '月' + n.getDate() + '日（' + W[n.getDay()] + '）';
      $('sub').innerHTML = n.getFullYear() + '年・令和' + (n.getFullYear() - 2018) + '年' + (name ? '<em>' + name + '</em>' : '');
      if (finish) finish();
      render();
    }
  }
  function loop() { tick(); setTimeout(loop, 1000 - Date.now() % 1000 + 5); }
  loop();
  document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')['catch'](function () {});
})();
