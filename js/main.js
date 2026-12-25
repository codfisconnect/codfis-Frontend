// 0. Theme: light-only Muse-like theme (P1). Force light so a saved
// dark preference from the old theme cannot produce unreadable states.
(function initTheme() {
  document.documentElement.setAttribute('data-theme', 'light');
  try { localStorage.removeItem('codfis-theme'); } catch (e) {}
})();

document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile Drawer Toggle with Body Scroll Lock & Auto Close
  const toggleBtn = document.querySelector('.mobile-toggle');
  const drawer = document.querySelector('.mobile-drawer');

  function closeDrawer() {
    if (drawer && drawer.classList.contains('active')) {
      drawer.classList.remove('active');
      if (toggleBtn) {
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleBtn.innerHTML = '☰';
      }
      document.body.style.overflow = '';
    }
  }

  if (toggleBtn && drawer) {
    toggleBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('active');
      toggleBtn.setAttribute('aria-expanded', isOpen);
      toggleBtn.innerHTML = isOpen ? '✕' : '☰';
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    // Close menu when clicking any link inside the drawer
    drawer.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        closeDrawer();
      });
    });

    // Close drawer on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeDrawer();
    });
  }

  // 2. Active link highlight
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.nav-links a, .mobile-drawer a');
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href && (currentPath.endsWith(href) || (currentPath === '/' && href === 'index.html'))) {
      link.classList.add('active');
    }
  });

  // 3. Scroll Reveal Animations (IntersectionObserver)
  const revealElements = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('active');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealElements.forEach(el => observer.observe(el));
  } else {
    revealElements.forEach(el => el.classList.add('active'));
  }

  // 4. Reusable Horizontal Carousel Controller (Robust, Multi-Instance)
  function initAllCarousels() {
    // Select all carousel sections or wrappers
    const sectionsWithCarousels = document.querySelectorAll('section, .carousel-wrapper, .process-stepper-container');

    sectionsWithCarousels.forEach(section => {
      const track = section.querySelector('.carousel-track') || section.querySelector('.process-track');
      if (!track) return;

      // Avoid double initialization
      if (track.dataset.carouselInitialized === 'true') return;
      track.dataset.carouselInitialized = 'true';

      // Find prev and next buttons in this section
      const prevBtn = section.querySelector('.carousel-btn.prev') || section.querySelector('[aria-label*="Previous"]');
      const nextBtn = section.querySelector('.carousel-btn.next') || section.querySelector('[aria-label*="Next"]');

      // Update disabled button state based on scroll boundaries
      function updateButtonStates() {
        const tolerance = 4; // account for fractional subpixels
        const maxScrollLeft = track.scrollWidth - track.clientWidth;

        if (prevBtn) {
          prevBtn.disabled = track.scrollLeft <= tolerance;
        }
        if (nextBtn) {
          nextBtn.disabled = track.scrollLeft >= maxScrollLeft - tolerance;
        }
      }

      // Dynamic responsive scroll step (1 or 2 card widths)
      function getScrollStep() {
        const firstChild = track.children[0];
        if (firstChild) {
          const cardWidth = firstChild.getBoundingClientRect().width;
          const gap = 24; // standard 1.5rem gap
          return Math.max(cardWidth + gap, 300);
        }
        return Math.max(track.clientWidth * 0.75, 280);
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
          e.preventDefault();
          const step = getScrollStep();
          track.scrollBy({ left: -step, behavior: 'smooth' });
          setTimeout(updateButtonStates, 350);
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
          e.preventDefault();
          const step = getScrollStep();
          track.scrollBy({ left: step, behavior: 'smooth' });
          setTimeout(updateButtonStates, 350);
        });
      }

      // Scroll listener to update button state
      track.addEventListener('scroll', updateButtonStates, { passive: true });

      // Initial state calculation
      updateButtonStates();
      window.addEventListener('resize', updateButtonStates, { passive: true });

      // Mouse drag support
      let isMouseDown = false;
      let startX = 0;
      let scrollStart = 0;
      let hasDragged = false;

      track.addEventListener('mousedown', (e) => {
        // Only primary mouse button
        if (e.button !== 0) return;
        isMouseDown = true;
        hasDragged = false;
        track.classList.add('dragging');
        startX = e.pageX - track.offsetLeft;
        scrollStart = track.scrollLeft;
      });

      window.addEventListener('mouseup', () => {
        if (!isMouseDown) return;
        isMouseDown = false;
        track.classList.remove('dragging');
        updateButtonStates();
      });

      track.addEventListener('mousemove', (e) => {
        if (!isMouseDown) return;
        const currentX = e.pageX - track.offsetLeft;
        const walk = (currentX - startX) * 1.5;
        if (Math.abs(walk) > 5) {
          hasDragged = true;
        }
        track.scrollLeft = scrollStart - walk;
      });

      // Prevent accidental link/button clicks while dragging
      track.addEventListener('click', (e) => {
        if (hasDragged) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);

      // Touch swipe support (non-interfering with vertical page scroll)
      let touchStartX = 0;
      let touchStartY = 0;
      let touchScrollStart = 0;
      let isHorizontalSwipe = false;
      let isDetermined = false;

      track.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].pageX;
        touchStartY = e.touches[0].pageY;
        touchScrollStart = track.scrollLeft;
        isHorizontalSwipe = false;
        isDetermined = false;
      }, { passive: true });

      track.addEventListener('touchmove', (e) => {
        if (e.touches.length !== 1) return;
        const currentX = e.touches[0].pageX;
        const currentY = e.touches[0].pageY;
        const diffX = currentX - touchStartX;
        const diffY = currentY - touchStartY;

        if (!isDetermined) {
          if (Math.abs(diffX) > 8 || Math.abs(diffY) > 8) {
            isDetermined = true;
            isHorizontalSwipe = Math.abs(diffX) > Math.abs(diffY);
          }
        }

        if (isHorizontalSwipe) {
          track.scrollLeft = touchScrollStart - diffX;
        }
      }, { passive: true });

      track.addEventListener('touchend', () => {
        updateButtonStates();
      }, { passive: true });
    });
  }

  initAllCarousels();

  // 6. Reusable Vertical Slider Controller
  function initVerticalSliders() {
    const sliderContainers = document.querySelectorAll('.vertical-slider-container');

    sliderContainers.forEach(container => {
      const slides = container.querySelectorAll('.v-slide');
      const prevBtn = container.querySelector('.v-slider-btn.prev, .v-btn-prev');
      const nextBtn = container.querySelector('.v-slider-btn.next, .v-btn-next');
      const indicatorsContainer = container.querySelector('.v-slider-indicators');
      let currentIndex = 0;

      if (!slides.length) return;

      // Create indicator dots dynamically if indicators container exists
      if (indicatorsContainer) {
        indicatorsContainer.innerHTML = '';
        slides.forEach((_, idx) => {
          const dot = document.createElement('button');
          dot.className = `v-indicator-dot ${idx === 0 ? 'active' : ''}`;
          dot.setAttribute('aria-label', `Go to slide ${idx + 1}`);
          dot.addEventListener('click', () => goToSlide(idx));
          indicatorsContainer.appendChild(dot);
        });
      }

      function goToSlide(index) {
        if (index < 0) index = slides.length - 1;
        if (index >= slides.length) index = 0;

        slides.forEach((slide, idx) => {
          if (idx === index) {
            slide.classList.add('active');
          } else {
            slide.classList.remove('active');
          }
        });

        if (indicatorsContainer) {
          const dots = indicatorsContainer.querySelectorAll('.v-indicator-dot');
          dots.forEach((dot, idx) => {
            if (idx === index) {
              dot.classList.add('active');
            } else {
              dot.classList.remove('active');
            }
          });
        }

        currentIndex = index;
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', (e) => {
          e.preventDefault();
          goToSlide(currentIndex - 1);
        });
      }

      if (nextBtn) {
        nextBtn.addEventListener('click', (e) => {
          e.preventDefault();
          goToSlide(currentIndex + 1);
        });
      }

      // Show the first slide immediately (slides are hidden until .active,
      // so without this the slider renders blank).
      const initialIndex = Array.from(slides).findIndex(slide => slide.classList.contains('active'));
      goToSlide(initialIndex >= 0 ? initialIndex : 0);

      // Touch gesture support on mobile
      let touchStartY = 0;
      let touchStartX = 0;
      container.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        touchStartY = e.touches[0].pageY;
        touchStartX = e.touches[0].pageX;
      }, { passive: true });

      container.addEventListener('touchend', (e) => {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        const diffY = e.changedTouches[0].pageY - touchStartY;
        const diffX = e.changedTouches[0].pageX - touchStartX;
        
        // Vertical swipe with high confidence
        if (Math.abs(diffY) > 50 && Math.abs(diffY) > Math.abs(diffX)) {
          if (diffY < 0) {
            goToSlide(currentIndex + 1); // Swipe up
          } else {
            goToSlide(currentIndex - 1); // Swipe down
          }
        }
      }, { passive: true });

      // Keyboard navigation
      container.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          goToSlide(currentIndex - 1);
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          goToSlide(currentIndex + 1);
        }
      });
    });
  }

  initVerticalSliders();

  // Home auto-scroll rows (courses + business): move by themselves in a
  // seamless loop; pause on hover/touch/focus/drag, resume after ~3s idle.
  // Manual swipe, mouse-drag, arrows and card clicks all still work.
  function initAutoRow(row, opts) {
    if (!row) return;
    opts = opts || {};
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const originals = Array.from(row.children);
    if (!originals.length) return;
    // Duplicate the set once for a seamless loop.
    originals.forEach(el => {
      const clone = el.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('a,button,[tabindex]').forEach(n => n.setAttribute('tabindex', '-1'));
      if (clone.tagName === 'A') clone.setAttribute('tabindex', '-1');
      row.appendChild(clone);
    });
    let setWidth = 0;
    function measure() {
      const first = row.children[0];
      const cloneStart = row.children[originals.length];
      setWidth = cloneStart && first ? cloneStart.offsetLeft - first.offsetLeft : row.scrollWidth / 2;
    }
    measure();
    window.addEventListener('resize', measure);

    let hold = 0;            // >0 while hover/touch/focus/drag is active
    let resumeAt = 0;        // timestamp when auto-scroll may resume
    let visible = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(row);
    }
    const idle = () => { resumeAt = performance.now() + 3000; };
    row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold++; });
    row.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hold = Math.max(0, hold - 1); idle(); } });
    row.addEventListener('focusin', () => { hold++; });
    row.addEventListener('focusout', () => { hold = Math.max(0, hold - 1); idle(); });
    row.addEventListener('wheel', idle, { passive: true });
    row.addEventListener('touchstart', () => { hold++; }, { passive: true });
    row.addEventListener('touchend', () => { hold = Math.max(0, hold - 1); idle(); }, { passive: true });

    // Mouse drag-to-scroll (touch uses native swipe). Suppress the click
    // that follows a real drag so cards don't open accidentally.
    let dragX = null, dragScroll = 0, dragged = false;
    row.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      dragX = e.clientX; dragScroll = row.scrollLeft; dragged = false; hold++;
    });
    row.addEventListener('pointermove', e => {
      if (dragX === null) return;
      const dx = e.clientX - dragX;
      if (Math.abs(dx) > 6) dragged = true;
      if (dragged) row.scrollLeft = dragScroll - dx;
    });
    function endDrag() {
      if (dragX === null) return;
      dragX = null; hold = Math.max(0, hold - 1); idle();
    }
    row.addEventListener('pointerup', endDrag);
    row.addEventListener('pointercancel', endDrag);
    row.addEventListener('click', e => {
      if (dragged) { e.preventDefault(); e.stopPropagation(); dragged = false; }
    }, true);

    function step() {
      const card = originals[0];
      if (!card) return row.clientWidth;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const perView = Math.max(1, Math.round(row.clientWidth / (card.offsetWidth + gap)));
      return (card.offsetWidth + gap) * perView;
    }
    if (opts.prev) opts.prev.addEventListener('click', () => {
      idle(); row.scrollBy({ left: -step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    if (opts.next) opts.next.addEventListener('click', () => {
      idle(); row.scrollBy({ left: step(), behavior: reduceMotion ? 'auto' : 'smooth' });
    });

    const speed = opts.speed || 0.55; // px per 60fps frame
    // Track position fractionally: scrollLeft itself rounds to whole px,
    // so adding <1px/frame directly would never move.
    let pos = row.scrollLeft;
    let expected = null;
    row.addEventListener('scroll', () => {
      if (expected === null || Math.abs(row.scrollLeft - expected) > 2) pos = row.scrollLeft;
    }, { passive: true });
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(50, now - last); last = now;
      if (setWidth > 0) {
        const auto = !reduceMotion && visible && !document.hidden && hold === 0 && now >= resumeAt;
        if (auto) {
          pos += speed * (dt / 16.7);
          if (pos >= setWidth) pos -= setWidth;
          else if (pos < 0) pos += setWidth;
          if (Math.abs(row.scrollLeft - pos) > 0.5) { expected = pos; row.scrollLeft = pos; }
        } else {
          // Manual control (swipe/drag/arrows): follow the row, wrap seamlessly.
          pos = row.scrollLeft;
          if (pos >= setWidth) { pos -= setWidth; expected = pos; row.scrollLeft = pos; }
          else if (pos < 0) { pos += setWidth; expected = pos; row.scrollLeft = pos; }
        }
        if (opts.progress) {
          opts.progress.style.width = Math.min(100, ((pos + row.clientWidth) / (setWidth + row.clientWidth)) * 100) + '%';
        }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // Home hero slideshow: two actual Codfis photos crossfading every ~4s.
  // Pauses on hover/touch/focus; reduced-motion keeps the first photo static
  // (dots still let the visitor switch manually).
  (function initHeroSlideshow() {
    const box = document.querySelector('[data-hero-slideshow]');
    if (!box) return;
    const slides = Array.from(box.querySelectorAll('.hc-hero-slide'));
    const dots = Array.from(box.querySelectorAll('.hc-hero-dots button'));
    if (slides.length < 2) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = 0, hold = 0, resumeAt = 0, visible = true, timer = null;
    function show(next) {
      index = (next + slides.length) % slides.length;
      box.dataset.slide = index;
      slides.forEach((s, i) => s.classList.toggle('is-active', i === index));
      dots.forEach((d, i) => {
        d.classList.toggle('is-active', i === index);
        d.setAttribute('aria-current', i === index ? 'true' : 'false');
      });
    }
    function restart() {
      if (timer) clearInterval(timer);
      if (reduceMotion) return;
      timer = setInterval(() => {
        if (hold === 0 && visible && !document.hidden && performance.now() >= resumeAt) show(index + 1);
      }, 4000);
    }
    dots.forEach((d, i) => d.addEventListener('click', () => { show(i); resumeAt = performance.now() + 4000; restart(); }));
    box.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hold++; });
    box.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hold = Math.max(0, hold - 1); resumeAt = performance.now() + 1500; } });
    box.addEventListener('touchstart', () => { hold++; }, { passive: true });
    box.addEventListener('touchend', () => { hold = Math.max(0, hold - 1); resumeAt = performance.now() + 3000; }, { passive: true });
    box.addEventListener('focusin', () => { hold++; });
    box.addEventListener('focusout', () => { hold = Math.max(0, hold - 1); resumeAt = performance.now() + 1500; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(box);
    }
    show(0);
    restart();
  })();

  initAutoRow(document.getElementById('hcCourseRow'), {
    prev: document.getElementById('hcCoursePrev'),
    next: document.getElementById('hcCourseNext'),
    progress: document.getElementById('hcCourseProgress'),
    speed: 0.55
  });
  initAutoRow(document.getElementById('hcBizRow'), {
    progress: document.getElementById('hcBizProgress'),
    speed: 0.45
  });
});
