/* =========================================================
   script.js — Project 3: Interactive Web Elements
   Every feature here follows the IPO loop:
     INPUT   -> the user does something (click)
     PROCESS -> JavaScript checks/updates the state
     OUTPUT  -> the DOM visibly changes
   ========================================================= */

/* ---------------------------------------------------------
   FEATURE 1: Dark Mode Toggle
   Input:   user clicks the moon/sun button
   Process: flip a boolean state, save it so it's remembered
   Output:  toggle a class on <body>, update the button icon
   --------------------------------------------------------- */
const themeToggle = document.querySelector('.js-theme-toggle');
const body = document.body;

// Reusable function: keeps the icon in sync with the current state.
// Uses textContent (not innerHTML) — the safe way to update text.
function updateThemeIcon() {
  const isDark = body.classList.contains('is-dark-mode');
  themeToggle.textContent = isDark ? '☀️' : '🌙';
  themeToggle.setAttribute(
    'aria-label',
    isDark ? 'Switch to light mode' : 'Switch to dark mode'
  );
}

// On page load: check if the user chose light mode last time.
// The site defaults to dark mode; only an explicit "light" choice turns it off.
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'light') {
  body.classList.remove('is-dark-mode');
} else {
  body.classList.add('is-dark-mode');
}
updateThemeIcon();

// The actual event listener: this is the "nerve" that wires the button up.
themeToggle.addEventListener('click', () => {
  body.classList.toggle('is-dark-mode');
  const isDark = body.classList.contains('is-dark-mode');
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  updateThemeIcon();
});

/* ---------------------------------------------------------
   FEATURE 2: Auto-close mobile menu after clicking a link
   Input:   user taps a nav link inside the open mobile menu
   Process: find the hidden checkbox that controls the menu
   Output:  uncheck it, which closes the dropdown (pure DOM state)
   --------------------------------------------------------- */
const navToggle = document.getElementById('nav-toggle');
const navLinks = document.querySelectorAll('.js-nav-link');

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    navToggle.checked = false;
  });
});

/* ---------------------------------------------------------
   FEATURE 3: Dynamic footer year
   Input:   page load (a system trigger, not a user click)
   Process: ask the browser what today's year is
   Output:  write it into the footer with textContent
   --------------------------------------------------------- */
const yearEl = document.querySelector('.js-year');
const currentYear = new Date().getFullYear();
yearEl.textContent = currentYear;

/* ---------------------------------------------------------
   FEATURE 4: Contact form validation
   Input:   user submits the contact form
   Process: check each field's value against simple rules
   Output:  show/hide error messages, or a success message
   --------------------------------------------------------- */
const contactForm = document.querySelector('.js-contact-form');
const formSuccess = document.querySelector('.js-form-success');
const formSubmitBtn = document.querySelector('.js-form-submit');

// ⚠️ Replace this with YOUR real Formspree endpoint (from Step 2 above).
// It looks like: https://formspree.io/f/xxxxxxxx
const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xwvgavpk';

// Each rule returns true when the field is VALID.
const validators = {
  name: (value) => value.trim().length > 0,
  email: (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()),
  message: (value) => value.trim().length >= 10,
};

function validateField(field) {
  const rule = validators[field.name];
  if (!rule) {
    return true;
  }

  const isValid = rule(field.value);
  const errorEl = document.getElementById(`${field.name}-error`);

  field.classList.toggle('is-invalid', !isValid);

  if (errorEl) {
    errorEl.textContent = isValid ? '' : field.dataset.error;
  }

  return isValid;
}

