// Altin/Gumus gun ici analiz: 1s/2s/4s mumlar, AL/SAT/BEKLE + giris/stop/hedef seviyeleri
function ema(x, per) { var k = 2 / (per + 1), o = [x[0]]; for (var i = 1; i < x.length; i++) o.push(x[i] * k + o[i - 1] * (1 - k)); return o; }
function rsiSeri(c) {
  var n = c.length, out = []; for (var i = 0; i < n; i++) out.push(50);
  if (n < 16) return out;
  var ag = 0, al = 0, d;
  for (var i = 1; i < 15; i++) { d = c[i] - c[i - 1]; if (d > 0) ag += d; else al -= d; }
  ag /= 14; al /= 14; out[14] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  for (var i = 15; i < n; i++) {
    d = c[i] - c[i - 1];
    ag = (ag * 13 + Math.max(d, 0)) / 14; al = (al * 13 + Math.max(-d, 0)) / 14;
    out[i] = al === 0 ? 100 : 100 - 100 / (1 + ag / al);
  }
  return out;
}
function atrSeri(b) {
  var n = b.length, tr = [], out = [];
  for (var i = 0; i < n; i++) {
    var t = b[i].h - b[i].l;
    if (i > 0) t = Math.max(t, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c));
    tr.push(t);
  }
  var a = 0; for (var i = 0; i < n; i++) {
    if (i < 14) { a += tr[i]; out.push(a / (i + 1)); }
    else { a = out[i - 1] * 13 / 14 + tr[i] / 14; out.push(a); if (i === 14) {} }
  }
  return out;
}
function mnA(a, s, e) { var m = Infinity; for (var i = Math.max(0, s); i < e; i++) if (a[i] < m) m = a[i]; return m; }
function mxA(a, s, e) { var m = -Infinity; for (var i = Math.max(0, s); i < e; i++) if (a[i] > m) m = a[i]; return m; }

// 1 saatlik mumlari k saatlik mumlara birlestir (UTC'ye hizali dilimler)
function birlestir(bars, k) {
  if (k === 1) return bars.slice();
  var out = [], cur = null, key = -1;
  for (var i = 0; i < bars.length; i++) {
    var b = bars[i], kk = Math.floor(b.t / (3600 * k));
    if (kk !== key) { if (cur) out.push(cur); cur = { t: kk * 3600 * k, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v }; key = kk; }
    else { cur.h = Math.max(cur.h, b.h); cur.l = Math.min(cur.l, b.l); cur.c = b.c; cur.v += b.v; }
  }
  if (cur) out.push(cur);
  return out;
}
function seriCikar(js) {
  try {
    var r = js.chart.result[0], ts = r.timestamp, q = r.indicators.quote[0], out = [];
    for (var i = 0; i < ts.length; i++) {
      if (q.open[i] == null || q.high[i] == null || q.low[i] == null || q.close[i] == null) continue;
      out.push({ t: ts[i], o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume[i] || 0 });
    }
    return out;
  } catch (e) { return null; }
}
// Gram = ons * USDTRY / 31.1035 (kur: ayni ya da onceki zamanin kapanisi)
function gramYap(ons, fx, bol) {
  var out = [], j = 0, last = null;
  for (var i = 0; i < ons.length; i++) {
    while (j < fx.length && fx[j].t <= ons[i].t) { last = fx[j].c; j++; }
    if (last == null) continue;
    var m = last / bol;
    out.push({ t: ons[i].t, o: ons[i].o * m, h: ons[i].h * m, l: ons[i].l * m, c: ons[i].c * m, v: ons[i].v });
  }
  return out;
}
function pivotlar(b, n) {
  var lo = [], hi = [], w = 3;
  for (var i = Math.max(w, n - 80); i < n - w; i++) {
    var ok1 = true, ok2 = true;
    for (var j = 1; j <= w; j++) {
      if (!(b[i].l < b[i - j].l && b[i].l < b[i + j].l)) ok1 = false;
      if (!(b[i].h > b[i - j].h && b[i].h > b[i + j].h)) ok2 = false;
    }
    if (ok1) lo.push(b[i].l); if (ok2) hi.push(b[i].h);
  }
  return { lo: lo, hi: hi };
}

