/* ==========================================================================
   PORTFOLIO INTERACTIVE SCRIPTS
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const isDesktopPointer = () =>
        window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth > 1024;

    /* ==========================================
       0. HEADER SCROLL STATE
       ========================================== */
    const header = document.querySelector('header');
    function updateHeaderState() {
        if (!header) return;
        if (window.scrollY > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    }
    window.addEventListener('scroll', updateHeaderState, { passive: true });
    updateHeaderState();

    /* ==========================================
       1. SPRING CURSOR PHYSICS (Desktop only)
       ========================================== */
    const cursor = document.getElementById('custom-cursor');
    if (cursor && isDesktopPointer()) {
        let mouseX = -100;
        let mouseY = -100;
        let cursorX = -100;
        let cursorY = -100;
        const springSpeed = 0.16;

        document.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        function animateCursor() {
            if (cursorX === -100 && mouseX !== -100) {
                cursorX = mouseX;
                cursorY = mouseY;
            }

            cursorX += (mouseX - cursorX) * springSpeed;
            cursorY += (mouseY - cursorY) * springSpeed;

            cursor.style.transform = `translate3d(${cursorX}px, ${cursorY}px, 0) translate(-50%, -50%)`;
            requestAnimationFrame(animateCursor);
        }
        requestAnimationFrame(animateCursor);

        const hoverElements = document.querySelectorAll(
            'a, button, input, textarea, .bento-card, #portrait-3d-card, .project-card-surface, .project-nav-pill, .project-dot, .project-view-toggle'
        );
        hoverElements.forEach((el) => {
            el.addEventListener('mouseenter', () => cursor.classList.add('hovered'));
            el.addEventListener('mouseleave', () => cursor.classList.remove('hovered'));
        });
    }

    /* ==========================================
       2. LENIS SMOOTH SCROLLER (Desktop only)
       Native touch momentum stays untouched on mobile/tablet
       ========================================== */
    let lenis = null;
    if (typeof Lenis !== 'undefined' && isDesktopPointer()) {
        lenis = new Lenis({
            duration: 0.8,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
            smoothWheel: true,
            wheelMultiplier: 1.35,
            infinite: false
        });

        function raf(time) {
            lenis.raf(time);
            requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
    }

    function scrollToElement(targetEl) {
        if (!targetEl) return;
        const headerOffset = header ? header.offsetHeight + 16 : 84;
        if (lenis) {
            lenis.scrollTo(targetEl, { offset: -headerOffset, duration: 0.9 });
        } else {
            const top = targetEl.getBoundingClientRect().top + window.scrollY - headerOffset;
            window.scrollTo({ top, behavior: 'smooth' });
        }
    }

    /* ==========================================
       3. HAMBURGER MOBILE MENU
       ========================================== */
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const hamLine1 = document.getElementById('ham-line1');
    const hamLine2 = document.getElementById('ham-line2');
    const hamLine3 = document.getElementById('ham-line3');
    let menuOpen = false;

    function setMenuState(open) {
        if (!mobileMenu || !hamburgerBtn) return;
        menuOpen = open;
        hamburgerBtn.setAttribute('aria-expanded', String(menuOpen));

        if (menuOpen) {
            mobileMenu.classList.remove('translate-x-full');
            mobileMenu.classList.add('translate-x-0');
            hamLine1.style.transform = 'translateY(6px) rotate(45deg)';
            hamLine2.style.opacity = '0';
            hamLine3.style.transform = 'translateY(-6px) rotate(-45deg)';
            document.body.style.overflow = 'hidden';
            if (lenis) lenis.stop();
        } else {
            mobileMenu.classList.add('translate-x-full');
            mobileMenu.classList.remove('translate-x-0');
            hamLine1.style.transform = '';
            hamLine2.style.opacity = '1';
            hamLine3.style.transform = '';
            document.body.style.overflow = '';
            if (lenis) lenis.start();
        }
    }

    if (hamburgerBtn) {
        hamburgerBtn.addEventListener('click', () => setMenuState(!menuOpen));
    }

    document.querySelectorAll('.mobile-nav-link, #mobile-lets-talk').forEach((link) => {
        link.addEventListener('click', () => {
            if (menuOpen) setMenuState(false);
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && menuOpen) setMenuState(false);
    });

    window.addEventListener('resize', () => {
        if (window.innerWidth >= 768 && menuOpen) setMenuState(false);
    });

    /* ==========================================
       4. 3D INTERACTIVE PROJECT STAGE (Coverflow + Swipe + All View)
       ========================================== */
    const projectStage = document.getElementById('project-stage');
    const stageViewport = document.getElementById('project-stage-viewport');
    const projectItems = Array.from(document.querySelectorAll('.project-card-item'));
    const projectPills = Array.from(document.querySelectorAll('.project-nav-pill'));
    const projectDots = Array.from(document.querySelectorAll('.project-dot'));
    const navRail = document.querySelector('.projects-nav-rail');
    const prevBtn = document.getElementById('project-prev-btn');
    const nextBtn = document.getElementById('project-next-btn');
    const counterMobile = document.getElementById('project-counter');
    const counterDesktop = document.getElementById('project-counter-desktop');
    const progressFill = document.getElementById('project-progress-fill');
    const viewStageBtn = document.getElementById('view-stage-btn');
    const viewListBtn = document.getElementById('view-list-btn');

    const totalProjects = projectItems.length;
    let activeProjectIndex = 0;
    let viewMode = 'stage'; // 'stage' | 'list'

    function syncStageHeight() {
        if (!stageViewport || !projectItems.length || viewMode !== 'stage') return;
        const activeCard = projectItems[activeProjectIndex];
        if (activeCard) {
            const extra = window.innerWidth >= 1024 ? 28 : 16;
            stageViewport.style.height = `${activeCard.offsetHeight + extra}px`;
        }
    }

    function renderProjectStage(index, centerRail = false) {
        if (!totalProjects) return;
        activeProjectIndex = ((index % totalProjects) + totalProjects) % totalProjects;

        // Assign circular 3D coverflow slots (-2, -1, 0, +1, +2)
        projectItems.forEach((card, i) => {
            let diff = (i - activeProjectIndex + totalProjects) % totalProjects;
            if (diff > totalProjects / 2) diff -= totalProjects;

            let slot = 'far-next';
            if (diff === 0) slot = 'active';
            else if (diff === -1) slot = 'prev';
            else if (diff === 1) slot = 'next';
            else if (diff < -1) slot = 'far-prev';

            card.setAttribute('data-slot', slot);
            card.setAttribute('aria-hidden', slot === 'active' || viewMode === 'list' ? 'false' : 'true');
        });

        // Update top pill rail
        projectPills.forEach((pill, i) => {
            const isMatch = i === activeProjectIndex;
            pill.classList.toggle('active', isMatch);
            pill.setAttribute('aria-selected', String(isMatch));
            if (isMatch && navRail && centerRail) {
                const targetScrollLeft = pill.offsetLeft - navRail.clientWidth / 2 + pill.clientWidth / 2;
                navRail.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: 'smooth' });
            }
        });

        // Update dots, counter, and progress bar
        projectDots.forEach((dot, i) => dot.classList.toggle('active', i === activeProjectIndex));
        const label = `${String(activeProjectIndex + 1).padStart(2, '0')} / ${String(totalProjects).padStart(2, '0')}`;
        if (counterMobile) counterMobile.textContent = label;
        if (counterDesktop) counterDesktop.textContent = label;
        if (progressFill) {
            progressFill.style.width = `${((activeProjectIndex + 1) / totalProjects) * 100}%`;
        }

        requestAnimationFrame(syncStageHeight);
    }

    function setProjectViewMode(mode) {
        if (!projectStage) return;
        viewMode = mode;
        const isStage = mode === 'stage';
        projectStage.classList.toggle('mode-stage', isStage);
        projectStage.classList.toggle('mode-list', !isStage);
        if (viewStageBtn) viewStageBtn.classList.toggle('active', isStage);
        if (viewListBtn) viewListBtn.classList.toggle('active', !isStage);

        if (isStage) {
            renderProjectStage(activeProjectIndex, false);
        } else if (stageViewport) {
            stageViewport.style.height = '';
            projectItems.forEach((card) => card.setAttribute('aria-hidden', 'false'));
        }
    }

    if (totalProjects) {
        renderProjectStage(0, false);

        // Prev / Next controls
        if (prevBtn) prevBtn.addEventListener('click', () => renderProjectStage(activeProjectIndex - 1, true));
        if (nextBtn) nextBtn.addEventListener('click', () => renderProjectStage(activeProjectIndex + 1, true));

        // Top pill rail click
        projectPills.forEach((pill, i) => {
            pill.addEventListener('click', () => {
                if (viewMode === 'stage') {
                    renderProjectStage(i, true);
                } else {
                    renderProjectStage(i, true);
                    scrollToElement(projectItems[i]);
                }
            });
        });

        // Indicator dots click
        projectDots.forEach((dot, i) => {
            dot.addEventListener('click', () => renderProjectStage(i, true));
        });

        // Clicking peeking prev/next 3D side cards navigates directly
        projectItems.forEach((card, i) => {
            card.addEventListener('click', (e) => {
                if (viewMode !== 'stage') return;
                const slot = card.getAttribute('data-slot');
                if (slot === 'prev' || slot === 'next') {
                    e.preventDefault();
                    renderProjectStage(i, true);
                }
            });
        });

        // View mode toggle (3D Stage vs View All)
        if (viewStageBtn) viewStageBtn.addEventListener('click', () => setProjectViewMode('stage'));
        if (viewListBtn) viewListBtn.addEventListener('click', () => setProjectViewMode('list'));

        // Touch swipe support on mobile/tablet
        if (stageViewport) {
            let touchStartX = 0;
            let touchStartY = 0;

            stageViewport.addEventListener(
                'touchstart',
                (e) => {
                    if (viewMode !== 'stage' || e.touches.length !== 1) return;
                    touchStartX = e.touches[0].clientX;
                    touchStartY = e.touches[0].clientY;
                },
                { passive: true }
            );

            stageViewport.addEventListener(
                'touchend',
                (e) => {
                    if (viewMode !== 'stage' || !e.changedTouches.length) return;
                    const dx = e.changedTouches[0].clientX - touchStartX;
                    const dy = e.changedTouches[0].clientY - touchStartY;
                    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                        if (dx < 0) renderProjectStage(activeProjectIndex + 1, true);
                        else renderProjectStage(activeProjectIndex - 1, true);
                    }
                },
                { passive: true }
            );
        }

        // Keyboard left/right arrow navigation when Projects section is in view
        const projectsSection = document.getElementById('projects');
        document.addEventListener('keydown', (e) => {
            if (viewMode !== 'stage' || !projectsSection) return;
            if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
            const rect = projectsSection.getBoundingClientRect();
            const inView = rect.top < window.innerHeight * 0.7 && rect.bottom > window.innerHeight * 0.25;
            if (!inView) return;

            if (e.key === 'ArrowRight') renderProjectStage(activeProjectIndex + 1, true);
            else if (e.key === 'ArrowLeft') renderProjectStage(activeProjectIndex - 1, true);
        });

        // Keep stage height synced across resizes and webfont loads
        if ('ResizeObserver' in window) {
            const resizeObserver = new ResizeObserver(() => syncStageHeight());
            projectItems.forEach((card) => resizeObserver.observe(card));
        }
        window.addEventListener('resize', syncStageHeight);
        window.addEventListener('load', syncStageHeight);
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(syncStageHeight);
        }
    }

    // Cursor-tracking warm gold spotlight on desktop hover
    if (isDesktopPointer()) {
        document.querySelectorAll('.project-card-surface').forEach((surface) => {
            surface.addEventListener('mousemove', (e) => {
                const rect = surface.getBoundingClientRect();
                surface.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
                surface.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
            });
        });
    }

    /* ==========================================
       5. 3D PORTRAIT PARALLAX TILT & GLARE EFFECT (Desktop only)
       ========================================== */
    const portraitCard = document.getElementById('portrait-3d-card');
    const glowRing = document.querySelector('.glow-ring');

    if (portraitCard && isDesktopPointer()) {
        portraitCard.addEventListener('mousemove', (e) => {
            const rect = portraitCard.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;

            const rotateX = -y * 22;
            const rotateY = x * 22;

            portraitCard.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

            const glareX = e.clientX - rect.left;
            const glareY = e.clientY - rect.top;
            portraitCard.style.background = `radial-gradient(circle 220px at ${glareX}px ${glareY}px, rgba(255, 255, 255, 0.22), rgba(212, 175, 55, 0.08), transparent 85%), #120F0C`;

            if (glowRing) {
                glowRing.style.transform = `scale(1.1) rotate(${x * 40}deg) translate(${x * 15}px, ${y * 15}px)`;
                glowRing.style.opacity = '0.35';
            }
        });

        portraitCard.addEventListener('mouseleave', () => {
            portraitCard.style.transform = 'rotateX(0deg) rotateY(0deg)';
            portraitCard.style.background = '#120F0C';
            if (glowRing) {
                glowRing.style.transform = 'scale(1) rotate(0deg)';
                glowRing.style.opacity = '0.15';
            }
        });
    }

    /* ==========================================
       6. EXPERIENCE & EDUCATION TIMELINE PROGRESS LINE
       ========================================== */
    const timeline = document.getElementById('experience-timeline');
    const progressBar = document.getElementById('timeline-progress-bar');
    const eduTimeline = document.getElementById('education-timeline');
    const eduProgressBar = document.getElementById('education-progress-bar');

    function updateSingleTimeline(container, bar) {
        if (!container || !bar) return;
        const rect = container.getBoundingClientRect();
        const startOffset = rect.top + window.scrollY - window.innerHeight * 0.72;
        const endOffset = rect.bottom + window.scrollY - window.innerHeight * 0.85;
        const range = Math.max(1, endOffset - startOffset);
        const progress = Math.max(0, Math.min(1, (window.scrollY - startOffset) / range));
        bar.style.height = `${progress * 100}%`;
    }

    function updateTimelineProgress() {
        updateSingleTimeline(timeline, progressBar);
        updateSingleTimeline(eduTimeline, eduProgressBar);
    }

    window.addEventListener('scroll', updateTimelineProgress, { passive: true });
    if (lenis) {
        lenis.on('scroll', updateTimelineProgress);
    }
    window.addEventListener('resize', updateTimelineProgress);
    updateTimelineProgress();

    /* ==========================================
       7. CONTACT TERMINAL FORM
       ========================================== */
    const contactForm = document.getElementById('terminal-contact-form');
    const loggerBox = document.getElementById('terminal-logger');
    const dispatchBtn = document.getElementById('dispatch-btn');

    if (contactForm && loggerBox && dispatchBtn) {
        contactForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const formData = new FormData(contactForm);
            const object = Object.fromEntries(formData);
            const json = JSON.stringify(object);

            loggerBox.classList.remove('hidden');
            loggerBox.innerHTML = '';
            dispatchBtn.disabled = true;
            dispatchBtn.textContent = 'TRANSMITTING...';

            const logSequence = [
                { text: 'INITIALIZING TRANSMISSION PROTOCOL...', color: 'text-muted' },
                { text: 'SECURE SOCKET CREATED [PORT 443] -> SSH CONNECTION INITIATED.', color: 'text-secondary' },
                { text: "SENDER IDENTIFIER RESOLVED: name='" + object.name + "'", color: 'text-secondary' },
                { text: "TUNNELLING CHANNEL ESTABLISHED: source='" + object.email + "'", color: 'text-secondary' },
                { text: 'ENCRYPTING DATA CORRIDOR [AES-256 BIT KEY GENERATED]...', color: 'text-muted' },
                { text: 'PACKET SIZE CALCULATION: ' + Math.ceil(object.message.length * 1.25) + ' Bytes payload.', color: 'text-secondary' },
                { text: 'DISPATCHING ENCRYPTED STRINGS...', color: 'text-muted' },
                { text: 'LOG: transmitting envelope payload data segment blocks...', color: 'text-muted' }
            ];

            let lineIndex = 0;

            function printNextLine() {
                if (lineIndex < logSequence.length) {
                    const lineData = logSequence[lineIndex];
                    const p = document.createElement('p');
                    p.className = `logger-line ${lineData.color}`;
                    p.textContent = `Ø kushalraj@ide:~# ${lineData.text}`;
                    loggerBox.appendChild(p);
                    loggerBox.scrollTop = loggerBox.scrollHeight;
                    lineIndex++;
                    setTimeout(printNextLine, 500);
                } else {
                    finishTransmission();
                }
            }

            async function finishTransmission() {
                try {
                    const response = await fetch('https://api.web3forms.com/submit', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            Accept: 'application/json'
                        },
                        body: json
                    });

                    const result = await response.json();

                    const finalMsg = result.success
                        ? { text: 'SUCCESS // PACKET TRANSMITTED AND REGISTERED TO DESTINATION ENDPOINT.', color: 'text-gold' }
                        : { text: 'ERROR // PACKET TRANSMISSION FAILED.', color: 'text-red-500' };

                    const p = document.createElement('p');
                    p.className = `logger-line ${finalMsg.color}`;
                    p.textContent = `Ø kushalraj@ide:~# ${finalMsg.text}`;
                    loggerBox.appendChild(p);

                    const p2 = document.createElement('p');
                    p2.className = 'logger-line text-gold';
                    p2.textContent = 'Ø kushalraj@ide:~# TERMINAL CONNECTION DISCHARGED SECURELY. CLOSED.';
                    loggerBox.appendChild(p2);

                    if (result.success) {
                        setTimeout(() => {
                            const formContainer = contactForm.parentElement;
                            formContainer.innerHTML = `
                                <div class="py-16 text-center space-y-4">
                                    <div class="inline-flex items-center justify-center w-12 h-12 rounded-full border border-[#D4AF37] text-[#D4AF37] text-lg mb-4" style="box-shadow: 0 0 15px rgba(212, 175, 55, 0.4);">✓</div>
                                    <h3 class="text-3xl text-white font-normal uppercase font-bebas">PACKET DISPATCH SUCCESS</h3>
                                    <p class="text-xs text-[#A8988B] font-light font-body tracking-wider mt-2">
                                        Transmission registered successfully. Kushal Raj will respond to your channel soon.
                                    </p>
                                </div>
                            `;
                        }, 1000);
                    }
                } catch (error) {
                    const p = document.createElement('p');
                    p.className = 'logger-line text-red-500';
                    p.textContent = 'Ø kushalraj@ide:~# CRITICAL ERROR: TRANSMISSION TIMEOUT.';
                    loggerBox.appendChild(p);
                    dispatchBtn.disabled = false;
                    dispatchBtn.textContent = 'RETRY DISPATCH';
                }
            }

            setTimeout(printNextLine, 200);
        });
    }
});