if (contactForm) {
  const fields = contactForm.querySelectorAll('.js-field');

  // Validate as the user types/leaves a field — instant feedback,
  // not just on submit.
  fields.forEach((field) => {
    field.addEventListener('blur', () => validateField(field));
    field.addEventListener('input', () => {
      if (field.classList.contains('is-invalid')) {
        validateField(field);
      }
    });
  });

  contactForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    let allValid = true;
    fields.forEach((field) => {
      if (!validateField(field)) {
        allValid = false;
      }
    });

    if (!allValid) {
      formSuccess.textContent = '';
      return;
    }

    // Show a loading state while we wait for Formspree to respond.
    formSubmitBtn.disabled = true;
    formSubmitBtn.textContent = 'Sending...';
    formSuccess.textContent = '';

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(contactForm),
      });

      if (response.ok) {
        formSuccess.textContent =
          "Thanks! Your message was sent — I'll get back to you soon.";
        contactForm.reset();
        fields.forEach((field) => field.classList.remove('is-invalid'));
        if (!prefersReducedMotion) {
          launchConfetti();
        }
      } else {
        formSuccess.textContent =
          'Something went wrong sending that. Please try again or email me directly.';
      }
    } catch (error) {
      formSuccess.textContent =
        'Network error — please check your connection and try again.';
    } finally {
      formSubmitBtn.disabled = false;
      formSubmitBtn.textContent = 'Send message';
    }
  });
}

/* ---------------------------------------------------------
   FEATURE 5: Scroll-reveal animation (with staggered 3D entrance)
   Input:   the page scrolls, an element enters the viewport
   Process: an IntersectionObserver watches every .reveal element;
            each element gets a small delay based on its position
            among its siblings, so groups (like project cards)
            cascade in one after another instead of popping in
            all at once
   Output:  add .is-visible, which the CSS transitions in (3D)
   --------------------------------------------------------- */
const revealEls = document.querySelectorAll('.reveal');
const prefersReducedMotion = window.matchMedia(
  '(prefers-reduced-motion: reduce)'
).matches;

// Stagger: find each element's position among its "reveal" siblings
// (capped at 6 steps so a long list doesn't take forever to finish).
revealEls.forEach((el) => {
  const siblings = Array.from(el.parentElement.children).filter((child) =>
    child.classList.contains('reveal')
  );
  const position = siblings.indexOf(el);
  el.style.transitionDelay = `${Math.min(position, 6) * 70}ms`;
});

if (prefersReducedMotion) {
  // Skip the animation entirely — just show everything immediately.
  revealEls.forEach((el) => el.classList.add('is-visible'));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target); // only animate once
        }
      });
    },
    { threshold: 0.15 }
  );

  revealEls.forEach((el) => revealObserver.observe(el));
}

/* ---------------------------------------------------------
   FEATURE 6: Add a new skill dynamically
   Input:   user types a skill and clicks "Add" (or presses Enter)
   Process: read the input value, build a brand-new DOM node
   Output:  insert that node into the page with appendChild()
   --------------------------------------------------------- */
const skillInput = document.querySelector('.js-skill-input');
const addSkillBtn = document.querySelector('.js-add-skill');
const skillsList = document.querySelector('.js-skills-list');

function addSkill() {
  const value = skillInput.value.trim();

  // Guard clause: don't add empty skills
  if (value === '') {
    return;
  }

  // Build a brand-new <li> node from scratch — this is real DOM creation,
  // not editing something that already existed in the HTML.
  const newSkill = document.createElement('li');
  newSkill.className = 'skill is-custom';
  newSkill.textContent = value; // safe text insertion, no innerHTML
  newSkill.title = 'Click to remove';

  skillsList.appendChild(newSkill);

  skillInput.value = '';
  skillInput.focus();
}

addSkillBtn.addEventListener('click', addSkill);

// Let Enter key submit too, not just the button
skillInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addSkill();
  }
});

// Event delegation: one listener on the list handles clicks on any
// custom skill, even ones that didn't exist when the page loaded.
skillsList.addEventListener('click', (event) => {
  const target = event.target;
  if (target.classList.contains('is-custom')) {
    target.remove();
  }
});

