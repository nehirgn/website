// GSAP 3 ve ScrollTrigger eklentisi kaydı
gsap.registerPlugin(ScrollTrigger);

document.addEventListener('DOMContentLoaded', () => {
    // 1. Eleman referansları
    const video = document.getElementById('hero-video');
    const heroSection = document.getElementById('kapak');
    const navbar = document.getElementById('navbar');
    const navLinks = document.querySelectorAll('.nav-links a');
    const sections = document.querySelectorAll('section[id]');

    const isMobile = window.innerWidth <= 768;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 2. Tercih ve Cihaz Kontrolleri
    if (prefersReducedMotion) {
        // Hareketi azaltma seçildiyse: video oynatılmaz
        if (video) video.pause();
    } else if (isMobile) {
        // Ekran 768px'den darsa: kaydırmaya bağlama, video sessiz ve döngüde oynasın
        if (video) {
            video.autoplay = true;
            video.loop = true;
            video.muted = true;
            video.play().catch(() => {});
        }
    } else if (video && heroSection) {
        // 3. Masaüstü: Video hazır olunca ScrollTrigger başlatma
        const initScrollVideo = () => {
            // Video currentTime kaydırma eşlemesi (pin kullanılmaz, sticky aktif)
            ScrollTrigger.create({
                trigger: heroSection,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
                onUpdate: (self) => {
                    if (video.duration) {
                        video.currentTime = self.progress * video.duration;
                    }
                }
            });

            // 4. Sırayla beliren ve kaybolan 3 overlay metin
            const tl = gsap.timeline({
                scrollTrigger: {
                    trigger: heroSection,
                    start: 'top top',
                    end: 'bottom bottom',
                    scrub: true
                }
            });

            // Metin 1: En başta görünür, kaydırdıkça kaybolur (0 -> 0.25)
            tl.to('.hero-text-1', { opacity: 0, duration: 0.20 }, 0.08)
            // Metin 2: Ortada belirir ve sonra kaybolur (0.32 -> 0.62)
              .fromTo('.hero-text-2', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.32)
              .to('.hero-text-2', { opacity: 0, duration: 0.12 }, 0.50)
            // Metin 3: Sona doğru belirir ve sonra kaybolur (0.68 -> 0.96)
              .fromTo('.hero-text-3', { opacity: 0 }, { opacity: 1, duration: 0.12 }, 0.68)
              .to('.hero-text-3', { opacity: 0, duration: 0.12 }, 0.84);
        };

        // video.readyState >= 1 ise hemen, değilse loadedmetadata olayından sonra
        if (video.readyState >= 1) {
            initScrollVideo();
        } else {
            video.addEventListener('loadedmetadata', initScrollVideo, { once: true });
        }
    }

    // 5. Sabit Menü: İlgili bölüme yumuşakça kaydırma
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const targetId = link.getAttribute('href');
            if (targetId && targetId.startsWith('#')) {
                const targetElement = document.querySelector(targetId);
                if (targetElement) {
                    e.preventDefault();
                    const navHeight = navbar ? navbar.offsetHeight : 0;
                    const elementTop = targetElement.getBoundingClientRect().top + window.pageYOffset;
                    window.scrollTo({
                        top: elementTop - navHeight,
                        behavior: prefersReducedMotion ? 'auto' : 'smooth'
                    });
                }
            }
        });
    });

    // 6. Kaydırmada Aktif Menü Bağlantısını Vurgulama
    window.addEventListener('scroll', () => {
        let currentId = '';
        const navHeight = navbar ? navbar.offsetHeight : 0;
        const scrollPos = window.pageYOffset + navHeight + 80;

        sections.forEach(section => {
            const top = section.offsetTop;
            const height = section.offsetHeight;
            if (scrollPos >= top && scrollPos < top + height) {
                currentId = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${currentId}`) {
                link.classList.add('active');
            }
        });
    });
});