// bars: tamamlanmis mumlar; canli: anlik fiyat
function analiz(bars, canli) {
  var n = bars.length;
  if (n < 60) return null;
  var i = n - 1, c = [], l = [], h = [], o = [];
  for (var k = 0; k < n; k++) { c.push(bars[k].c); l.push(bars[k].l); h.push(bars[k].h); o.push(bars[k].o); }
  var e9 = ema(c, 9), e20 = ema(c, 20), e50 = ema(c, 50), rsi = rsiSeri(c), atr = atrSeri(bars);
  var e12 = ema(c, 12), e26 = ema(c, 26), macd = [], hist, sg;
  for (var k = 0; k < n; k++) macd.push(e12[k] - e26[k]);
  sg = ema(macd, 9); hist = []; for (var k = 0; k < n; k++) hist.push(macd[k] - sg[k]);
  var a = atr[i], px = canli != null ? canli : c[i];
  var yukari = e20[i] > e50[i] && c[i] > e50[i], asagi = e20[i] < e50[i] && c[i] < e50[i];
  var rsiMin = mnA(rsi, i - 9, i + 1), rsiMax = mxA(rsi, i - 9, i + 1);
  var dokunAlt = false, dokunUst = false;
  for (var j = 0; j < 3; j++) { if (l[i - j] <= e20[i - j]) dokunAlt = true; if (h[i - j] >= e20[i - j]) dokunUst = true; }
  var yesil = c[i] > o[i], kirmizi = c[i] < o[i];
  var sinyal = "BEKLE", kurulum = "";
  if (yukari && dokunAlt && c[i] > e20[i] && yesil && rsi[i] >= 42 && rsi[i] <= 68 && hist[i] > hist[i - 1]) { sinyal = "AL"; kurulum = "Yukari trendde EMA20'ye geri cekilme, yukari donus"; }
  else if (rsiMin < 25 && rsi[i] > rsiMin + 5 && rsi[i] < 55 && hist[i] > hist[i - 1] && c[i] > e9[i] && yesil) { sinyal = "AL"; kurulum = "Asiri satimdan (RSI<25) donus - trende karsi, daha riskli"; }
  else if (asagi && dokunUst && c[i] < e20[i] && kirmizi && rsi[i] >= 32 && rsi[i] <= 58 && hist[i] < hist[i - 1]) { sinyal = "SAT"; kurulum = "Asagi trendde EMA20'ye yukselis, asagi donus"; }
  else if (rsiMax > 75 && rsi[i] < rsiMax - 5 && rsi[i] > 45 && hist[i] < hist[i - 1] && c[i] < e9[i] && kirmizi) { sinyal = "SAT"; kurulum = "Asiri alimdan (RSI>75) donus - trende karsi, daha riskli"; }
  var pv = pivotlar(bars, n), destek = null, direnc = null;
  for (var k = 0; k < pv.lo.length; k++) if (pv.lo[k] < px && (destek === null || pv.lo[k] > destek)) destek = pv.lo[k];
  for (var k = 0; k < pv.hi.length; k++) if (pv.hi[k] > px && (direnc === null || pv.hi[k] < direnc)) direnc = pv.hi[k];
  if (destek === null) destek = mnA(l, i - 19, i + 1);
  if (direnc === null) direnc = mxA(h, i - 19, i + 1);
  var seviye = null;
  if (sinyal === "AL") {
    var sr = Math.min(mnA(l, i - 5, i + 1) - 0.2 * a, px - 1.0 * a), st = Math.max(sr, px - 2.5 * a), risk = px - st;
    seviye = { yon: "AL", giris: px, stop: st, hedef1: px + risk, hedef2: px + 2 * risk, risk: risk };
  } else if (sinyal === "SAT") {
    var sr2 = Math.max(mxA(h, i - 5, i + 1) + 0.2 * a, px + 1.0 * a), st2 = Math.min(sr2, px + 2.5 * a), risk2 = st2 - px;
    seviye = { yon: "SAT", giris: px, stop: st2, hedef1: px - risk2, hedef2: px - 2 * risk2, risk: risk2 };
  }
  var bolge = yukari ? { yon: "AL bolgesi", alt: e20[i] - 0.25 * a, ust: e20[i] + 0.25 * a } :
              asagi ? { yon: "SAT bolgesi", alt: e20[i] - 0.25 * a, ust: e20[i] + 0.25 * a } : null;
  return { fiyat: px, sinyal: sinyal, kurulum: kurulum, trend: yukari ? "YUKARI" : asagi ? "ASAGI" : "YATAY",
    rsi: rsi[i], atr: a, ema20: e20[i], ema50: e50[i], destek: destek, direnc: direnc, seviye: seviye, bolge: bolge,
    mumZamani: bars[i].t };
}
// ham 1s mumlari -> k saatlik analiz (son mum tamamlanmadiysa atilir)
function tfAnaliz(ham, k, simdi) {
  var b = birlestir(ham, k), canli = ham.length ? ham[ham.length - 1].c : null;
  if (b.length && b[b.length - 1].t + 3600 * k > simdi) b.pop();
  return analiz(b, canli);
}
if (typeof module !== "undefined") module.exports = { analiz: analiz, tfAnaliz: tfAnaliz, birlestir: birlestir, seriCikar: seriCikar, gramYap: gramYap };