/* ---------------------------------------------------------
   FEATURE 8: Typing animation for the hero role
   Input:   page load
   Process: type the role text out one character at a time
   Output:  textContent grows char-by-char, cursor blinks via CSS
   --------------------------------------------------------- */
const typingEl = document.querySelector('.js-typing-text');

if (typingEl && !prefersReducedMotion) {
  const fullText = typingEl.textContent;
  typingEl.textContent = '';
  typingEl.classList.add('is-typing');

  let charIndex = 0;
  const typingSpeed = 35; // ms per character

  function typeNextChar() {
    if (charIndex < fullText.length) {
      typingEl.textContent += fullText.charAt(charIndex);
      charIndex += 1;
      setTimeout(typeNextChar, typingSpeed);
    } else {
      typingEl.classList.remove('is-typing');
    }
  }

  typeNextChar();
}
// If the person prefers reduced motion, the full text (already in the
// HTML) is left exactly as it is — nothing to do.

/* ---------------------------------------------------------
   FEATURE 9: Project filter buttons
   Input:   user clicks "Web" / "Java" / "Machine Learning" / "All"
   Process: compare each card's data-category to the chosen filter
   Output:  toggle a class that hides non-matching cards
   --------------------------------------------------------- */
const filterButtons = document.querySelectorAll('.js-filter-btn');
const projectCards = document.querySelectorAll('.js-project-grid .card');

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const chosenFilter = button.dataset.filter;

    // Update which button looks active
    filterButtons.forEach((btn) => btn.classList.remove('is-active'));
    button.classList.add('is-active');

    // Show/hide cards based on their data-category
    projectCards.forEach((card) => {
      const matches =
        chosenFilter === 'all' || card.dataset.category === chosenFilter;
      card.classList.toggle('is-filtered-out', !matches);
    });
  });
});

/* ---------------------------------------------------------
   FEATURE 10: Visitor view counter
   Input:   page load
   Process: ask a free counting service (CountAPI) to add 1 and
            return the running total
   Output:  display "You're visitor #N" in the footer
   Note: this uses a public third-party service — it only counts
   page loads, no personal data is sent or collected.
   --------------------------------------------------------- */
const viewCountEl = document.querySelector('.js-view-count');

if (viewCountEl) {
  fetch('https://api.countapi.xyz/hit/darisharehmat-portfolio/visits')
    .then((response) => response.json())
    .then((data) => {
      viewCountEl.textContent = `You're visitor #${data.value}`;
    })
    .catch(() => {
      // If the counting service is unreachable, fail silently —
      // this is a nice-to-have, not critical functionality.
      viewCountEl.textContent = '';
    });
}

/* ---------------------------------------------------------
   FEATURE 11: Scroll progress bar
   Input:   the page scrolls
   Process: work out what % of the page has been scrolled
   Output:  set the progress bar's width to match
   --------------------------------------------------------- */
const scrollProgressEl = document.querySelector('.js-scroll-progress');

function updateScrollProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const percent = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  scrollProgressEl.style.width = `${percent}%`;
}

if (scrollProgressEl) {
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  updateScrollProgress();
}

/* ---------------------------------------------------------
   FEATURE 12: Scroll-spy navigation
   Input:   the page scrolls
   Process: an IntersectionObserver watches each main section
   Output:  the matching nav link gets an "is-active" highlight
   --------------------------------------------------------- */
const spySections = ['about', 'experience', 'projects', 'skills', 'contact']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if (spySections.length && !prefersReducedMotion) {
  const spyObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          document.querySelectorAll('.js-nav-link').forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
          });
        }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' } // triggers when a section crosses the middle of the screen
  );

  spySections.forEach((section) => spyObserver.observe(section));
}

/* ---------------------------------------------------------
   FEATURE 13: Card spotlight + 3D tilt
   Input:   mouse moves over a project card
   Process: work out the cursor position relative to the card
   Output:  a spotlight glow follows the cursor, and the card
            tilts slightly in 3D — skipped on touch devices and
            for anyone who prefers reduced motion
   --------------------------------------------------------- */
