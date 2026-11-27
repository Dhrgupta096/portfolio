// Lab 02: quasi-1D isentropic de Laval nozzle.
const Nozzle = (() => {
    const G = 1.2;           // gamma for hot combustion gas
    const P0 = 7e6;          // chamber pressure, Pa
    const AC = 4;            // chamber-to-throat area ratio

    // A/A* for a given Mach number
    const areaRatio = M => (1 / M) * Math.pow((2 / (G + 1)) * (1 + (G - 1) / 2 * M * M), (G + 1) / (2 * (G - 1)));

    // Invert A/A* by bisection (areaRatio is monotonic on each branch)
    function machFromArea(ar, supersonic) {
        let lo = supersonic ? 1 : 1e-6, hi = supersonic ? 50 : 1;
        for (let i = 0; i < 80; i++) {
            const mid = (lo + hi) / 2;
            // subsonic: ratio falls as M rises; supersonic: ratio rises with M
            if ((areaRatio(mid) > ar) === supersonic) hi = mid; else lo = mid;
        }
        return (lo + hi) / 2;
    }

    const pRatio = M => Math.pow(1 + (G - 1) / 2 * M * M, -G / (G - 1)); // p/p0

    // ponytail: exponential atmosphere (scale height 7.2 km), fine to ~60 km; swap for US-1976 table if accuracy matters.
    const ambient = km => 101325 * Math.exp(-km / 7.2);

    function solve(eps, km) {
        const Me = machFromArea(eps, true);
        const pe = pRatio(Me) * P0;
        const pa = ambient(km);
        const momentum = Math.sqrt((2 * G * G / (G - 1)) * Math.pow(2 / (G + 1), (G + 1) / (G - 1)) * (1 - Math.pow(pe / P0, (G - 1) / G)));
        const cf = momentum + (pe - pa) / P0 * eps;
        const pr = pe / pa;
        const regime = pr < 0.4 ? 'Separated' : pr < 0.9 ? 'Over-expanded' : pr > 1.1 ? 'Under-expanded' : 'Ideal';
        return { Me, pe, pa, pr, cf, regime };
    }

    return { areaRatio, machFromArea, pRatio, ambient, solve, AC };
})();

if (typeof module !== 'undefined') module.exports = Nozzle;

if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('nozzle-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const $ = id => document.getElementById(id);
    const epsIn = $('nz-eps'), altIn = $('nz-alt');

    // Paper -> ink -> red -> orange ramp by Mach fraction
    const ramp = t => {
        const stops = [[233, 231, 228], [45, 41, 39], [198, 0, 0], [255, 101, 0]];
        const x = Math.min(Math.max(t, 0), 1) * (stops.length - 1), i = Math.min(Math.floor(x), stops.length - 2), f = x - i;
        return `rgb(${stops[i].map((c, k) => Math.round(c + (stops[i + 1][k] - c) * f)).join(',')})`;
    };

    function draw() {
        const eps = +epsIn.value, km = +altIn.value;
        const r = Nozzle.solve(eps, km);
        $('nz-eps-val').textContent = eps;
        $('nz-alt-val').textContent = km + ' km';
        $('nz-me').textContent = r.Me.toFixed(2);
        $('nz-pr').textContent = r.pr < 100 ? r.pr.toFixed(2) : r.pr.toExponential(1);
        $('nz-cf').textContent = r.cf.toFixed(3);
        $('nz-regime').textContent = r.regime;
        $('nz-status').textContent = r.regime;

        const dpr = window.devicePixelRatio || 1;
        const W = canvas.parentElement.clientWidth - 24, H = 350;
        canvas.width = W * dpr; canvas.height = H * dpr;
        canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);

        const cy = H / 2, x0 = 20, len = W * 0.55, throatX = x0 + len * 0.28;
        const rMax = Math.sqrt(Math.max(eps, Nozzle.AC));
        const scale = (H * 0.42) / rMax;
        // Area along x: converging cosine to the throat, then linear-in-radius bell-ish diverging section
        const areaAt = x => {
            if (x <= throatX) { const t = (x - x0) / (throatX - x0); return 1 + (Nozzle.AC - 1) * (1 + Math.cos(Math.PI * t)) / 2; }
            const t = (x - throatX) / (x0 + len - throatX);
            const rr = 1 + (Math.sqrt(eps) - 1) * Math.sin(t * Math.PI / 2);
            return rr * rr;
        };

        // Flow coloured by local Mach
        for (let x = x0; x <= x0 + len; x++) {
            const A = areaAt(x), M = Nozzle.machFromArea(A, x > throatX);
            const h = Math.sqrt(A) * scale;
            ctx.fillStyle = ramp(M / Math.max(r.Me, 1.0001));
            ctx.fillRect(x, cy - h, 1.5, 2 * h);
        }

        // Plume: widens when under-expanded, pinches when over-expanded
        const re = Math.sqrt(eps) * scale, xe = x0 + len, plumeLen = W - xe - 10;
        const spread = Math.min(Math.max(Math.sqrt(r.pr), 0.35), 3);
        const rEnd = Math.min(re * spread, H / 2 - 6);
        const grad = ctx.createLinearGradient(xe, 0, W, 0);
        grad.addColorStop(0, 'rgba(255,101,0,.55)'); grad.addColorStop(1, 'rgba(255,101,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(xe, cy - re);
        ctx.quadraticCurveTo(xe + plumeLen * 0.4, cy - (re + rEnd) / 2 - (spread > 1 ? re * 0.2 : 0), W - 10, cy - rEnd);
        ctx.lineTo(W - 10, cy + rEnd);
        ctx.quadraticCurveTo(xe + plumeLen * 0.4, cy + (re + rEnd) / 2 + (spread > 1 ? re * 0.2 : 0), xe, cy + re);
        ctx.closePath(); ctx.fill();

        // Shock diamonds when the jet is not matched
        if (r.regime !== 'Ideal') {
            ctx.strokeStyle = 'rgba(45,41,39,.55)'; ctx.lineWidth = 1;
            const cell = Math.max(re * 1.2, 30);
            for (let i = 0; i < 4 && xe + (i + 1) * cell < W - 10; i++) {
                const a = xe + i * cell, w = re * (1 - i * 0.18);
                ctx.beginPath();
                ctx.moveTo(a, cy - w); ctx.lineTo(a + cell / 2, cy); ctx.lineTo(a, cy + w);
                ctx.moveTo(a + cell, cy - w * 0.9); ctx.lineTo(a + cell / 2, cy); ctx.lineTo(a + cell, cy + w * 0.9);
                ctx.stroke();
            }
        }

        // Walls
        ctx.strokeStyle = '#2d2927'; ctx.lineWidth = 3;
        [-1, 1].forEach(s => {
            ctx.beginPath();
            for (let x = x0; x <= xe; x += 2) { const y = cy + s * Math.sqrt(areaAt(x)) * scale; x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
            ctx.stroke();
        });

        // Labels
        ctx.fillStyle = '#2d2927'; ctx.font = '11px "Proto Mono", monospace';
        ctx.fillText('THROAT  M = 1', throatX - 40, cy + scale + 22);
        ctx.fillText(`EXIT  M = ${r.Me.toFixed(2)}`, xe - 70, Math.min(cy + re + 18, H - 6));
        ctx.fillText(`p_a = ${(r.pa / 1000).toFixed(r.pa < 1000 ? 2 : 1)} kPa`, W - 130, 16);
    }

    epsIn.addEventListener('input', draw);
    altIn.addEventListener('input', draw);
    window.addEventListener('resize', () => { if (canvas.offsetParent) draw(); });
    draw();
});
