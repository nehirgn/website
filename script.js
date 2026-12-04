// GSAP 3 ve ScrollTrigger eklentisi kaydı
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

document.addEventListener('DOMContentLoaded', () => {
    // 1. Eleman referansları
    const video = document.getElementById('hero-video');
    const heroSection = document.getElementById('kapak');
    const navbar = document.getElementById('navbar');
    const navToggle = document.getElementById('nav-toggle');
    const navMenu = document.getElementById('nav-links');
    const navLinks = document.querySelectorAll('.nav-links a');
    const logoLink = document.querySelector('.nav-logo');
    const sections = document.querySelectorAll('section[id]');

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 2. Mobil menü aç/kapa kontrolü
    const closeMenu = () => {
        if (!navToggle || !navMenu) return;
        navMenu.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.textContent = '[ MENU ]';
    };

    if (navToggle && navMenu) {
        navToggle.addEventListener('click', () => {
            const isOpen = navMenu.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
            navToggle.textContent = isOpen ? '[ KAPAT ]' : '[ MENU ]';
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') closeMenu();
        });
    }

    // 3. Kapak bölümü: Hareketi azaltma tercihi kontrolü
    if (prefersReducedMotion) {
        if (video) video.pause();
    } else if (heroSection) {
        // Sırayla beliren ve kaybolan 3 kapak metni (video hazır olmasa da çalışır)
        const tl = gsap.timeline({
            scrollTrigger: {
                trigger: heroSection,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
                invalidateOnRefresh: true
            }
        });

        tl.to('.hero-text-1', { opacity: 0, duration: 0.20 }, 0.08)
          .fromTo('.hero-text-2', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.32)
          .to('.hero-text-2', { opacity: 0, duration: 0.12 }, 0.50)
          .fromTo('.hero-text-3', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.68)
          .to('.hero-text-3', { opacity: 0, duration: 0.12 }, 0.84);

        // 4. Masaüstü ve Mobil (iOS Safari dahil) kaydırmaya bağlı video senkronizasyonu
        if (video) {
            video.muted = true;
            video.playsInline = true;
            video.setAttribute('playsinline', '');
            video.setAttribute('webkit-playsinline', '');

            let targetProgress = 0;
            let syncRaf = null;
            let videoPrimed = false;
            let scrollTriggerReady = false;

            const markVideoReady = () => {
                if (video.readyState >= 2 && !video.error) {
                    video.classList.add('is-ready');
                }
            };

            const handleVideoError = () => {
                // Hata durumunda videoyu gizli tut, yedek kapak görseli görünsün
                video.classList.remove('is-ready');
            };

            const syncVideoToScroll = () => {
                syncRaf = null;
                if (!video.duration || Number.isNaN(video.duration) || video.error) return;
                const nextTime = targetProgress * video.duration;
                if (!video.seeking && Math.abs(video.currentTime - nextTime) > 0.015) {
                    video.currentTime = nextTime;
                }
            };

            const scheduleSync = () => {
                if (!syncRaf) {
                    syncRaf = requestAnimationFrame(syncVideoToScroll);
                }
            };

            // iOS Safari'de kaydırma öncesi video kod çözücüyü ilk dokunuşta uyandır
            const primeVideoForIOS = () => {
                if (videoPrimed || video.error) return;
                videoPrimed = true;
                const playPromise = video.play();
                if (playPromise && typeof playPromise.then === 'function') {
                    playPromise.then(() => {
                        video.pause();
                        markVideoReady();
                        scheduleSync();
                    }).catch(() => {});
                }
            };

            window.addEventListener('touchstart', primeVideoForIOS, { once: true, passive: true });
            window.addEventListener('pointerdown', primeVideoForIOS, { once: true, passive: true });

            video.addEventListener('loadeddata', markVideoReady);
            video.addEventListener('canplay', markVideoReady);
            video.addEventListener('seeked', () => {
                markVideoReady();
                // Kaydırma sürdüyse son hedef konuma yakala
                if (video.duration && Math.abs(video.currentTime - targetProgress * video.duration) > 0.03) {
                    scheduleSync();
                }
            });
            video.addEventListener('error', handleVideoError);
            const sourceEl = video.querySelector('source');
            if (sourceEl) sourceEl.addEventListener('error', handleVideoError);

            const initScrollVideo = () => {
                if (scrollTriggerReady) return;
                scrollTriggerReady = true;
                markVideoReady();

                ScrollTrigger.create({
                    trigger: heroSection,
                    start: 'top top',
                    end: 'bottom bottom',
                    scrub: true,
                    invalidateOnRefresh: true,
                    onUpdate: (self) => {
                        targetProgress = self.progress;
                        scheduleSync();
                    }
                });
            };

            if (video.readyState >= 1) {
                initScrollVideo();
            } else {
                video.addEventListener('loadedmetadata', initScrollVideo, { once: true });
                video.load();
            }
        }

        // DevTools veya pencere boyutu değiştiğinde ScrollTrigger'ı yenile
        let resizeTimer;
        window.addEventListener('resize', () => {
            if (window.innerWidth >= 768) closeMenu();
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
        }, { passive: true });
    }

    // 5. Sabit Menü: İlgili bölüme yumuşak kaydırma
    const scrollToTarget = (e, link) => {
        const targetId = link.getAttribute('href');
        if (targetId && targetId.startsWith('#')) {
            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                e.preventDefault();
                closeMenu();
                const navHeight = navbar ? navbar.offsetHeight : 0;
                const elementTop = targetElement.getBoundingClientRect().top + window.pageYOffset;
                window.scrollTo({
                    top: Math.max(0, elementTop - navHeight),
                    behavior: prefersReducedMotion ? 'auto' : 'smooth'
                });
            }
        }
    };

    navLinks.forEach((link) => {
        link.addEventListener('click', (e) => scrollToTarget(e, link));
    });
    if (logoLink) {
        logoLink.addEventListener('click', (e) => scrollToTarget(e, logoLink));
    }

    // 6. Kaydırmada Aktif Menü Bağlantısını Vurgulama (rAF ile performans dostu)
    let scrollTicking = false;
    const updateActiveNav = () => {
        scrollTicking = false;
        const navHeight = navbar ? navbar.offsetHeight : 0;
        const probeY = navHeight + 80;
        let currentId = '';

        sections.forEach((section) => {
            const rect = section.getBoundingClientRect();
            if (rect.top <= probeY && rect.bottom > probeY) {
                currentId = section.getAttribute('id');
            }
        });

        navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${currentId}`);
        });
    };

    window.addEventListener('scroll', () => {
        if (!scrollTicking) {
            scrollTicking = true;
            requestAnimationFrame(updateActiveNav);
        }
    }, { passive: true });

    updateActiveNav();
});