const supportsHoverTilt =
  window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
  !prefersReducedMotion;

if (supportsHoverTilt) {
  document.querySelectorAll('.card').forEach((card) => {
    // Inject the spotlight element via the DOM — not hardcoded in the HTML.
    const spotlight = document.createElement('span');
    spotlight.className = 'card-spotlight';
    spotlight.setAttribute('aria-hidden', 'true');
    card.appendChild(spotlight);

    const maxTilt = 6; // degrees

    card.addEventListener('mousemove', (event) => {
      const rect = card.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;

      card.style.setProperty('--spot-x', `${x * 100}%`);
      card.style.setProperty('--spot-y', `${y * 100}%`);

      const rotateY = (x - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - y) * maxTilt * 2;
      card.style.transform =
        `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
    });

    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

/* ---------------------------------------------------------
   FEATURE 14: Copy email to clipboard
   Input:   user clicks the email address in the footer
   Process: use the Clipboard API to copy the text
   Output:  button label swaps to "Copied!" for two seconds
   --------------------------------------------------------- */
const copyEmailBtn = document.querySelector('.js-copy-email');

if (copyEmailBtn) {
  copyEmailBtn.addEventListener('click', async () => {
    const email = copyEmailBtn.textContent.trim();
    const originalText = email;

    try {
      await navigator.clipboard.writeText(email);
      copyEmailBtn.textContent = 'Copied to clipboard ✓';
      copyEmailBtn.classList.add('is-copied');
    } catch (error) {
      copyEmailBtn.textContent = 'Could not copy — try manually';
    }

    setTimeout(() => {
      copyEmailBtn.textContent = originalText;
      copyEmailBtn.classList.remove('is-copied');
    }, 2000);
  });
}

/* ---------------------------------------------------------
   FEATURE 15: Time-of-day greeting
   Input:   page load
   Process: check the visitor's local hour via the Date object
   Output:  write a matching greeting into the hero
   --------------------------------------------------------- */
const greetingEl = document.querySelector('.js-greeting');

if (greetingEl) {
  const hour = new Date().getHours();
  let greeting;

  if (hour < 5) {
    greeting = "Burning the midnight oil? Good to see you. 🌙";
  } else if (hour < 12) {
    greeting = 'Good morning! 👋';
  } else if (hour < 17) {
    greeting = 'Good afternoon! 👋';
  } else if (hour < 22) {
    greeting = 'Good evening! 👋';
  } else {
    greeting = "Still up? Thanks for stopping by. 🌙";
  }

  greetingEl.textContent = greeting;
}

/* ---------------------------------------------------------
   FEATURE 16: Scroll-driven parallax background blobs
   Input:   the page scrolls
   Process: as scrollY changes, nudge --blob-x / --blob-y a
            little — the two ambient background blobs (defined
            in CSS via body::before/::after) drift in opposite
            directions, giving the page a soft sense of depth.
            Works identically on touch and desktop since it's
            tied to scroll position, not mouse movement.
   Output:  a slow, subtle drifting background — always visible,
            never distracting from the content on top of it
   --------------------------------------------------------- */
if (!prefersReducedMotion) {
  let blobTicking = false;

  function updateBlobPosition() {
    const scrollY = window.scrollY;
    // Small, capped drift — enough to notice, never enough to wander
    const x = Math.min(scrollY * 0.04, 60);
    const y = Math.min(scrollY * 0.06, 90);
    document.body.style.setProperty('--blob-x', `${x}px`);
    document.body.style.setProperty('--blob-y', `${y}px`);
    blobTicking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!blobTicking) {
        requestAnimationFrame(updateBlobPosition);
        blobTicking = true;
      }
    },
    { passive: true }
  );
}

/* ---------------------------------------------------------
   FEATURE 17: Animated count-up for hero stats
   Input:   page load, once the hero stat numbers scroll into view
   Process: parse each stat's target number out of its text
            (e.g. "5+" → 5, keeping the "+" suffix), then step
            from 0 up to that number over ~1.2s
   Output:  numbers count up once, the first time they're seen
   --------------------------------------------------------- */
const heroStatEls = document.querySelectorAll('.hero__stat-num');

if (heroStatEls.length && !prefersReducedMotion) {
  const countObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const raw = el.textContent.trim();
        const suffix = raw.replace(/[0-9]/g, '');
        const target = parseInt(raw, 10);

        if (Number.isNaN(target)) return;

        const duration = 1100;
        const startTime = performance.now();

        function step(now) {
          const progress = Math.min((now - startTime) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
          const current = Math.round(eased * target);
          el.textContent = `${current}${suffix}`;
          if (progress < 1) {
            requestAnimationFrame(step);
          } else {
            el.textContent = raw; // land exactly on the original text
          }
        }
        requestAnimationFrame(step);
        observer.unobserve(el);
      });
    },
    { threshold: 0.5 }
  );

  heroStatEls.forEach((el) => countObserver.observe(el));
} else {
  // Reduced motion (or no elements): leave the numbers exactly as written.
}

/* ---------------------------------------------------------
   FEATURE 18: Sliding active-nav indicator
   Input:   FEATURE 12 (scroll-spy) marks a nav link .is-active
   Process: watch for that class changing, then measure the
            active link's position and size, and move a little
            pill/underline element to sit right under it
   Output:  a smooth sliding highlight instead of just a static
            color change on the active link
   --------------------------------------------------------- */
const navList = document.querySelector('.nav__list');
const navLinksForIndicator = document.querySelectorAll('.js-nav-link');

if (navList && navLinksForIndicator.length) {
  const indicator = document.createElement('span');
  indicator.className = 'nav__indicator';
  indicator.setAttribute('aria-hidden', 'true');
  navList.appendChild(indicator);

  function moveIndicatorTo(link) {
    if (!link) {
      indicator.style.opacity = '0';
      return;
    }
    const linkRect = link.getBoundingClientRect();
    const listRect = navList.getBoundingClientRect();
    indicator.style.opacity = '1';
    indicator.style.width = `${linkRect.width}px`;
    indicator.style.transform = `translateX(${linkRect.left - listRect.left}px)`;
  }

  const navObserver = new MutationObserver(() => {
    moveIndicatorTo(document.querySelector('.js-nav-link.is-active'));
  });

  navLinksForIndicator.forEach((link) => {
    navObserver.observe(link, { attributes: true, attributeFilter: ['class'] });
  });

  window.addEventListener('resize', () => {
    moveIndicatorTo(document.querySelector('.js-nav-link.is-active'));
  });

  // Initial position once layout has settled.
  setTimeout(() => {
    moveIndicatorTo(document.querySelector('.js-nav-link.is-active'));
  }, 300);
}

/* ---------------------------------------------------------
   FEATURE 20: Custom cursor (fine-pointer devices only)
   Input:   mouse movement, hover over clickable elements
   Process: move a small dot + ring toward the cursor with a
            light lerp/ease so it feels smooth, not snapped;
            the ring grows slightly over links/buttons/cards
   Output:  a small, modern personal touch on desktop only —
            touch devices never see this (no `hover:hover`)
   --------------------------------------------------------- */
const cursorDot = document.querySelector('.js-cursor-dot');
const cursorRing = document.querySelector('.js-cursor-ring');
const supportsCustomCursor =
  window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (cursorDot && cursorRing && supportsCustomCursor && !prefersReducedMotion) {
  document.body.classList.add('has-custom-cursor');

  let ringX = window.innerWidth / 2;
  let ringY = window.innerHeight / 2;
  let targetX = ringX;
  let targetY = ringY;

  window.addEventListener(
    'mousemove',
    (event) => {
      targetX = event.clientX;
      targetY = event.clientY;
      cursorDot.style.transform = `translate(${targetX}px, ${targetY}px) translate(-50%, -50%)`;
    },
    { passive: true }
  );

  function animateRing() {
    ringX += (targetX - ringX) * 0.18;
    ringY += (targetY - ringY) * 0.18;
    cursorRing.style.transform = `translate(${ringX}px, ${ringY}px) translate(-50%, -50%)`;
    requestAnimationFrame(animateRing);
  }
  animateRing();

  const hoverTargets = document.querySelectorAll('a, button, .card, .skills__group--card');
  hoverTargets.forEach((el) => {
    el.addEventListener('mouseenter', () => cursorRing.classList.add('is-active'));
    el.addEventListener('mouseleave', () => cursorRing.classList.remove('is-active'));
  });
}

/* ---------------------------------------------------------
   FEATURE 19: Scroll-to-top button
   Input:   user scrolls down the page
   Process: show a small floating button once they're past the
            hero section; clicking it smooth-scrolls back to top
   Output:  quick way back to the top on a long single-page site
   --------------------------------------------------------- */
const scrollTopBtn = document.querySelector('.js-scroll-top');

if (scrollTopBtn) {
  window.addEventListener(
    'scroll',
    () => {
      scrollTopBtn.classList.toggle('is-visible', window.scrollY > 700);
    },
    { passive: true }
  );

  scrollTopBtn.addEventListener('click', () => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  });
}

/* ---------------------------------------------------------
   FEATURE 21: Console easter egg for fellow developers
   Input:   someone opens devtools and checks the console
   Process: print a friendly, styled greeting
   Output:  a small personal touch — most visitors never see
            this, but any developer who checks the console will
   --------------------------------------------------------- */
console.log(
  '%c👋 Hey there, fellow developer!',
  'font-size: 16px; font-weight: bold; color: #3B82F6;'
);
console.log(
  '%cLooking at the code instead of the page? I like your style.\nFeel free to peek around — and if you spot something interesting, say hi: darisharehmat@gmail.com',
  'font-size: 12px; color: #8B93A7; line-height: 1.6;'
);

/* ---------------------------------------------------------
   FEATURE 22: Confetti celebration (no external library)
   Input:   called once after a contact form submits successfully
   Process: draw a couple dozen small colored rectangles on a
            full-screen canvas, give each one random position,
            velocity, and spin, then animate them falling/fading
            for ~2.5s before removing the canvas entirely
   Output:  a small celebratory burst — purely decorative
   --------------------------------------------------------- */
function launchConfetti() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText =
    'position:fixed; inset:0; width:100vw; height:100vh; pointer-events:none; z-index:9999;';
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  const colors = ['#3B82F6', '#38BDF8', '#22D3EE', '#93C5FD'];
  const pieces = Array.from({ length: 60 }, () => ({
    x: canvas.width / 2 + (Math.random() - 0.5) * 200,
    y: canvas.height * 0.35,
    w: 6 + Math.random() * 6,
    h: 4 + Math.random() * 6,
    vx: (Math.random() - 0.5) * 8,
    vy: -Math.random() * 9 - 4,
    rotation: Math.random() * 360,
    rotationSpeed: (Math.random() - 0.5) * 12,
    color: colors[Math.floor(Math.random() * colors.length)],
    gravity: 0.35 + Math.random() * 0.15,
  }));

  const start = performance.now();
  const duration = 2500;

  function frame(now) {
    const elapsed = now - start;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    pieces.forEach((p) => {
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = Math.max(0, 1 - elapsed / duration);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });

    if (elapsed < duration) {
      requestAnimationFrame(frame);
    } else {
      canvas.remove();
    }
  }
  requestAnimationFrame(frame);
}
