document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('sm-v2-gallery');
    if (!root) return;

    // Глушим любые звуковые эффекты (Audio) из старого script.js, не затрагивая <video>
    if (window.HTMLAudioElement && HTMLAudioElement.prototype) {
        HTMLAudioElement.prototype.play = function () {
            try {
                this.muted = true;
                this.volume = 0;
            } catch (e) { }
            return Promise.resolve();
        };
    }

    if (!document.querySelector('meta[name="pinterest"]')) {
        var pinMeta = document.createElement('meta');
        pinMeta.name = 'pinterest';
        pinMeta.content = 'nopin';
        document.head.appendChild(pinMeta);
    }

    var projects = [];
    var activeTag = 'All';
    var currentIndex = 0;
    var isDragging = false;
    var isScrubbing = false;
    var isHoveringViewport = false;
    var startX = 0;
    var lastX = 0;
    var lastMoveTime = 0;
    var virtualPos = 0;
    var lastRenderedVirtual = 0;
    var velocity = 0;
    var inertiaRaf = null;
    var scrubStep = 34;
    var captionTimer = null;
    var autoplayTimer = null;
    var autoplayDelay = 7000;

    var existingVideoSource = document.querySelector('.sm-bg-video source');
    var libVideoSrc = (existingVideoSource && existingVideoSource.getAttribute('src'))
        ? existingVideoSource.getAttribute('src')
        : 'https://dusteds.github.io/site/bg-video.mp4';

    var indexIconSvg =
        '<svg class="sm-v2-icon" viewBox="0 0 13 9" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="0" y1="2.7" x2="13" y2="2.7" stroke="currentColor" stroke-width="1"/>' +
        '<line x1="0" y1="6.3" x2="13" y2="6.3" stroke="currentColor" stroke-width="1"/>' +
        '</svg>';

    var libraryIconSvg =
        '<svg class="sm-v2-icon" viewBox="0 0 13 9" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="0" y1="1.3" x2="13" y2="1.3" stroke="currentColor" stroke-width="0.95"/>' +
        '<line x1="0" y1="4.5" x2="13" y2="4.5" stroke="currentColor" stroke-width="0.95"/>' +
        '<line x1="0" y1="7.7" x2="13" y2="7.7" stroke="currentColor" stroke-width="0.95"/>' +
        '</svg>';

    var docIconSvg =
        '<svg class="sm-v2-doc-icon" viewBox="0 0 10 12" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M1 1H6.2L9 3.8V11H1V1Z" stroke="currentColor" stroke-width="1" stroke-linejoin="miter"/>' +
        '<path d="M6.2 1V3.8H9" stroke="currentColor" stroke-width="1" stroke-linejoin="miter"/>' +
        '</svg>';

    var headerBar = document.createElement('header');
    headerBar.className = 'sm-v2-header';
    headerBar.innerHTML =
        '<div class="sm-v2-header-left">' +
        '<a href="https://sashamanik.com/" class="sm-v2-brand">Sashamanik.com</a>' +
        '</div>' +
        '<div class="sm-v2-header-center">' +
        '<button type="button" class="sm-v2-nav-btn" id="smV2IndexBtn">' +
        indexIconSvg + '<span>Index,</span>' +
        '</button>' +
        '<button type="button" class="sm-v2-nav-btn" id="smV2LibraryBtn">' +
        libraryIconSvg + '<span>Library</span>' +
        '</button>' +
        '</div>' +
        '<div class="sm-v2-header-right">' +
        '<button type="button" class="sm-v2-nav-btn" id="smV2InfoBtn">' +
        docIconSvg +
        '<span class="sm-v2-label-desktop">Information</span>' +
        '<span class="sm-v2-label-mobile">Info</span>' +
        '</button>' +
        '</div>';
    document.body.appendChild(headerBar);

    root.innerHTML =
        '<div class="sm-v2-stage">' +
        '<div class="sm-v2-frame">' +
        '<div class="sm-v2-viewport" id="smV2Viewport">' +
        '<img id="smV2MainImg" src="" alt="" draggable="false" nopin="nopin" data-pin-nopin="true">' +
        '</div>' +
        '<div class="sm-v2-caption" id="smV2Caption">' +
        '<span class="sm-v2-count" id="smV2Count">00 of 00</span>' +
        '<span class="sm-v2-title" id="smV2Title">LOADING...</span>' +
        '<span class="sm-v2-desc" id="smV2Desc"></span>' +
        '<a href="#" class="sm-v2-more" id="smV2More">[More...]</a>' +
        '</div>' +
        '</div>' +
        '</div>';

    var indexOverlay = document.createElement('div');
    indexOverlay.className = 'sm-v2-index-overlay';
    indexOverlay.id = 'smV2IndexOverlay';
    indexOverlay.innerHTML =
        '<div class="sm-v2-index-sheet" id="smV2IndexSheet">' +
        '<div class="sm-v2-index-mobile-bar" id="smV2IndexMobileBar">' +
        '<button type="button" class="sm-v2-index-mobile-close" id="smV2IndexMobileClose">Index&nbsp;&nbsp;[Close...]</button>' +
        '</div>' +
        '<div class="sm-v2-index-track" id="smV2IndexTrack"></div>' +
        '</div>';
    document.body.appendChild(indexOverlay);

    var libraryOverlay = document.createElement('div');
    libraryOverlay.className = 'sm-v2-library-overlay';
    libraryOverlay.id = 'smV2LibraryOverlay';
    libraryOverlay.innerHTML =
        '<div class="sm-v2-lib-bg">' +
        '<video class="sm-v2-lib-video" id="smV2LibVideo" loop muted playsinline preload="metadata">' +
        '<source src="' + libVideoSrc + '" type="video/mp4">' +
        '</video>' +
        '</div>' +
        '<div class="sm-v2-library-scroll-body" id="smV2LibraryScrollBody">' +
        '<div class="sm-v2-library-inner">' +
        '<div class="sm-v2-library-header">' +
        '<button type="button" class="sm-v2-library-close" id="smV2LibraryClose">Library&nbsp;&nbsp;[Close...]</button>' +
        '</div>' +
        '<div class="sm-v2-library-tags is-empty" id="smV2LibraryTags"></div>' +
        '<div class="sm-v2-library-grid" id="smV2LibraryGrid"></div>' +
        '</div>' +
        '<div class="sm-v2-library-footer" id="smV2LibraryFooter"></div>' +
        '</div>';
    document.body.appendChild(libraryOverlay);

    var infoOverlay = document.createElement('div');
    infoOverlay.className = 'sm-v2-info-overlay';
    infoOverlay.id = 'smV2InfoOverlay';
    infoOverlay.innerHTML =
        '<div class="sm-v2-info-card" id="smV2InfoCard">' +
        '<div class="sm-v2-info-col-title">' +
        docIconSvg + '<span>Information</span>' +
        '</div>' +
        '<div class="sm-v2-info-col-main">' +
        '<p>Sasha Manik — multidisciplinary visual artist, sound &amp; digital archive. Practice spanning visual direction, art, sound design and experimental media.</p>' +
        '<hr>' +
        '<p><b>Archive &amp; Updates</b><br>Selected works, visual studies and audio releases.</p>' +
        '</div>' +
        '<div class="sm-v2-info-col-links">' +
        '<a href="https://sashamanik.com/blog">Blog &#8599;</a>' +
        '<a href="mailto:hello@sashamanik.com">Contact &#8599;</a>' +
        '</div>' +
        '<div class="sm-v2-info-col-close">' +
        '<button type="button" class="sm-v2-info-ok" id="smV2InfoClose">OK</button>' +
        '</div>' +
        '</div>';
    document.body.appendChild(infoOverlay);

    var viewport = document.getElementById('smV2Viewport');
    var mainImg = document.getElementById('smV2MainImg');
    var captionEl = document.getElementById('smV2Caption');
    var countEl = document.getElementById('smV2Count');
    var titleEl = document.getElementById('smV2Title');
    var descEl = document.getElementById('smV2Desc');
    var moreEl = document.getElementById('smV2More');
    var indexBtn = document.getElementById('smV2IndexBtn');
    var indexSheet = document.getElementById('smV2IndexSheet');
    var indexTrack = document.getElementById('smV2IndexTrack');
    var indexMobileClose = document.getElementById('smV2IndexMobileClose');
    var libraryBtn = document.getElementById('smV2LibraryBtn');
    var libraryScrollBody = document.getElementById('smV2LibraryScrollBody');
    var libraryClose = document.getElementById('smV2LibraryClose');
    var libraryTags = document.getElementById('smV2LibraryTags');
    var libraryGrid = document.getElementById('smV2LibraryGrid');
    var libraryFooter = document.getElementById('smV2LibraryFooter');
    var libVideo = document.getElementById('smV2LibVideo');
    var infoBtn = document.getElementById('smV2InfoBtn');
    var infoCard = document.getElementById('smV2InfoCard');
    var infoClose = document.getElementById('smV2InfoClose');

    function isAnyOverlayOpen() {
        return (
            indexOverlay.classList.contains('is-open') ||
            libraryOverlay.classList.contains('is-open') ||
            infoOverlay.classList.contains('is-open')
        );
    }

    function syncScrollLock() {
        var locked = isAnyOverlayOpen();
        document.documentElement.classList.toggle('sm-v2-lock-scroll', locked);
        document.body.classList.toggle('sm-v2-lock-scroll', locked);
    }

    // Упругое потягивание вверх/вниз внутри оверлеев без перезагрузки страницы
    function attachElasticPull(overlayEl, targetEl) {
        if (!overlayEl || !targetEl) return;
        var touchStartY = 0;
        var pullY = 0;
        var isPulling = false;
        var resetTimer = null;

        overlayEl.addEventListener('touchstart', function (e) {
            if (!e.touches.length) return;
            clearTimeout(resetTimer);
            touchStartY = e.touches[0].clientY;
            pullY = 0;
            isPulling = false;
            targetEl.style.transition = 'none';
        }, { passive: true });

        overlayEl.addEventListener('touchmove', function (e) {
            if (!e.touches.length) return;
            var curY = e.touches[0].clientY;
            var dy = curY - touchStartY;
            var atTop = overlayEl.scrollTop <= 0;
            var atBottom = overlayEl.scrollTop + overlayEl.clientHeight >= overlayEl.scrollHeight - 1;

            if ((atTop && dy > 0) || (atBottom && dy < 0)) {
                e.preventDefault();
                isPulling = true;
                var damped = Math.sign(dy) * Math.min(Math.pow(Math.abs(dy), 0.82) * 1.15, 130);
                pullY = damped;
                targetEl.style.transform = 'translate3d(0, ' + damped.toFixed(1) + 'px, 0)';
            } else if (isPulling) {
                isPulling = false;
                pullY = 0;
                targetEl.style.transform = '';
            }
        }, { passive: false });

        function releasePull() {
            if (!isPulling && pullY === 0) {
                targetEl.style.transition = '';
                return;
            }
            isPulling = false;
            pullY = 0;
            targetEl.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1)';
            targetEl.style.transform = 'translate3d(0, 0, 0)';
            resetTimer = setTimeout(function () {
                targetEl.style.transition = '';
                targetEl.style.transform = '';
            }, 380);
        }

        overlayEl.addEventListener('touchend', releasePull, { passive: true });
        overlayEl.addEventListener('touchcancel', releasePull, { passive: true });
    }

    attachElasticPull(indexOverlay, indexSheet);
    attachElasticPull(infoOverlay, infoCard);
    attachElasticPull(libraryOverlay, libraryScrollBody);

    // Фиксируем плейсхолдер NEWSLETTER без мигания UPDATES на мобильном при resize
    function lockNewsletterPlaceholder() {
        if (!libraryFooter) return;
        var protoDesc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'placeholder');
        libraryFooter.querySelectorAll('input[type="email"], input[type="text"], input:not([type])').forEach(function (inp) {
            if (inp.closest('.uc-hidden-form-wrapp')) return;
            if (!inp.dataset.smPlaceholderLocked) {
                inp.dataset.smPlaceholderLocked = '1';
                if (protoDesc && protoDesc.set && protoDesc.get) {
                    var origSetAttr = inp.setAttribute.bind(inp);
                    inp.setAttribute = function (name, val) {
                        if (String(name).toLowerCase() === 'placeholder' && /updates/i.test(String(val))) {
                            val = 'YOUR E-MAIL FOR NEWSLETTER';
                        }
                        return origSetAttr(name, val);
                    };
                    Object.defineProperty(inp, 'placeholder', {
                        configurable: true,
                        get: function () {
                            return protoDesc.get.call(this);
                        },
                        set: function (val) {
                            if (/updates/i.test(String(val))) {
                                val = 'YOUR E-MAIL FOR NEWSLETTER';
                            }
                            protoDesc.set.call(this, val);
                        }
                    });
                }
            }
            if (!/thank\s*you/i.test(inp.placeholder || '')) {
                inp.placeholder = 'YOUR E-MAIL FOR NEWSLETTER';
            }
        });
    }

    // Настройка подвала внутри Library
    function tuneLibraryFooter() {
        if (!libraryFooter) return;

        window.playPostSound = function () { };
        window.playHoverSound = function () { };

        libraryFooter.querySelectorAll('audio').forEach(function (a) {
            a.muted = true;
            a.volume = 0;
            try { a.pause(); } catch (e) { }
        });

        libraryFooter.querySelectorAll('[onmouseenter], [onmouseover], [onclick]').forEach(function (el) {
            ['onmouseenter', 'onmouseover'].forEach(function (attr) {
                var val = el.getAttribute(attr);
                if (val && /sound|audio|play/i.test(val)) {
                    el.removeAttribute(attr);
                }
            });
        });

        libraryFooter.querySelectorAll('input, textarea, button, .t-submit').forEach(function (el) {
            el.style.setProperty('font-family', "'Oswald', sans-serif", 'important');
            el.style.setProperty('font-weight', '700', 'important');
        });

        lockNewsletterPlaceholder();

        libraryFooter.querySelectorAll('button, a, [role="button"], .sm-submit-btn, .sm-arrow-btn, .sm-footer-arrow').forEach(function (el) {
            el.style.setProperty('cursor', 'pointer', 'important');
        });

        // Убираем лишний нижний зазор у обёртки формы
        libraryFooter.querySelectorAll('input').forEach(function (inp) {
            if (inp.closest('.uc-hidden-form-wrapp')) return;
            var p = inp.parentElement;
            for (var i = 0; i < 3 && p && p !== libraryFooter; i++) {
                p.style.setProperty('margin-bottom', '0px', 'important');
                p.style.setProperty('padding-bottom', '0px', 'important');
                p.style.setProperty('min-height', '0px', 'important');
                p = p.parentElement;
            }
        });

        // Копирайт 2026 sasha manik: строчный Instrument Sans Medium, светлый, слегка заблюренный
        libraryFooter.querySelectorAll('*').forEach(function (el) {
            if (el.children.length === 0 && el.textContent && /sasha\s*manik/i.test(el.textContent)) {
                el.classList.add('sm-v2-copyright-blur');
                if (el.parentElement && el.parentElement !== libraryFooter) {
                    el.parentElement.style.setProperty('margin-top', '0px', 'important');
                    el.parentElement.style.setProperty('padding-top', '0px', 'important');
                    el.parentElement.style.setProperty('min-height', '0px', 'important');
                    el.parentElement.style.setProperty('position', 'relative', 'important');
                    el.parentElement.style.setProperty('bottom', 'auto', 'important');
                }
            }
        });
    }

    function cleanTildaBlocks() {
        var wrapper = document.getElementById('sm-block-wrapper');
        if (!wrapper) return;
        var currentRec = wrapper.closest('.t-rec');
        if (!currentRec) return;

        currentRec.style.setProperty('padding-top', '0', 'important');
        currentRec.style.setProperty('padding-bottom', '0', 'important');
        currentRec.style.setProperty('margin-top', '0', 'important');

        var prev = currentRec.previousElementSibling;
        while (prev) {
            if (prev.classList && prev.classList.contains('t-rec')) {
                prev.style.setProperty('height', '0', 'important');
                prev.style.setProperty('min-height', '0', 'important');
                prev.style.setProperty('padding', '0', 'important');
                prev.style.setProperty('margin', '0', 'important');
                prev.style.setProperty('overflow', 'hidden', 'important');
            }
            prev = prev.previousElementSibling;
        }

        var nextBlocks = [];
        var next = currentRec.nextElementSibling;
        while (next) {
            if (next.classList && next.classList.contains('t-rec')) {
                nextBlocks.push(next);
            }
            next = next.nextElementSibling;
        }
        nextBlocks.forEach(function (rec) {
            rec.classList.remove('sm-v2-hidden-rec');
            libraryFooter.appendChild(rec);
        });

        tuneLibraryFooter();
    }

    cleanTildaBlocks();
    window.addEventListener('load', function () {
        cleanTildaBlocks();
        setTimeout(tuneLibraryFooter, 250);
    });

    function pad(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function hideCaption() {
        clearTimeout(captionTimer);
        captionEl.classList.add('is-hidden');
    }

    function revealCaption() {
        clearTimeout(captionTimer);
        captionEl.classList.remove('is-hidden');
    }

    function stopInertia() {
        if (inertiaRaf !== null) {
            cancelAnimationFrame(inertiaRaf);
            inertiaRaf = null;
        }
        velocity = 0;
    }

    function closeIndex() {
        indexOverlay.classList.remove('is-open');
        indexBtn.classList.remove('is-active');
        syncScrollLock();
    }

    function closeLibrary() {
        libraryOverlay.classList.remove('is-open');
        libraryBtn.classList.remove('is-active');
        if (libVideo && !libVideo.paused) {
            libVideo.pause();
        }
        syncScrollLock();
    }

    function closeInfo() {
        infoOverlay.classList.remove('is-open');
        infoBtn.classList.remove('is-active');
        syncScrollLock();
    }

    function applySlideContent(item, idx) {
        mainImg.src = item.img;
        mainImg.alt = item.title;
        countEl.textContent = pad(idx + 1) + ' of ' + pad(projects.length);
        titleEl.textContent = item.title;
        descEl.textContent = item.desc ? ', ' + item.desc : '';
        moreEl.href = item.link;
    }

    function renderSlide(index, animate) {
        if (!projects.length) return;
        var nextIndex = ((index % projects.length) + projects.length) % projects.length;
        var changed = nextIndex !== currentIndex;

        currentIndex = nextIndex;
        var item = projects[currentIndex];

        clearTimeout(captionTimer);

        if (animate && changed) {
            hideCaption();
            captionTimer = setTimeout(function () {
                applySlideContent(item, currentIndex);
                revealCaption();
            }, 60);
        } else {
            applySlideContent(item, currentIndex);
            if (!isScrubbing && inertiaRaf === null) {
                revealCaption();
            }
        }
    }

    function resetAutoplay() {
        clearInterval(autoplayTimer);
        if (projects.length < 2) return;
        autoplayTimer = setInterval(function () {
            if (!isDragging && inertiaRaf === null && !isHoveringViewport && !isAnyOverlayOpen()) {
                renderSlide(currentIndex + 1, true);
            }
        }, autoplayDelay);
    }

    function startInertia() {
        if (Math.abs(velocity) < 0.002) {
            velocity = 0;
            revealCaption();
            resetAutoplay();
            return;
        }

        var maxVel = 0.075;
        if (velocity > maxVel) velocity = maxVel;
        if (velocity < -maxVel) velocity = -maxVel;

        var prevTime = performance.now();

        function step(now) {
            var dt = Math.min(now - prevTime, 50);
            prevTime = now;

            virtualPos += velocity * dt;
            velocity *= Math.pow(0.94, dt / 16.67);

            var targetIdx = Math.round(virtualPos);
            if (targetIdx !== lastRenderedVirtual) {
                lastRenderedVirtual = targetIdx;
                renderSlide(targetIdx, false);
            }

            if (Math.abs(velocity) > 0.0012) {
                inertiaRaf = requestAnimationFrame(step);
            } else {
                inertiaRaf = null;
                velocity = 0;
                revealCaption();
                resetAutoplay();
            }
        }

        inertiaRaf = requestAnimationFrame(step);
    }

    function renderLibraryCards() {
        libraryGrid.innerHTML = '';

        var filtered = activeTag === 'All'
            ? projects
            : projects.filter(function (item) {
                return item.tags.indexOf(activeTag) !== -1;
            });

        filtered.forEach(function (item) {
            var card = document.createElement('a');
            card.className = 'sm-v2-library-card';
            card.href = item.link;

            var tagsHtml = item.tags.length
                ? '<div class="sm-v2-lib-card-meta"><span class="sm-v2-lib-card-tags">' +
                item.tags.map(function (t) {
                    return '<span class="sm-v2-lib-card-tag">#' + escapeHtml(t) + '</span>';
                }).join('') +
                '</span></div>'
                : '';

            var descHtml = item.fullDesc
                ? '<p class="sm-v2-lib-card-desc">' + escapeHtml(item.fullDesc) + '</p>'
                : '';

            card.innerHTML =
                '<img src="' + escapeHtml(item.img) + '" alt="' + escapeHtml(item.title) + '" loading="lazy" draggable="false" nopin="nopin" data-pin-nopin="true">' +
                '<div class="sm-v2-lib-card-body">' +
                '<h3 class="sm-v2-lib-card-title">' + escapeHtml(item.title) + '</h3>' +
                descHtml +
                tagsHtml +
                '</div>';

            libraryGrid.appendChild(card);
        });
    }

    function buildLibraryTags() {
        var uniqueTags = [];
        projects.forEach(function (item) {
            item.tags.forEach(function (t) {
                if (uniqueTags.indexOf(t) === -1) {
                    uniqueTags.push(t);
                }
            });
        });

        libraryTags.innerHTML = '';
        if (!uniqueTags.length) {
            libraryTags.classList.add('is-empty');
            return;
        }

        libraryTags.classList.remove('is-empty');
        var allOptions = ['All'].concat(uniqueTags);

        allOptions.forEach(function (tag) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'sm-v2-tag-btn' + (tag === activeTag ? ' is-active' : '');
            btn.textContent = tag;
            btn.addEventListener('click', function () {
                activeTag = tag;
                var btns = libraryTags.querySelectorAll('.sm-v2-tag-btn');
                btns.forEach(function (b) {
                    b.classList.toggle('is-active', b.textContent === activeTag);
                });
                renderLibraryCards();
            });
            libraryTags.appendChild(btn);
        });
    }

    function buildCollections() {
        indexTrack.innerHTML = '';

        projects.forEach(function (item, idx) {
            var preload = new Image();
            preload.src = item.img;

            var thumb = document.createElement('div');
            thumb.className = 'sm-v2-thumb-item';
            thumb.innerHTML = '<img src="' + escapeHtml(item.img) + '" alt="" draggable="false" nopin="nopin" data-pin-nopin="true">';
            thumb.addEventListener('click', function () {
                stopInertia();
                isScrubbing = false;
                renderSlide(idx, true);
                resetAutoplay();
                closeIndex();
            });
            indexTrack.appendChild(thumb);
        });

        buildLibraryTags();
        renderLibraryCards();
    }

    viewport.addEventListener('mouseenter', function () {
        isHoveringViewport = true;
    });

    viewport.addEventListener('mouseleave', function () {
        isHoveringViewport = false;
    });

    viewport.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        stopInertia();
        isDragging = true;
        isScrubbing = false;
        startX = e.clientX;
        lastX = e.clientX;
        lastMoveTime = performance.now();
        virtualPos = currentIndex;
        lastRenderedVirtual = currentIndex;
    });

    window.addEventListener('mousemove', function (e) {
        if (!isDragging) return;
        var now = performance.now();
        var dx = e.clientX - lastX;
        var dt = Math.max(now - lastMoveTime, 4);
        var slideDelta = dx / scrubStep;

        if (!isScrubbing && Math.abs(e.clientX - startX) >= 5) {
            isScrubbing = true;
            hideCaption();
        }

        virtualPos += slideDelta;
        var instVel = slideDelta / dt;
        velocity = velocity * 0.62 + instVel * 0.38;

        lastX = e.clientX;
        lastMoveTime = now;

        var targetIdx = Math.round(virtualPos);
        if (targetIdx !== lastRenderedVirtual) {
            lastRenderedVirtual = targetIdx;
            renderSlide(targetIdx, false);
        }
    });

    window.addEventListener('mouseup', function (e) {
        if (!isDragging) return;
        isDragging = false;

        if (!isScrubbing && Math.abs(e.clientX - startX) < 6) {
            var rect = viewport.getBoundingClientRect();
            var clickX = e.clientX - rect.left;
            var dir = clickX < rect.width / 2 ? -1 : 1;
            renderSlide(currentIndex + dir, true);
            resetAutoplay();
            return;
        }

        isScrubbing = false;
        if (performance.now() - lastMoveTime > 80) {
            velocity = 0;
        }
        startInertia();
    });

    viewport.addEventListener('touchstart', function (e) {
        if (!e.touches.length) return;
        stopInertia();
        isDragging = true;
        isScrubbing = false;
        startX = e.touches[0].clientX;
        lastX = startX;
        lastMoveTime = performance.now();
        virtualPos = currentIndex;
        lastRenderedVirtual = currentIndex;
    }, { passive: true });

    viewport.addEventListener('touchmove', function (e) {
        if (!isDragging || !e.touches.length) return;
        var now = performance.now();
        var curX = e.touches[0].clientX;
        var dx = curX - lastX;
        var dt = Math.max(now - lastMoveTime, 4);
        var slideDelta = -dx / scrubStep;

        if (!isScrubbing && Math.abs(curX - startX) >= 6) {
            isScrubbing = true;
            hideCaption();
        }

        virtualPos += slideDelta;
        var instVel = slideDelta / dt;
        velocity = velocity * 0.62 + instVel * 0.38;

        lastX = curX;
        lastMoveTime = now;

        var targetIdx = Math.round(virtualPos);
        if (targetIdx !== lastRenderedVirtual) {
            lastRenderedVirtual = targetIdx;
            renderSlide(targetIdx, false);
        }
    }, { passive: true });

    viewport.addEventListener('touchend', function (e) {
        if (!isDragging) return;
        isDragging = false;
        var endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : startX;

        if (!isScrubbing && Math.abs(endX - startX) < 8) {
            var rect = viewport.getBoundingClientRect();
            var tapX = endX - rect.left;
            var dir = tapX < rect.width / 2 ? -1 : 1;
            renderSlide(currentIndex + dir, true);
            resetAutoplay();
            return;
        }

        isScrubbing = false;
        if (performance.now() - lastMoveTime > 80) {
            velocity = 0;
        }
        startInertia();
    });

    indexBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        stopInertia();
        isScrubbing = false;
        closeLibrary();
        closeInfo();
        var opened = indexOverlay.classList.toggle('is-open');
        indexBtn.classList.toggle('is-active', opened);
        if (opened) {
            indexOverlay.scrollTop = 0;
        }
        syncScrollLock();
    });

    indexMobileClose.addEventListener('click', function (e) {
        e.stopPropagation();
        closeIndex();
    });

    indexOverlay.addEventListener('click', function (e) {
        if (!indexSheet.contains(e.target)) {
            closeIndex();
        }
    });

    libraryBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        stopInertia();
        isScrubbing = false;
        closeIndex();
        closeInfo();
        var opened = libraryOverlay.classList.toggle('is-open');
        libraryBtn.classList.toggle('is-active', opened);
        if (opened) {
            libraryOverlay.scrollTop = 0;
            tuneLibraryFooter();
            if (libVideo && window.innerWidth >= 768) {
                libVideo.play().catch(function () { });
            }
        } else if (libVideo && !libVideo.paused) {
            libVideo.pause();
        }
        syncScrollLock();
    });

    libraryClose.addEventListener('click', closeLibrary);

    infoBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        stopInertia();
        isScrubbing = false;
        closeIndex();
        closeLibrary();
        var opened = infoOverlay.classList.toggle('is-open');
        infoBtn.classList.toggle('is-active', opened);
        if (opened) {
            infoOverlay.scrollTop = 0;
        }
        syncScrollLock();
    });

    infoClose.addEventListener('click', closeInfo);

    infoOverlay.addEventListener('click', function (e) {
        if (!infoCard.contains(e.target)) {
            closeInfo();
        }
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeIndex();
            closeLibrary();
            closeInfo();
        }
    });

    fetch('/rss-feed-274103449361.xml')
        .then(function (res) { return res.text(); })
        .then(function (xmlText) {
            var parser = new DOMParser();
            var xml = parser.parseFromString(xmlText, 'text/xml');
            var items = xml.querySelectorAll('item');

            items.forEach(function (item) {
                var title = item.querySelector('title') ? item.querySelector('title').textContent.trim() : 'UNTITLED';
                var link = item.querySelector('link') ? item.querySelector('link').textContent.trim() : '#';
                var img = item.querySelector('enclosure') ? item.querySelector('enclosure').getAttribute('url') : '';
                var rawDesc = item.querySelector('description') ? item.querySelector('description').textContent : '';

                if (!img) {
                    var match = rawDesc.match(/src="([^"]+)"/);
                    img = match ? match[1] : '';
                }

                var plainDesc = rawDesc.replace(/<[^>]*>/g, '').trim();
                var shortDesc = plainDesc.length > 42 ? plainDesc.substring(0, 42).trim() + '…' : plainDesc;
                var fullDesc = plainDesc.length > 130 ? plainDesc.substring(0, 130).trim() + '…' : plainDesc;

                var pubDate = item.querySelector('pubDate') ? item.querySelector('pubDate').textContent : '';
                var dateObj = pubDate ? new Date(pubDate) : null;
                var year = (dateObj && !isNaN(dateObj)) ? dateObj.getFullYear() : '';
                var desc = shortDesc && year ? shortDesc + ', ' + year : (shortDesc || year);

                var tags = [];
                var catNodes = item.querySelectorAll('category');
                catNodes.forEach(function (cat) {
                    var val = cat.textContent ? cat.textContent.trim() : '';
                    if (val && val.toLowerCase() !== 'main' && val.toLowerCase() !== 'featured' && tags.indexOf(val) === -1) {
                        tags.push(val);
                    }
                });

                if (img) {
                    projects.push({
                        title: title,
                        desc: desc,
                        fullDesc: fullDesc,
                        tags: tags,
                        img: img,
                        link: link
                    });
                }
            });

            if (projects.length) {
                var randomStart = Math.floor(Math.random() * projects.length);
                virtualPos = randomStart;
                lastRenderedVirtual = randomStart;
                buildCollections();
                renderSlide(randomStart, false);
                resetAutoplay();
            }
        })
        .catch(function (err) {
            console.log('V2 RSS Error:', err);
        });
});