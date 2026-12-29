/* 日本の祝日（2022年以降の現行法）。春分・秋分は計算式による推定で、正式には前年2月に官報で確定する。
   古い iPad（iOS 12）で動かすため ES5 で書く。 */
(function (root) {
  var cache = {};
  function key(m, d) { return m * 100 + d; }
  function nthMonday(y, m, n) {
    var first = new Date(y, m - 1, 1).getDay();
    return 1 + ((8 - first) % 7) + (n - 1) * 7;
  }
  function equinox(y, base) {
    return Math.floor(base + 0.242194 * (y - 1980)) - Math.floor((y - 1980) / 4);
  }
  function build(y) {
    var h = {};
    h[key(1, 1)] = '元日';
    h[key(1, nthMonday(y, 1, 2))] = '成人の日';
    h[key(2, 11)] = '建国記念の日';
    h[key(2, 23)] = '天皇誕生日';
    h[key(3, equinox(y, 20.8431))] = '春分の日';
    h[key(4, 29)] = '昭和の日';
    h[key(5, 3)] = '憲法記念日';
    h[key(5, 4)] = 'みどりの日';
    h[key(5, 5)] = 'こどもの日';
    h[key(7, nthMonday(y, 7, 3))] = '海の日';
    h[key(8, 11)] = '山の日';
    h[key(9, nthMonday(y, 9, 3))] = '敬老の日';
    h[key(9, equinox(y, 23.2488))] = '秋分の日';
    h[key(10, nthMonday(y, 10, 2))] = 'スポーツの日';
    h[key(11, 3)] = '文化の日';
    h[key(11, 23)] = '勤労感謝の日';
    var extra = {}, k, d, t;
    // 日曜と重なったら、その後の最初の祝日でない日が振替休日
    for (k in h) {
      d = new Date(y, Math.floor(k / 100) - 1, k % 100);
      if (d.getDay() !== 0) continue;
      do { d.setDate(d.getDate() + 1); t = key(d.getMonth() + 1, d.getDate()); } while (h[t]);
      extra[t] = '振替休日';
    }
    // 祝日に挟まれた平日は国民の休日
    for (k in h) {
      d = new Date(y, Math.floor(k / 100) - 1, +(k % 100) + 1);
      t = key(d.getMonth() + 1, d.getDate());
      if (h[t] || extra[t] || d.getDay() === 0) continue;
      d.setDate(d.getDate() + 1);
      if (h[key(d.getMonth() + 1, d.getDate())]) extra[t] = '国民の休日';
    }
    for (k in extra) h[k] = extra[k];
    return h;
  }
  // m は 1〜12。祝日でなければ空文字
  function holiday(y, m, d) {
    if (!cache[y]) cache[y] = build(y);
    return cache[y][key(m, d)] || '';
  }
  root.holiday = holiday;
  if (typeof module !== 'undefined') module.exports = holiday;
})(this);
