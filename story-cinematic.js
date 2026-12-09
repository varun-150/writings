/* ============================================================
   ABHINAYAM — CINEMATIC STORYTELLING ENGINE
   GSAP + ScrollTrigger + Lenis + Canvas Particles + Web Audio
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
    // --------------------------------------------------------
    // 0. REDUCED MOTION DETECTION
    // --------------------------------------------------------
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // --------------------------------------------------------
    // 1. LENIS SMOOTH SCROLL
    // --------------------------------------------------------
    const lenis = new Lenis({
        duration: prefersReducedMotion ? 0.01 : 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: !prefersReducedMotion,
        touchMultiplier: 1.25,
        infinite: false,
    });

    // Lenis is advanced by the GSAP ticker below; do not start a second RAF loop.

    // Save reading progress to localStorage
    const pathParts = window.location.pathname.split('/');
    const rawFileName = pathParts[pathParts.length - 1];
    const storyId = decodeURIComponent(rawFileName).replace('.html', '').trim();
    
    lenis.on('scroll', (e) => {
        if (e.limit <= 0) return;
        const progress = Math.min(100, Math.round((e.scroll / e.limit) * 100));
        
        // Find current chapter
        const chapters = document.querySelectorAll('.chapter-section');
        let activeChapterTitle = 'Introduction';
        chapters.forEach(ch => {
            const rect = ch.getBoundingClientRect();
            if (rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2) {
                const titleEl = ch.querySelector('.chapter-title');
                if (titleEl) {
                    activeChapterTitle = titleEl.textContent.trim();
                }
            }
        });

        const titleEl = document.querySelector('.landing-title');
        const storyTitle = titleEl ? titleEl.textContent.trim() : document.title.split('—')[0].split('|')[0].trim();
        
        try {
            localStorage.setItem(`wr-progress-${storyId}`, JSON.stringify({
                id: storyId,
                title: storyTitle,
                percentage: progress,
                chapter: activeChapterTitle,
                url: window.location.href,
                timestamp: Date.now()
            }));
        } catch (error) {
            // Reading progress is optional; private browsing/storage restrictions must not break reading.
        }
    });

    // Sync GSAP ScrollTrigger with Lenis
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);


    // --------------------------------------------------------
    // 2. PRELOADER
    // --------------------------------------------------------
    const preloader = document.getElementById('preloader');

    let preloaderDismissed = false;
    function hidePreloader() {
        if (preloaderDismissed) return;
        preloaderDismissed = true;
        initLandingAnimations();
        if (preloader) {
            preloader.classList.add('loaded');
            preloader.style.display = 'none';
        }
    }
    hidePreloader();

    // 3. LANDING ANIMATIONS
    // --------------------------------------------------------
    function initLandingAnimations() {
        const supporting = ['#landing-tag', '#landing-subtitle', '#landing-meta', '#begin-btn'];
        const elements = [...supporting, '#landing-title', '#scroll-hint'];
        if (prefersReducedMotion) {
            gsap.set(elements, { opacity: 1, y: 0, clearProps: 'transform' });
            return;
        }
        gsap.set(elements, { opacity: 1, y: 0 });
        gsap.set(supporting, { y: 14 });
        gsap.set('#scroll-hint', { y: 8 });
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.to('#landing-tag', { y: 0, duration: 0.36 }, 0)
          .to('#landing-subtitle', { y: 0, duration: 0.4 }, 0.05)
          .to('#landing-meta', { y: 0, duration: 0.4 }, 0.1)
          .to('#begin-btn', { y: 0, duration: 0.4 }, 0.15)
          .to('#scroll-hint', { y: 0, duration: 0.45 }, 0.24);
    }

    // 4. CURSOR GLOW
    // --------------------------------------------------------
    const cursorGlow = document.getElementById('cursor-glow');

    if (cursorGlow && !prefersReducedMotion && window.matchMedia('(pointer: fine)').matches) {
        window.addEventListener('mousemove', (e) => {
            gsap.to(cursorGlow, {
                left: e.clientX,
                top: e.clientY,
                duration: 0.9,
                ease: 'power3.out'
            });
        });
    }


    // --------------------------------------------------------
    // 5. BOOK COVER 3D PARALLAX
    // --------------------------------------------------------
    const cover3d = document.getElementById('cover-3d');
    const coverSheen = cover3d ? cover3d.querySelector('.cover-sheen') : null;

    if (cover3d && !prefersReducedMotion) {
        cover3d.addEventListener('mousemove', (e) => {
            const rect = cover3d.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const cx = rect.width / 2;
            const cy = rect.height / 2;

            const rotX = -(y - cy) / 14;
            const rotY = (x - cx) / 14;

            gsap.to(cover3d, {
                rotationX: rotX,
                rotationY: rotY,
                transformPerspective: 1200,
                ease: 'power3.out',
                duration: 0.6
            });

            // Dynamic light leak
            if (coverSheen) {
                const px = (x / rect.width) * 100;
                coverSheen.style.background = `linear-gradient(${120 - px / 3}deg,
                    rgba(255,255,255,0) 30%,
                    rgba(255,255,255,${0.03 + (y / rect.height) * 0.06}) 45%,
                    rgba(255,255,255,${0.14 * (x / rect.width)}) 50%,
                    rgba(255,255,255,0.03) 55%,
                    rgba(255,255,255,0) 70%)`;
            }
        });

        cover3d.addEventListener('mouseleave', () => {
            gsap.to(cover3d, {
                rotationX: 4,
                rotationY: -6,
                ease: 'power3.out',
                duration: 0.8
            });
            if (coverSheen) coverSheen.style.background = '';
        });
    }


    // --------------------------------------------------------
    // 6. BEGIN STORY FLOW
    // --------------------------------------------------------
    const beginBtn = document.getElementById('begin-btn');
    const storyWrapper = document.getElementById('story-wrapper');
    const landingSection = document.getElementById('landing');
    const header = document.getElementById('main-header');
    const sidebar = document.getElementById('sidebar-nav');

    // The landing page hides these controls visually; keep them out of the Tab order until opened.
    if (storyWrapper) storyWrapper.inert = true;
    if (header) header.inert = true;
    if (sidebar) sidebar.inert = true;

    function startStoryFlow() {
        // Activate the reader and expose only its visible navigation controls.
        if (storyWrapper) {
            storyWrapper.inert = false;
            storyWrapper.classList.add('active');
        }
        if (header) {
            header.inert = false;
            header.classList.add('visible');
        }
        if (sidebar) {
            sidebar.inert = false;
            sidebar.classList.add('visible');
        }

        // Move keyboard focus from the soon-to-hide landing CTA into the reader navigation.
        const firstChapterControl = header ? header.querySelector('.chapter-dot') : null;
        if (firstChapterControl) firstChapterControl.focus({ preventScroll: true });

        // Set first chapter theme
        const firstCh = document.querySelector('.chapter-section');
        const firstTheme = firstCh ? firstCh.getAttribute('data-chapter-theme') : 'sunset';
        applyChapterTheme(firstTheme);

        // Cinematic landing exit
        if (!prefersReducedMotion) {
            gsap.to(landingSection, {
                opacity: 0,
                scale: 1.04,
                duration: 1.5,
                ease: 'power2.inOut',
                onComplete: () => {
                    landingSection.classList.add('exiting');
                    landingSection.style.display = 'none';

                    // Initialize all scroll-based animations after story is visible
                    initScrollAnimations();
                }
            });

            const firstCh = document.querySelector('.chapter-section');
            const firstChId = firstCh ? '#' + firstCh.id : '#ch1';
            lenis.scrollTo(firstChId, {
                duration: 2.5,
                easing: (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
                offset: 0,
            });
        } else {
            landingSection.style.display = 'none';
            initScrollAnimations();
            const firstCh = document.querySelector('.chapter-section');
            const firstChId = firstCh ? '#' + firstCh.id : '#ch1';
            lenis.scrollTo(firstChId, { immediate: true });
        }
    }

    if (beginBtn) {
        beginBtn.addEventListener('click', startStoryFlow);
    }


    // --------------------------------------------------------
    // 7. CANVAS PARTICLE SYSTEM
    // --------------------------------------------------------
    const canvas = document.getElementById('particle-canvas');
    const ctx = canvas ? canvas.getContext('2d') : null;
    let particles = [];
    let particleColor = { r: 47, g: 91, b: 234 }; // Default cobalt shader blue
    let targetParticleColor = { r: 47, g: 91, b: 234 };
    let particleAnimFrame = null;

    // Chapter particle configs
    const chapterParticles = {
        landing:  { r: 47, g: 91, b: 234,  count: 40, sizeMax: 2.5, drift: 0.15, opacityMax: 0.4 },
        sunset:   { r: 47, g: 91, b: 234,  count: 50, sizeMax: 3,   drift: 0.2,  opacityMax: 0.35 },
        midnight: { r: 47, g: 91, b: 234, count: 35, sizeMax: 2,   drift: 0.08, opacityMax: 0.45 },
        cosmic:   { r: 47, g: 91, b: 234, count: 60, sizeMax: 2.5, drift: 0.12, opacityMax: 0.5 },
        gold:     { r: 47, g: 91, b: 234,  count: 45, sizeMax: 2.8, drift: 0.18, opacityMax: 0.38 },
        lavender: { r: 47, g: 91, b: 234, count: 40, sizeMax: 2.2, drift: 0.1,  opacityMax: 0.42 },
        calmness: { r: 47, g: 91, b: 234, count: 40, sizeMax: 2.2, drift: 0.1,  opacityMax: 0.42 },
        romance:  { r: 47, g: 91, b: 234, count: 45, sizeMax: 2.5, drift: 0.15, opacityMax: 0.40 },
        tension:  { r: 47, g: 91, b: 234,  count: 50, sizeMax: 3,   drift: 0.22, opacityMax: 0.35 },
        fear:     { r: 47, g: 91, b: 234, count: 35, sizeMax: 2,   drift: 0.08, opacityMax: 0.45 },
        sadness:  { r: 47, g: 91, b: 234, count: 40, sizeMax: 2.5, drift: 0.1,  opacityMax: 0.45 },
        instability: { r: 47, g: 91, b: 234, count: 45, sizeMax: 2.8, drift: 0.18, opacityMax: 0.38 },
        violence: { r: 47, g: 91, b: 234,  count: 50, sizeMax: 3.2, drift: 0.25, opacityMax: 0.40 },
        curiosity: { r: 47, g: 91, b: 234, count: 40, sizeMax: 2.2, drift: 0.12, opacityMax: 0.45 },
        release:  { r: 47, g: 91, b: 234, count: 35, sizeMax: 2,   drift: 0.08, opacityMax: 0.40 },
        resolution: { r: 47, g: 91, b: 234,  count: 40, sizeMax: 2.5, drift: 0.15, opacityMax: 0.40 },
        isolation: { r: 47, g: 91, b: 234, count: 30, sizeMax: 2,   drift: 0.05, opacityMax: 0.45 }
    };

    function initParticles() {
        if (!canvas || !ctx || prefersReducedMotion) return;

        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        const config = chapterParticles.landing;
        createParticleField(config);
        animateParticles();
    }

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function createParticleField(config) {
        particles = [];
        const count = Math.min(config.count, 60); // Performance cap
        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: 0.5 + Math.random() * config.sizeMax,
                speedX: (Math.random() - 0.5) * config.drift,
                speedY: (Math.random() - 0.5) * config.drift * 0.6 - 0.05, // slight upward drift
                opacity: Math.random() * config.opacityMax,
                opacityTarget: Math.random() * config.opacityMax,
                opacitySpeed: 0.002 + Math.random() * 0.005,
                phase: Math.random() * Math.PI * 2
            });
        }
    }

    function animateParticles() {
        if (!ctx) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Smoothly interpolate particle color
        particleColor.r += (targetParticleColor.r - particleColor.r) * 0.02;
        particleColor.g += (targetParticleColor.g - particleColor.g) * 0.02;
        particleColor.b += (targetParticleColor.b - particleColor.b) * 0.02;

        const r = Math.round(particleColor.r);
        const g = Math.round(particleColor.g);
        const b = Math.round(particleColor.b);

        particles.forEach(p => {
            p.phase += 0.008;

            // Gentle sine drift
            p.x += p.speedX + Math.sin(p.phase) * 0.15;
            p.y += p.speedY + Math.cos(p.phase * 0.7) * 0.08;

            // Breathing opacity
            p.opacity += (p.opacityTarget - p.opacity) * 0.01;
            if (Math.abs(p.opacity - p.opacityTarget) < 0.01) {
                p.opacityTarget = Math.random() * 0.4;
            }

            // Wrap around edges
            if (p.x < -10) p.x = canvas.width + 10;
            if (p.x > canvas.width + 10) p.x = -10;
            if (p.y < -10) p.y = canvas.height + 10;
            if (p.y > canvas.height + 10) p.y = -10;

            // Draw
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.opacity})`;
            ctx.fill();

            // Glow halo for larger particles
            if (p.size > 1.5) {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size * 3, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.opacity * 0.08})`;
                ctx.fill();
            }
        });

        particleAnimFrame = requestAnimationFrame(animateParticles);
    }

    function updateParticleTheme(themeName) {
        const config = chapterParticles[themeName] || chapterParticles.landing;
        targetParticleColor = { r: config.r, g: config.g, b: config.b };
    }

    // Initialize particles immediately
    initParticles();


    // --------------------------------------------------------
    // 8. EMOTIONAL THEME ENGINE
    // --------------------------------------------------------
    let currentTheme = 'landing';

    function applyChapterTheme(themeName) {
        if (themeName === currentTheme) return;
        currentTheme = themeName;

        // Apply CSS data attribute to body for theme vars
        document.body.setAttribute('data-chapter-theme', themeName);

        // Update particle colors
        updateParticleTheme(themeName);
    }


    // --------------------------------------------------------
    // 9. SCROLL ANIMATIONS ENGINE
    // --------------------------------------------------------
    function initScrollAnimations() {
        initChapterEntrances();
        initContentBlockAnimations();
        initWordReveals();
        initSeparatorAnimations();
        initProgressBar();
        initScrollSpy();
    }

    // ---- Chapter Entrance Animations ----
    function initChapterEntrances() {
        const chapters = document.querySelectorAll('.chapter-section');

        chapters.forEach((chapter) => {
            const intro = chapter.querySelector('.chapter-intro-inner');
            const watermark = chapter.querySelector('.chapter-watermark');
            const numLabel = chapter.querySelector('.chapter-num-label');
            const title = chapter.querySelector('.chapter-title');
            const synopsis = chapter.querySelector('.chapter-synopsis');
            const scrollCue = chapter.querySelector('.chapter-scroll-cue');

            if (!intro) return;

            if (prefersReducedMotion) {
                // Just show everything
                gsap.set([numLabel, title, synopsis, scrollCue], { opacity: 1 });
                return;
            }

            // Set initial states
            gsap.set(numLabel, { opacity: 0, y: 20 });
            gsap.set(title, { opacity: 0, y: 40, scale: 0.95 });
            gsap.set(synopsis, { opacity: 0, y: 20 });
            gsap.set(scrollCue, { opacity: 0 });
            if (watermark) gsap.set(watermark, { opacity: 0, scale: 3 });

            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: chapter,
                    start: 'top 80%',
                    end: 'top 20%',
                    toggleActions: 'play none none reverse',
                }
            });

            if (watermark) {
                tl.to(watermark, {
                    opacity: 1,
                    scale: 1,
                    duration: 2,
                    ease: 'power2.out'
                }, 0);
            }

            tl.to(numLabel, {
                opacity: 1, y: 0, duration: 0.8, ease: 'power3.out'
            }, 0.3)
            .to(title, {
                opacity: 1, y: 0, scale: 1, duration: 1.2, ease: 'power3.out'
            }, 0.5)
            .to(synopsis, {
                opacity: 1, y: 0, duration: 1, ease: 'power3.out'
            }, 0.9)
            .to(scrollCue, {
                opacity: 0.6, duration: 1.2, ease: 'power2.out'
            }, 1.3);
        });
    }

    // ---- Content Block Varied Animations ----
    function initContentBlockAnimations() {
        const blocks = document.querySelectorAll('.content-block:not(.scene-separator):not(.special-reveal):not(.quote-block)');

        blocks.forEach((block, index) => {
            if (prefersReducedMotion) {
                gsap.set(block, { opacity: 1 });
                return;
            }

            // Determine animation type based on block content
            const isDialogue = block.classList.contains('dialogue-block');

            if (isDialogue) {
                // Dialogue: slide in from left
                gsap.set(block, { opacity: 0, x: -30, filter: 'blur(4px)' });

                ScrollTrigger.create({
                    trigger: block,
                    start: 'top 85%',
                    onEnter: () => {
                        gsap.to(block, {
                            opacity: 1, x: 0, filter: 'blur(0px)',
                            duration: 1, ease: 'power3.out',
                            overwrite: 'auto'
                        });

                        // Stagger dialogue items
                        const items = block.querySelectorAll('.dialogue-item');
                        gsap.fromTo(items, {
                            opacity: 0, y: 15
                        }, {
                            opacity: 1, y: 0,
                            duration: 0.7,
                            stagger: 0.15,
                            ease: 'power3.out',
                            delay: 0.3
                        });
                    },
                    onEnterBack: () => {
                        gsap.to(block, {
                            opacity: 1, x: 0, filter: 'blur(0px)',
                            duration: 0.6, ease: 'power3.out', overwrite: 'auto'
                        });
                    }
                });
            } else {
                // Standard paragraph: blur + fade up with varied direction
                const direction = index % 3 === 0 ? 35 : index % 3 === 1 ? 25 : 40;

                gsap.set(block, { opacity: 0, y: direction, filter: 'blur(6px)' });

                ScrollTrigger.create({
                    trigger: block,
                    start: 'top 88%',
                    onEnter: () => {
                        gsap.to(block, {
                            opacity: 1, y: 0, filter: 'blur(0px)',
                            duration: 1.2 + (index % 3) * 0.15,
                            ease: 'power3.out',
                            overwrite: 'auto'
                        });
                    },
                    onEnterBack: () => {
                        gsap.to(block, {
                            opacity: 1, y: 0, filter: 'blur(0px)',
                            duration: 0.7, ease: 'power3.out', overwrite: 'auto'
                        });
                    }
                });
            }
        });

        // Quotes: scale up from center with glow
        const quotes = document.querySelectorAll('.quote-block');
        quotes.forEach(q => {
            if (prefersReducedMotion) { gsap.set(q, { opacity: 1 }); return; }

            gsap.set(q, { opacity: 0, scale: 0.92, filter: 'blur(6px)' });

            ScrollTrigger.create({
                trigger: q,
                start: 'top 82%',
                onEnter: () => {
                    gsap.to(q, {
                        opacity: 1, scale: 1, filter: 'blur(0px)',
                        duration: 1.4, ease: 'power3.out', overwrite: 'auto'
                    });
                },
                onEnterBack: () => {
                    gsap.to(q, {
                        opacity: 1, scale: 1, filter: 'blur(0px)',
                        duration: 0.8, ease: 'power3.out', overwrite: 'auto'
                    });
                }
            });
        });
    }

    // ---- Word-by-Word Scroll-Linked Reveals ----
    function initWordReveals() {
        const reveals = document.querySelectorAll('[data-reveal="word"]');

        reveals.forEach(container => {
            if (prefersReducedMotion) {
                gsap.set(container, { opacity: 1 });
                const wordEls = container.querySelectorAll('.word');
                wordEls.forEach(w => w.classList.add('visible'));
                return;
            }

            // Find all .word-reveal text containers
            const wordContainers = container.querySelectorAll('.word-reveal');

            wordContainers.forEach(wc => {
                // Split text into individual words
                const text = wc.textContent.trim();
                const words = text.split(/\s+/);
                wc.innerHTML = words.map(w => `<span class="word">${w}</span>`).join(' ');
            });

            // First, fade in the main thought
            const mainP = container.querySelector('.lone-thought > p:first-child');
            if (mainP) {
                gsap.set(mainP, { opacity: 0, y: 15 });

                ScrollTrigger.create({
                    trigger: container,
                    start: 'top 75%',
                    onEnter: () => {
                        gsap.to(mainP, {
                            opacity: 1, y: 0, duration: 1.2, ease: 'power3.out'
                        });
                    },
                    onEnterBack: () => {
                        gsap.to(mainP, {
                            opacity: 1, y: 0, duration: 0.6, ease: 'power3.out'
                        });
                    }
                });
            }

            // Word-by-word scroll-linked reveal for the dim thought
            const allWords = container.querySelectorAll('.word');
            if (allWords.length > 0) {
                gsap.set(container, { opacity: 1 });

                // Create a scroll-scrubbed animation for each word
                const wordTl = gsap.timeline({
                    scrollTrigger: {
                        trigger: container,
                        start: 'top 65%',
                        end: 'bottom 35%',
                        scrub: 0.8,
                    }
                });

                allWords.forEach((word, i) => {
                    wordTl.to(word, {
                        opacity: 1,
                        duration: 0.1,
                        ease: 'none'
                    }, i * 0.08);
                });
            }
        });
    }

    // ---- Separator Animations ----
    function initSeparatorAnimations() {
        const seps = document.querySelectorAll('.scene-separator');

        seps.forEach(sep => {
            if (prefersReducedMotion) { gsap.set(sep, { opacity: 0.4 }); return; }

            gsap.set(sep, { opacity: 0 });

            const lines = sep.querySelectorAll('.separator-line');
            const diamond = sep.querySelector('.separator-diamond');

            gsap.set(lines, { scaleX: 0 });
            if (diamond) gsap.set(diamond, { scale: 0, rotation: 0 });

            ScrollTrigger.create({
                trigger: sep,
                start: 'top 85%',
                onEnter: () => {
                    gsap.to(sep, { opacity: 0.5, duration: 0.5 });
                    gsap.to(lines, { scaleX: 1, duration: 1, ease: 'power3.out', stagger: 0.1 });
                    if (diamond) gsap.to(diamond, { scale: 1, rotation: 45, duration: 0.8, ease: 'back.out(2)', delay: 0.3 });
                }
            });
        });
    }

    // ---- Progress Bar ----
    function initProgressBar() {
        const progressBar = document.getElementById('progress-bar');

        gsap.to(progressBar, {
            width: '100%',
            ease: 'none',
            scrollTrigger: {
                trigger: document.body,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
            }
        });
    }

    // ---- ScrollSpy (Chapter Navigation) ----
    function initScrollSpy() {
        const chapters = document.querySelectorAll('.chapter-section');
        const dots = document.querySelectorAll('.chapter-dot');
        const sidebarItems = document.querySelectorAll('.sidebar-item');

        chapters.forEach((chapter, index) => {
            const theme = chapter.getAttribute('data-chapter-theme');

            ScrollTrigger.create({
                trigger: chapter,
                start: 'top 50%',
                end: 'bottom 50%',
                onEnter: () => {
                    activateChapter(index, theme);
                },
                onEnterBack: () => {
                    activateChapter(index, theme);
                }
            });
        });

        function activateChapter(index, theme) {
            // Theme transition
            applyChapterTheme(theme);

            // Update nav dots
            dots.forEach((dot, i) => {
                const current = i === index;
                dot.classList.toggle('active', current);
                if (current) dot.setAttribute('aria-current', 'step');
                else dot.removeAttribute('aria-current');
            });

            // Update sidebar
            sidebarItems.forEach((item, i) => {
                const current = i === index;
                item.classList.toggle('active', current);
                if (current) item.setAttribute('aria-current', 'step');
                else item.removeAttribute('aria-current');
            });
        }

        // Click handlers for navigation
        dots.forEach(dot => {
            dot.addEventListener('click', () => {
                const target = dot.getAttribute('data-target');
                ensureStoryVisible();
                lenis.scrollTo(target, { duration: 2, offset: 0 });
            });
        });

        sidebarItems.forEach(item => {
            item.addEventListener('click', () => {
                const target = item.getAttribute('data-target');
                ensureStoryVisible();
                lenis.scrollTo(target, { duration: 2, offset: 0 });
            });
        });
    }

    function ensureStoryVisible() {
        if (!storyWrapper.classList.contains('active')) {
            startStoryFlow();
        }
    }


    // --------------------------------------------------------
    // 10. FOCUS MODE
    // --------------------------------------------------------
    const focusBtn = document.getElementById('focus-btn');
    const focusOnIcon = focusBtn ? focusBtn.querySelector('.icon-focus-on') : null;
    const focusOffIcon = focusBtn ? focusBtn.querySelector('.icon-focus-off') : null;

    if (focusBtn) {
        focusBtn.setAttribute('aria-pressed', String(document.body.classList.contains('focus-active')));
        focusBtn.addEventListener('click', () => {
            const isActive = document.body.classList.toggle('focus-active');
            focusBtn.setAttribute('aria-pressed', String(isActive));

            if (focusOnIcon && focusOffIcon) {
                focusOnIcon.classList.toggle('icon-hidden', isActive);
                focusOffIcon.classList.toggle('icon-hidden', !isActive);
            }

            if (!isActive) {
                header.classList.remove('focus-peek');
            }
        });

        // Reveal header on hover near top in focus mode
        window.addEventListener('mousemove', (e) => {
            if (document.body.classList.contains('focus-active')) {
                header.classList.toggle('focus-peek', e.clientY < 70);
            }
        });
    }


    // --------------------------------------------------------
    // 11. REPLAY EXPERIENCE
    // --------------------------------------------------------
    const replayBtn = document.getElementById('replay-btn');

    if (replayBtn) {
        replayBtn.addEventListener('click', () => {
            // Re-show landing
            landingSection.style.display = '';
            landingSection.classList.remove('exiting');

            gsap.to(landingSection, {
                opacity: 1,
                scale: 1,
                duration: 1.2,
                ease: 'power3.out'
            });

            // Hide and disable the reader controls before returning focus to the landing CTA.
            storyWrapper.classList.remove('active');
            storyWrapper.inert = true;
            header.classList.remove('visible');
            header.inert = true;
            sidebar.classList.remove('visible');
            sidebar.inert = true;
            document.body.classList.remove('focus-active');
            if (focusBtn) {
                focusBtn.setAttribute('aria-pressed', 'false');
                if (focusOnIcon && focusOffIcon) {
                    focusOnIcon.classList.remove('icon-hidden');
                    focusOffIcon.classList.add('icon-hidden');
                }
            }
            if (beginBtn) beginBtn.focus({ preventScroll: true });

            // Reset theme
            document.body.removeAttribute('data-chapter-theme');
            currentTheme = 'landing';
            updateParticleTheme('landing');

            // Scroll to top
            lenis.scrollTo(0, { immediate: true });

            // Kill existing ScrollTriggers and recreate on next begin
            ScrollTrigger.getAll().forEach(st => st.kill());
            initProgressBar(); // Keep progress bar
        });
    }


    // --------------------------------------------------------
    // 13. PERFORMANCE: Visibility Change
    // --------------------------------------------------------
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (particleAnimFrame) {
                cancelAnimationFrame(particleAnimFrame);
                particleAnimFrame = null;
            }
        } else {
            if (!particleAnimFrame && !prefersReducedMotion && ctx) {
                animateParticles();
            }
        }
    });


    // --------------------------------------------------------
    // 14. HEADER BRAND CLICK → Scroll to Top
    // --------------------------------------------------------
    const headerBrand = document.getElementById('header-brand');
    if (headerBrand) {
        headerBrand.addEventListener('click', () => {
            lenis.scrollTo(0, { duration: 2 });
        });
        headerBrand.style.cursor = 'pointer';
    }

});
