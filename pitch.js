// Détection de hauteur YIN (de Cheveigné & Kawahara) avec interpolation parabolique.
// Plage utile : ~60 Hz (Do grave en accordage descendu) à ~1000 Hz.
(function (root) {
  function detectPitch(buf, sr, opts) {
    opts = opts || {};
    const fMin = opts.fMin || 60, fMax = opts.fMax || 1000, thr = opts.threshold || 0.12;
    const N = buf.length;
    let rms = 0;
    for (let i = 0; i < N; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / N);
    if (rms < (opts.minRms || 0.008)) return { freq: -1, clarity: 0, rms };

    const tauMin = Math.max(2, Math.floor(sr / fMax));
    const tauMax = Math.min(Math.floor(N / 2), Math.ceil(sr / fMin));
    const W = N - tauMax;
    const d = new Float32Array(tauMax + 1);
    for (let tau = 1; tau <= tauMax; tau++) {
      let s = 0;
      for (let i = 0; i < W; i++) { const x = buf[i] - buf[i + tau]; s += x * x; }
      d[tau] = s;
    }
    // Différence moyenne cumulée normalisée
    const c = new Float32Array(tauMax + 1);
    c[0] = 1; let run = 0;
    for (let tau = 1; tau <= tauMax; tau++) { run += d[tau]; c[tau] = run ? d[tau] * tau / run : 1; }

    let tau = -1;
    for (let t = tauMin; t <= tauMax; t++) {
      if (c[t] < thr) { while (t + 1 <= tauMax && c[t + 1] < c[t]) t++; tau = t; break; }
    }
    if (tau < 0) { // pas sous le seuil : minimum global, si assez net
      let best = tauMin;
      for (let t = tauMin; t <= tauMax; t++) if (c[t] < c[best]) best = t;
      if (c[best] > 0.3) return { freq: -1, clarity: 1 - c[best], rms };
      tau = best;
    }
    let better = tau;
    if (tau > 1 && tau < tauMax) {
      const a = c[tau - 1], b = c[tau], g = c[tau + 1], den = a - 2 * b + g;
      if (den) better = tau + (a - g) / (2 * den);
    }
    return { freq: sr / better, clarity: 1 - c[tau], rms };
  }
  root.detectPitch = detectPitch;
  if (typeof module !== 'undefined') module.exports = { detectPitch };
})(typeof self !== 'undefined' ? self : this);
