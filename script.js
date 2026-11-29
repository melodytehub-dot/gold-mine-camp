(() => {
  const EMAIL = 'gofish@goldminecamp.com';
  const RATES = { cabinSmall: 150, perPersonGroup: 60, kidPerNight: 30, boatPerDay: 150, petPerTrip: 30 };
  const MAX_GUESTS = 8; // Cabin 4 sleeps up to eight (live accommodations page)

  /* Header: scrolled state and mobile menu */
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('mobile-menu');
  const setMenu = (open) => {
    if (!menu || !toggle) return;
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  };
  if (toggle && menu) {
    toggle.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
    menu.querySelectorAll('.mm-close, a').forEach((el) => el.addEventListener('click', () => setMenu(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  }

  /* Hero slideshow (respects reduced motion) */
  const slides = document.querySelectorAll('.hero-slides .slide');
  if (slides.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let current = 0;
    setInterval(() => {
      slides[current].classList.remove('active');
      current = (current + 1) % slides.length;
      slides[current].classList.add('active');
    }, 6000);
  }

  /* Helpers */
  const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  const parseDate = (v) => (v ? new Date(v + 'T00:00:00') : null);
  const nightsBetween = (a, b) => Math.round((b - a) / 86400000);
  const intVal = (el, min, max) => {
    const n = parseInt(el && el.value, 10);
    if (Number.isNaN(n)) return min;
    return Math.min(max, Math.max(min, n));
  };

  /* Hero search and rates prefill */
  const heroForm = document.getElementById('hero-search-form');
  if (heroForm) {
    heroForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const p = new URLSearchParams();
      const fd = new FormData(heroForm);
      ['checkin', 'checkout', 'adults', 'children'].forEach((k) => {
        const v = fd.get(k);
        if (v) p.set(k, v);
      });
      window.location.href = 'rates.html' + (p.toString() ? '?' + p.toString() : '') + '#estimate';
    });
  }

  /* Booking estimate */
  const est = document.getElementById('estimate-form');
  if (est) {
    const q = (id) => document.getElementById(id);
    const params = new URLSearchParams(window.location.search);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const iso = (d) => d.toISOString().slice(0, 10);
    q('est-checkin').min = iso(today);
    q('est-checkout').min = iso(new Date(today.getTime() + 86400000));
    if (params.get('checkin')) q('est-checkin').value = params.get('checkin');
    if (params.get('checkout')) q('est-checkout').value = params.get('checkout');
    if (params.get('adults')) q('est-adults').value = params.get('adults');
    if (params.get('children')) q('est-children').value = params.get('children');

    const compute = () => {
      const errEl = q('est-error');
      const adults = intVal(q('est-adults'), 1, MAX_GUESTS);
      const children = intVal(q('est-children'), 0, MAX_GUESTS);
      const boatDays = intVal(q('est-boat'), 0, 30);
      const pet = q('est-pet').checked;
      const ci = parseDate(q('est-checkin').value);
      const co = parseDate(q('est-checkout').value);
      let message = '';
      let nights = 0;
      if (!ci || !co) message = 'Choose a check-in and check-out date to see an estimate.';
      else {
        nights = nightsBetween(ci, co);
        if (nights < 1) message = 'Check-out must be at least one night after check-in.';
      }
      if (!message && adults + children > MAX_GUESTS) message = 'The largest cabin sleeps eight. Call Leif for groups of more than eight.';
      if (!message && adults < 1) message = 'At least one adult is required.';
      errEl.textContent = message;

      const people = adults + children;
      const perNight = people <= 2 ? RATES.cabinSmall : adults * RATES.perPersonGroup + children * RATES.kidPerNight;
      const cabinTotal = message ? 0 : perNight * nights;
      const boatTotal = message ? 0 : boatDays * RATES.boatPerDay;
      const petTotal = message ? 0 : (pet ? RATES.petPerTrip : 0);
      const total = cabinTotal + boatTotal + petTotal;

      q('sum-nights').textContent = message ? '--' : String(nights);
      q('sum-people').textContent = people + (people === 1 ? ' person' : ' people') + (children ? ' (' + children + ' under 18)' : '');
      q('sum-rate').textContent = message ? '--' : (people <= 2 ? money(RATES.cabinSmall) + ' per night' : money(perNight) + ' per night');
      q('sum-cabin').textContent = message ? '--' : money(cabinTotal);
      q('sum-boat').textContent = message ? '--' : (boatDays ? boatDays + ' day' + (boatDays > 1 ? 's' : '') + ' at ' + money(RATES.boatPerDay) + ': ' + money(boatTotal) : 'None');
      q('sum-pet').textContent = message ? '--' : (pet ? money(petTotal) : 'None');
      q('sum-total').textContent = message ? '--' : money(total);
      return { message, ci, co, nights, adults, children, boatDays, pet, total, cabinTotal, boatTotal, petTotal, perNight };
    };

    est.addEventListener('input', compute);
    est.addEventListener('change', compute);
    compute();

    q('request-stay').addEventListener('click', () => {
      const s = compute();
      const status = q('est-status');
      if (s.message) { status.textContent = 'Fix the highlighted fields before sending a request.'; return; }
      const fmt = (d) => d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
      const lines = [
        'Stay request from the Gold Mine Camp website',
        '',
        'Check-in: ' + fmt(s.ci),
        'Check-out: ' + fmt(s.co) + ' (' + s.nights + (s.nights === 1 ? ' night' : ' nights') + ')',
        'Adults: ' + s.adults,
        'Children under 18: ' + s.children,
        'Fishing boat days (20 h.p.): ' + s.boatDays,
        'Bringing a pet: ' + (s.pet ? 'Yes' : 'No'),
        '',
        'Website estimate: ' + money(s.total) + ' (cabin ' + money(s.cabinTotal) + ', boat ' + money(s.boatTotal) + ', pet ' + money(s.petTotal) + ')',
        'This is an estimate only. Please confirm availability and the final total.',
        '',
        'Name:',
        'Phone:',
        'Cabin preference or other requests:'
      ];
      const subject = 'Stay request: ' + fmt(s.ci) + ' to ' + fmt(s.co);
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
      status.textContent = 'Your email app should open with this request. If it does not, call 218.780.9975.';
    });
  }

  /* Contact form: builds an email from the form fields */
  const contact = document.getElementById('contact-form');
  if (contact) {
    const topic = document.getElementById('c-topic');
    const pre = new URLSearchParams(window.location.search).get('topic');
    if (pre && topic) {
      const opt = Array.from(topic.options).find((o) => o.value === pre);
      if (opt) topic.value = pre;
    }
    contact.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = ['c-name', 'c-email', 'c-message'];
      let ok = true;
      fields.forEach((id) => {
        const el = document.getElementById(id);
        const bad = !el.value.trim() || (el.type === 'email' && !el.checkValidity());
        el.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) ok = false;
      });
      const status = document.getElementById('contact-status');
      if (!ok) { status.textContent = 'Enter your name, a valid email address, and a message.'; return; }
      const name = document.getElementById('c-name').value.trim();
      const email = document.getElementById('c-email').value.trim();
      const phone = document.getElementById('c-phone').value.trim();
      const subject = 'Website message: ' + topic.options[topic.selectedIndex].text;
      const body = [
        document.getElementById('c-message').value.trim(),
        '',
        'Name: ' + name,
        'Email: ' + email,
        'Phone: ' + (phone || 'Not given'),
      ].join('\n');
      window.location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.textContent = 'Your email app should open with this message. If it does not, call 218.780.9975.';
    });
  }
})();
