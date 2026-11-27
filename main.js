// Intro curtain, header, scroll reveals, lab tabs, contact form.
document.addEventListener('DOMContentLoaded', () => {
    const root = document.documentElement;

    // --- Intro: pop -> stamp -> red flood -> lift ---
    const intro = document.getElementById('intro');
    const ready = () => root.classList.add('is-ready');
    if (root.classList.contains('no-intro')) {
        ready();
    } else {
        const timers = [];
        const at = (ms, fn) => timers.push(setTimeout(fn, ms));
        const finish = () => {
            timers.forEach(clearTimeout);
            intro.classList.add('is-lift');
            setTimeout(() => { intro.remove(); }, 900);
            ready();
            try { sessionStorage.setItem('introSeen', '1'); } catch (e) {}
        };
        at(50, () => intro.classList.add('is-pop'));
        at(900, () => intro.classList.add('is-stamp'));
        at(1700, () => intro.classList.add('is-flood'));
        at(2500, finish);
        document.getElementById('intro-skip').addEventListener('click', finish);
    }

    // --- Live Bengaluru IST telemetry clock ---
    const blrClock = document.getElementById('live-blr-clock');
    if (blrClock) {
        const tickClock = () => {
            try {
                const timeStr = new Intl.DateTimeFormat('en-IN', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: false
                }).format(new Date());
                blrClock.textContent = `IST ${timeStr}`;
            } catch (e) {
                blrClock.textContent = 'IST UTC+05:30';
            }
        };
        tickClock();
        setInterval(tickClock, 1000);
    }

    // --- Mobile menu ---
    const burger = document.getElementById('burger');
    const nav = document.getElementById('nav');
    const setMenu = open => {
        nav.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', open);
        burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

    // --- Scroll reveals + active nav link ---
    const revealObs = new IntersectionObserver(entries => entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); revealObs.unobserve(en.target); }
    }), { rootMargin: '0px 0px -4% 0px', threshold: 0.05 });
    document.querySelectorAll('[data-reveal]').forEach(el => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.96) el.classList.add('is-in');
        else revealObs.observe(el);
    });

    const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
    const spy = new IntersectionObserver(entries => entries.forEach(en => {
        if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.hash === '#' + en.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id], footer[id]').forEach(s => spy.observe(s));

    // --- Interactive Engineering Field Notepad (Story section) ---
    const noteArea = document.getElementById('notepad-area');
    const noteMeta = document.getElementById('notepad-meta');
    const noteReset = document.getElementById('notepad-reset');
    const noteTabs = [...document.querySelectorAll('.np-tab')];
    if (noteArea) {
        const defaults = {
            now: [
                '[LOG 2026 // DSU AEROSPACE — SEM 01]',
                '• Studying: Engineering Mechanics, Calculus & CAD Drafting',
                '• Testing: OpenRocket stability (caliber 1.4–2.1) & Ansys flow',
                '• Building: Altitude-adaptive MHD rocket nozzle (MCVN-1)',
                '• Next up: High-power model rocketry & CFD boundary layers',
                '→ Click anywhere on this lined sheet to type your own notes!'
            ].join('\n'),
            math: [
                '[POCKET FORMULAS I CODE WITH]',
                '• Area–Mach: (A/A*)² = (1/M²)[(2/(γ+1))(1 + (γ-1)M²/2)]^((γ+1)/(γ-1))',
                '• Thrust Coeff: C_F = √[(2γ²/(γ-1))(2/(γ+1))^((γ+1)/(γ-1))(1-(p_e/p_0)^((γ-1)/γ))] + (p_e-p_a)A_e/(p_0 A*)',
                '• Magnetic Skirt Pressure: P_mag = B² / (2μ₀)   |   f_L = J × B',
                '• Thin-Airfoil Lift Slope: C_L ≈ C_L0 + 2π·α   (pre-stall α < 15°)',
                '• Dynamic Pressure: q = ½·ρ·V²   |   Re = ρ·V·c / μ'
            ].join('\n'),
            scratch: [
                '[VISITOR / LAB SCRATCHPAD — TYPE ANYTHING HERE]',
                '• Try jotting down a flight parameter, question, or idea...',
                '• Everything you type on any tab auto-saves in your browser.',
                ''
            ].join('\n')
        };
        const labels = {
            now: 'PAGE 01 · CURRENT LAB LOG (EDITABLE — AUTO-SAVES)',
            math: 'PAGE 02 · GOVERNING EQUATIONS (EDITABLE — AUTO-SAVES)',
            scratch: 'PAGE 03 · OPEN SCRATCHPAD (TYPE HERE — AUTO-SAVES)'
        };
        let activeKey = 'now';
        const keyFor = k => `dhruv_notepad_${k}`;
        const loadNote = k => {
            activeKey = k;
            noteTabs.forEach(t => t.classList.toggle('is-active', t.dataset.note === k));
            let saved = null;
            try { saved = localStorage.getItem(keyFor(k)); } catch (e) {}
            noteArea.value = saved !== null ? saved : defaults[k];
            if (noteMeta) noteMeta.textContent = labels[k];
        };
        noteTabs.forEach(t => t.addEventListener('click', () => loadNote(t.dataset.note)));
        noteArea.addEventListener('input', () => {
            try { localStorage.setItem(keyFor(activeKey), noteArea.value); } catch (e) {}
            if (noteMeta) noteMeta.textContent = 'SAVED TO BROWSER ✓';
        });
        if (noteReset) {
            noteReset.addEventListener('click', () => {
                try { localStorage.removeItem(keyFor(activeKey)); } catch (e) {}
                loadNote(activeKey);
            });
        }
        loadNote('now');
    }

    // --- Lab tabs (roving tabindex, arrow keys) ---
    const tabs = [...document.querySelectorAll('.tab')];
    const showLab = (name, focus) => {
        tabs.forEach(t => {
            const on = t.dataset.lab === name;
            t.setAttribute('aria-selected', on);
            t.tabIndex = on ? 0 : -1;
            document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
            if (on && focus) t.focus();
        });
        // Canvases size themselves from their parent on resize; hidden ones measured 0 wide.
        window.dispatchEvent(new Event('resize'));
    };
    tabs.forEach((t, i) => {
        t.addEventListener('click', () => showLab(t.dataset.lab));
        t.addEventListener('keydown', e => {
            const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (d) showLab(tabs[(i + d + tabs.length) % tabs.length].dataset.lab, true);
        });
    });
    document.querySelectorAll('a[data-lab]').forEach(a => a.addEventListener('click', () => showLab(a.dataset.lab)));

    // --- Contact form: FormSubmit AJAX, mailto fallback ---
    const form = document.getElementById('contact-form');
    const status = document.getElementById('form-status');
    form.addEventListener('submit', async e => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(form));
        const btn = form.querySelector('button');
        btn.disabled = true;
        status.textContent = 'Sending…';
        try {
            const res = await fetch('https://formsubmit.co/ajax/dhr.gupta096@gmail.com', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
                body: JSON.stringify({ ...data, _subject: `Portfolio message from ${data.name}`, _template: 'table', _captcha: 'false' })
            });
            if (!res.ok) throw new Error(res.status);
            status.textContent = `Thanks, ${data.name}! I'll reply to ${data.email} soon.`;
            form.reset();
        } catch (err) {
            const href = `mailto:dhr.gupta096@gmail.com?subject=${encodeURIComponent('Portfolio message from ' + data.name)}&body=${encodeURIComponent(data.message + '\n\n— ' + data.name + ' (' + data.email + ')')}`;
            status.textContent = "Couldn't send from the page. ";
            const a = Object.assign(document.createElement('a'), { href, textContent: 'Email me directly instead →' });
            status.appendChild(a);
        } finally {
            btn.disabled = false;
        }
    });
});
