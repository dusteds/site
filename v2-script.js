(function () {
    var isInitialized = false;

    function init() {
        var root = document.getElementById('sm-v2-gallery');
        if (!root || isInitialized || root.dataset.smV2Initialized === '1') return;
        isInitialized = true;
        root.dataset.smV2Initialized = '1';

        if (!document.querySelector('meta[name="pinterest"]')) {
            var pinMeta = document.createElement('meta');
            pinMeta.name = 'pinterest';
            pinMeta.content = 'nopin';
            document.head.appendChild(pinMeta);
        }

        var viewportContent = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no';
        var viewportMeta = document.querySelector('meta[name="viewport"]');
        if (viewportMeta) {
            viewportMeta.setAttribute('content', viewportContent);
        } else {
            viewportMeta = document.createElement('meta');
            viewportMeta.name = 'viewport';
            viewportMeta.content = viewportContent;
            document.head.appendChild(viewportMeta);
        }

        document.addEventListener('gesturestart', function (e) {
            e.preventDefault();
        }, { passive: false });

        document.addEventListener('gesturechange', function (e) {
            e.preventDefault();
        }, { passive: false });

        document.addEventListener('touchmove', function (e) {
            if (e.touches && e.touches.length > 1) {
                e.preventDefault();
            }
        }, { passive: false });

        var projects = [];
        var libraryItems = [];
        var renderedLibraryEntries = [];
        var galleriesData = null;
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
        var justifyRaf = null;
        var lastRowBreakKey = '';
        var scrubStep = 34;
        var captionTimer = null;
        var autoplayTimer = null;
        var autoplayDelay = 7000;

        var SITE_BASE_URL = 'https://dusteds.github.io/site/';
        var GALLERIES_URL = SITE_BASE_URL + 'galleries.json';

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
            '<img id="smV2MainImg" alt="" draggable="false" nopin="nopin" data-pin-nopin="true">' +
            '</div>' +
            '<div class="sm-v2-caption is-hidden" id="smV2Caption">' +
            '<span class="sm-v2-count" id="smV2Count"></span>' +
            '<span class="sm-v2-title" id="smV2Title"></span>' +
            '<span class="sm-v2-desc" id="smV2Desc"></span>' +
            '<a href="#" class="sm-v2-more" id="smV2More" hidden>[More...]</a>' +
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
                var damped = Math.sign(dy) * Math.min(Math.pow(Math.abs(dy), 0.78) * 0.85, 115);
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

    // Форма подписки (прокси в скрытый блок Тильды .uc-hidden-form-wrapp) и форматирование копирайта
    function initFooterForm() {
        var copyrightSpan = document.querySelector('.copyright span');
        if (copyrightSpan && /sasha\s*manik/i.test(copyrightSpan.textContent || '')) {
            copyrightSpan.textContent = '© 2026 Sasha Manik';
        }

        var formWrap = document.querySelector('.subscribe-form');
        var emailInput = document.querySelector('.custom-email-input');
        var submitBtn = document.querySelector('.custom-submit-button');
        if (!emailInput || !submitBtn || emailInput.dataset.smV2Bound) return;

        emailInput.dataset.smV2Bound = '1';
        var defaultPlaceholder = 'YOUR E-MAIL FOR NEWSLETTER';
        emailInput.placeholder = defaultPlaceholder;

        function submitNewsletter() {
            var val = (emailInput.value || '').trim();
            var isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

            if (!isValid) {
                if (formWrap) {
                    formWrap.classList.add('is-error');
                    setTimeout(function () { formWrap.classList.remove('is-error'); }, 1200);
                }
                emailInput.focus();
                return;
            }

            var hiddenWrap = document.querySelector('.uc-hidden-form-wrapp');
            if (hiddenWrap) {
                var tildaInput = hiddenWrap.querySelector('input[type="email"], input[name="Email"], input[name="email"], input.t-input');
                var tildaSubmit = hiddenWrap.querySelector('.t-submit, button[type="submit"], input[type="submit"]');
                if (tildaInput && tildaSubmit) {
                    tildaInput.value = val;
                    tildaInput.dispatchEvent(new Event('input', { bubbles: true }));
                    tildaInput.dispatchEvent(new Event('change', { bubbles: true }));
                    tildaSubmit.click();
                }
            }

            emailInput.value = '';
            emailInput.placeholder = 'THANK YOU!';
            setTimeout(function () {
                emailInput.placeholder = defaultPlaceholder;
            }, 3500);
        }

        submitBtn.addEventListener('click', function (e) {
            e.preventDefault();
            submitNewsletter();
        });

        emailInput.addEventListener('keydown', function (e) {
            if (e.key === 'Enter') {
                e.preventDefault();
                submitNewsletter();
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

        // Переносим в Library только видимый подвал, оставляя скрытую форму Тильды на месте
        var nextBlocks = [];
        var next = currentRec.nextElementSibling;
        while (next) {
            if (next.classList && next.classList.contains('t-rec') && !next.classList.contains('uc-hidden-form-wrapp')) {
                nextBlocks.push(next);
            }
            next = next.nextElementSibling;
        }
        nextBlocks.forEach(function (rec) {
            rec.classList.remove('sm-v2-hidden-rec');
            libraryFooter.appendChild(rec);
        });

        initFooterForm();
    }

    cleanTildaBlocks();
    window.addEventListener('load', cleanTildaBlocks);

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

    function encodeMediaPath(url) {
        if (/^data:/i.test(url)) return url;
        try {
            return encodeURI(decodeURI(url));
        } catch (e) {
            return encodeURI(url);
        }
    }

    function resolveMediaUrl(url) {
        var raw = String(url || '').trim();
        if (!raw) return '';
        if (/^(https?:\/\/|\/\/|data:|\/)/i.test(raw)) {
            return encodeMediaPath(raw);
        }
        return encodeMediaPath(SITE_BASE_URL + raw.replace(/^\.\//, '').replace(/^\/+/, ''));
    }

    function getIndexThumbUrl(url) {
        var raw = String(url || '').trim();
        if (!raw || /\/-\//.test(raw)) return url;
        var match = raw.match(/^(https?:\/\/)static\.(tildacdn\.[^/]+)(\/[^?#]+)\/([^/?#]+(?:[?#].*)?)$/i);
        if (!match) return url;
        return match[1] + 'thb.' + match[2] + match[3] + '/-/resize/400x/' + match[4];
    }

    function getMediaFileName(url) {
        var raw = String(url || '').trim().split(/[?#]/)[0];
        if (!raw) return '';
        var idx = raw.lastIndexOf('/');
        var name = idx !== -1 ? raw.slice(idx + 1) : raw;
        try {
            return decodeURIComponent(name).toLowerCase();
        } catch (e) {
            return name.toLowerCase();
        }
    }

    function sanitizeHref(url, fallback) {
        var raw = String(url || '').trim();
        if (!raw) return fallback || '#';
        if (/^(https?:\/\/|mailto:|\/|\.)/i.test(raw)) {
            return raw;
        }
        return fallback || '#';
    }

    function normalizePath(url) {
        var raw = String(url || '').trim();
        if (!raw || raw === '#') return '';
        try {
            var parsed = new URL(raw, window.location.origin);
            return (parsed.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
        } catch (e) {
            return raw.replace(/^https?:\/\/[^/]+/i, '').split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase() || '/';
        }
    }

    function mergeTags() {
        var result = [];
        var seen = {};
        for (var i = 0; i < arguments.length; i++) {
            var list = arguments[i];
            if (!Array.isArray(list)) continue;
            list.forEach(function (t) {
                var clean = String(t || '').trim();
                if (!clean) return;
                var key = clean.toLowerCase();
                if (!seen[key]) {
                    seen[key] = true;
                    result.push(clean);
                }
            });
        }
        return result;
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
        syncScrollLock();
    }

    function closeInfo() {
        infoOverlay.classList.remove('is-open');
        infoBtn.classList.remove('is-active');
        syncScrollLock();
    }

    function applySlideContent(item, idx) {
        if (mainImg.getAttribute('src') !== item.img) {
            mainImg.src = item.img;
        }
        mainImg.alt = item.title;
        countEl.textContent = pad(idx + 1) + ' of ' + pad(projects.length);
        titleEl.textContent = item.title;
        descEl.textContent = item.desc ? ', ' + item.desc : '';
        moreEl.href = item.link;
        moreEl.hidden = false;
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

    function buildLibraryItems() {
        libraryItems = [];
        var seenSrc = {};
        var rssEntries = [];

        projects.forEach(function (item) {
            var src = resolveMediaUrl(item.img);
            if (!src || seenSrc[src]) return;
            seenSrc[src] = true;
            var libItem = {
                mediaType: 'image',
                src: src,
                poster: '',
                title: item.title,
                fullDesc: item.fullDesc,
                tags: mergeTags(item.tags),
                link: item.link
            };
            libraryItems.push(libItem);
            rssEntries.push({
                rssItem: item,
                libItem: libItem,
                fileName: getMediaFileName(src)
            });
        });

        if (!galleriesData || typeof galleriesData !== 'object') return;

        Object.keys(galleriesData).forEach(function (projectId) {
            var project = galleriesData[projectId];
            if (!project || !Array.isArray(project.items)) return;

            var projectLink = sanitizeHref(project.url, '/' + projectId);
            if (projectLink === '#') projectLink = '/' + projectId;
            var projectTitle = project.title ? String(project.title).trim() : projectId;

            var normTitle = projectTitle.toLowerCase();
            var normLink = normalizePath(projectLink);
            var normIdPath = '/' + String(projectId || '').trim().toLowerCase();
            var matchedEntries = rssEntries.filter(function (entry) {
                var rssTitle = String(entry.rssItem.title || '').trim().toLowerCase();
                var rssPath = normalizePath(entry.rssItem.link);
                var titleMatch = Boolean(normTitle && rssTitle && rssTitle === normTitle);
                var linkMatch = Boolean(rssPath && rssPath !== '/' && (rssPath === normLink || rssPath === normIdPath));
                return titleMatch || linkMatch;
            });

            var matchedRssTags = [];
            matchedEntries.forEach(function (entry) {
                matchedRssTags = mergeTags(matchedRssTags, entry.rssItem.tags);
                entry.libItem.tags = mergeTags(entry.libItem.tags, project.tags);
            });
            var baseTags = mergeTags(project.tags, matchedRssTags);

            project.items.forEach(function (frame) {
                if (!frame) return;
                var type = String(frame.type || 'image').toLowerCase();
                var mediaType = 'image';
                var src = '';
                var poster = frame.poster ? resolveMediaUrl(frame.poster) : '';

                if (type === 'embed') {
                    if (!poster) return;
                    mediaType = 'image';
                    src = poster;
                } else if (type === 'video') {
                    mediaType = 'video';
                    src = resolveMediaUrl(frame.src || frame.url);
                } else {
                    mediaType = 'image';
                    src = resolveMediaUrl(frame.src || frame.url || frame.img);
                }

                if (!src || seenSrc[src]) return;

                var frameFileName = getMediaFileName(src);
                var isCoverDuplicate = matchedEntries.some(function (entry) {
                    return entry.fileName && frameFileName && entry.fileName === frameFileName;
                });
                if (isCoverDuplicate) return;

                seenSrc[src] = true;

                var frameTitle = frame.title ? String(frame.title).trim() : '';
                var frameDesc = frame.desc ? String(frame.desc).trim() : '';
                var cardDesc = '';
                if (frameDesc) {
                    cardDesc = (frameTitle && frameTitle !== projectTitle)
                        ? frameTitle + ' — ' + frameDesc
                        : frameDesc;
                } else if (frameTitle && frameTitle !== projectTitle) {
                    cardDesc = frameTitle;
                } else if (project.year) {
                    cardDesc = String(project.year);
                }

                var frameTags = mergeTags(baseTags, frame.tags);

                libraryItems.push({
                    mediaType: mediaType,
                    src: src,
                    poster: poster,
                    title: projectTitle || frameTitle || projectId,
                    fullDesc: cardDesc,
                    tags: frameTags,
                    link: projectLink
                });
            });

            var rawInfoImg = project.infoImage || (project.info && project.info.infoImage);
            if (rawInfoImg) {
                var infoImgSrc = resolveMediaUrl(rawInfoImg);
                if (infoImgSrc && !seenSrc[infoImgSrc]) {
                    seenSrc[infoImgSrc] = true;
                    libraryItems.push({
                        mediaType: 'image',
                        src: infoImgSrc,
                        poster: '',
                        title: projectTitle,
                        fullDesc: project.year ? String(project.year) : '',
                        tags: baseTags,
                        link: projectLink
                    });
                }
            }
        });
    }

    function clampRatio(r) {
        if (!isFinite(r) || r <= 0) return 1;
        return Math.max(0.2, Math.min(5, r));
    }

    function layoutLibraryJustified() {
        if (justifyRaf !== null) {
            cancelAnimationFrame(justifyRaf);
            justifyRaf = null;
        }
        if (!renderedLibraryEntries.length) {
            libraryGrid.innerHTML = '';
            lastRowBreakKey = '';
            return;
        }

        var isMobile = window.innerWidth <= 767;
        var gap = isMobile ? 18 : 38;
        var targetH = isMobile
            ? 190
            : Math.max(230, Math.min(290, window.innerHeight * 0.27));
        var fallbackWidth = Math.max(window.innerWidth - (isMobile ? 28 : 56), 220);
        var containerWidth = libraryGrid.clientWidth || fallbackWidth;

        var rows = [];
        var currentRow = [];
        var sumRatios = 0;

        for (var i = 0; i < renderedLibraryEntries.length; i++) {
            var entry = renderedLibraryEntries[i];
            var projectedWidth = (sumRatios + entry.ratio) * targetH + currentRow.length * gap;

            if (currentRow.length > 0 && projectedWidth > containerWidth) {
                var hBefore = (containerWidth - (currentRow.length - 1) * gap) / sumRatios;
                var hWith = (containerWidth - currentRow.length * gap) / (sumRatios + entry.ratio);

                if (Math.abs(hWith - targetH) < Math.abs(hBefore - targetH) && hWith >= targetH * 0.65) {
                    currentRow.push(entry);
                    sumRatios += entry.ratio;
                    rows.push({ items: currentRow, sumRatios: sumRatios, full: true });
                    currentRow = [];
                    sumRatios = 0;
                } else {
                    rows.push({ items: currentRow, sumRatios: sumRatios, full: true });
                    currentRow = [entry];
                    sumRatios = entry.ratio;
                }
            } else {
                currentRow.push(entry);
                sumRatios += entry.ratio;
            }
        }

        if (currentRow.length > 0) {
            var naturalWidth = sumRatios * targetH + (currentRow.length - 1) * gap;
            rows.push({
                items: currentRow,
                sumRatios: sumRatios,
                full: naturalWidth > containerWidth
            });
        }

        var breakKey = rows.map(function (r) { return r.items.length; }).join(',') + ':' + (isMobile ? 'm' : 'd');
        var needsReparent = breakKey !== lastRowBreakKey || libraryGrid.children.length !== rows.length;

        if (needsReparent) {
            lastRowBreakKey = breakKey;
            libraryGrid.innerHTML = '';
        }

        for (var rIdx = 0; rIdx < rows.length; rIdx++) {
            var rowData = rows[rIdx];
            var rowCount = rowData.items.length;
            var availableWidth = Math.max(1, containerWidth - (rowCount - 1) * gap);
            var rawRowH = availableWidth / rowData.sumRatios;
            var rowHeight = rowData.full
                ? (rowCount === 1 ? Math.min(targetH * 1.45, rawRowH) : rawRowH)
                : Math.min(targetH, rawRowH);
            var isExactFlush = rowData.full && (rowCount > 1 || rawRowH <= targetH * 1.45);
            var roundedH = Math.max(40, Math.round(rowHeight));

            var rowEl = needsReparent ? document.createElement('div') : libraryGrid.children[rIdx];
            if (needsReparent) {
                rowEl.className = 'sm-v2-library-row';
            }

            var usedW = 0;
            for (var j = 0; j < rowCount; j++) {
                var itemEntry = rowData.items[j];
                var itemW = (isExactFlush && j === rowCount - 1)
                    ? Math.max(1, availableWidth - usedW)
                    : Math.max(1, Math.round(itemEntry.ratio * rowHeight));
                usedW += itemW;

                itemEntry.card.style.width = itemW + 'px';
                itemEntry.card.style.height = roundedH + 'px';

                if (needsReparent) {
                    rowEl.appendChild(itemEntry.card);
                }
            }

            if (needsReparent) {
                libraryGrid.appendChild(rowEl);
            }
        }
    }

    function scheduleJustifyLayout() {
        if (justifyRaf !== null) return;
        justifyRaf = requestAnimationFrame(layoutLibraryJustified);
    }

    function renderLibraryCards() {
        libraryGrid.innerHTML = '';
        renderedLibraryEntries = [];
        lastRowBreakKey = '';

        var activeTagKey = activeTag.toLowerCase();
        var filtered = activeTag === 'All'
            ? libraryItems
            : libraryItems.filter(function (item) {
                return item.tags.some(function (t) {
                    return t.toLowerCase() === activeTagKey;
                });
            });

        filtered.forEach(function (item) {
            var card = document.createElement('a');
            card.className = 'sm-v2-library-card';
            card.href = item.link;
            if (item.title) {
                card.title = item.fullDesc ? item.title + ' — ' + item.fullDesc : item.title;
            }

            var entry = {
                card: card,
                ratio: 1
            };
            renderedLibraryEntries.push(entry);

            var isRemoved = false;
            function removeBrokenEntry() {
                if (isRemoved) return;
                isRemoved = true;
                var idx = renderedLibraryEntries.indexOf(entry);
                if (idx !== -1) {
                    renderedLibraryEntries.splice(idx, 1);
                }
                if (card.parentNode) {
                    card.parentNode.removeChild(card);
                }
                lastRowBreakKey = '';
                scheduleJustifyLayout();
            }

            var mediaEl;
            if (item.mediaType === 'video') {
                mediaEl = document.createElement('video');
                if (item.poster) mediaEl.poster = item.poster;
                mediaEl.autoplay = true;
                mediaEl.loop = true;
                mediaEl.muted = true;
                mediaEl.playsInline = true;
                mediaEl.setAttribute('autoplay', '');
                mediaEl.setAttribute('loop', '');
                mediaEl.setAttribute('muted', '');
                mediaEl.setAttribute('playsinline', '');
                mediaEl.setAttribute('webkit-playsinline', '');
                mediaEl.preload = 'metadata';
                mediaEl.addEventListener('loadedmetadata', function () {
                    if (!isRemoved && mediaEl.videoWidth > 0 && mediaEl.videoHeight > 0) {
                        entry.ratio = clampRatio(mediaEl.videoWidth / mediaEl.videoHeight);
                        scheduleJustifyLayout();
                    }
                });
                mediaEl.addEventListener('error', removeBrokenEntry);
                mediaEl.src = item.src;
                if (mediaEl.error) {
                    removeBrokenEntry();
                    return;
                }
                if (mediaEl.readyState >= 1 && mediaEl.videoWidth > 0 && mediaEl.videoHeight > 0) {
                    entry.ratio = clampRatio(mediaEl.videoWidth / mediaEl.videoHeight);
                }
            } else {
                mediaEl = document.createElement('img');
                mediaEl.alt = item.title || '';
                mediaEl.draggable = false;
                mediaEl.setAttribute('nopin', 'nopin');
                mediaEl.setAttribute('data-pin-nopin', 'true');
                mediaEl.addEventListener('load', function () {
                    if (!isRemoved && mediaEl.naturalWidth > 0 && mediaEl.naturalHeight > 0) {
                        entry.ratio = clampRatio(mediaEl.naturalWidth / mediaEl.naturalHeight);
                        scheduleJustifyLayout();
                    }
                });
                mediaEl.addEventListener('error', removeBrokenEntry);
                mediaEl.src = item.src;
                if (mediaEl.complete) {
                    if (mediaEl.naturalWidth > 0 && mediaEl.naturalHeight > 0) {
                        entry.ratio = clampRatio(mediaEl.naturalWidth / mediaEl.naturalHeight);
                    } else {
                        removeBrokenEntry();
                        return;
                    }
                }
            }

            card.appendChild(mediaEl);
        });

        layoutLibraryJustified();
    }

    function buildLibraryTags() {
        var uniqueTags = [];
        var seenTagKeys = {};
        libraryItems.forEach(function (item) {
            item.tags.forEach(function (t) {
                var key = t.toLowerCase();
                if (!seenTagKeys[key]) {
                    seenTagKeys[key] = true;
                    uniqueTags.push(t);
                }
            });
        });

        if (activeTag !== 'All' && !seenTagKeys[activeTag.toLowerCase()]) {
            activeTag = 'All';
        }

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
            btn.className = 'sm-v2-tag-btn' + (tag.toLowerCase() === activeTag.toLowerCase() ? ' is-active' : '');
            btn.textContent = tag;
            btn.addEventListener('click', function () {
                activeTag = tag;
                var btns = libraryTags.querySelectorAll('.sm-v2-tag-btn');
                btns.forEach(function (b) {
                    b.classList.toggle('is-active', b.textContent.toLowerCase() === activeTag.toLowerCase());
                });
                renderLibraryCards();
            });
            libraryTags.appendChild(btn);
        });
    }

    function refreshLibrary() {
        buildLibraryItems();
        buildLibraryTags();
        renderLibraryCards();
    }

    function buildIndex() {
        indexTrack.innerHTML = '';

        projects.forEach(function (item, idx) {
            var preload = new Image();
            preload.src = item.img;

            var thumb = document.createElement('div');
            thumb.className = 'sm-v2-thumb-item';

            var imgEl = document.createElement('img');
            imgEl.alt = '';
            imgEl.draggable = false;
            imgEl.setAttribute('nopin', 'nopin');
            imgEl.setAttribute('data-pin-nopin', 'true');

            var thumbUrl = getIndexThumbUrl(item.img);
            imgEl.addEventListener('error', function () {
                if (imgEl.dataset.fallbackDone === '1') return;
                imgEl.dataset.fallbackDone = '1';
                if (item.img && imgEl.getAttribute('src') !== item.img) {
                    imgEl.src = item.img;
                }
            });
            imgEl.src = thumbUrl;

            thumb.appendChild(imgEl);
            thumb.addEventListener('click', function () {
                stopInertia();
                isScrubbing = false;
                renderSlide(idx, true);
                resetAutoplay();
                closeIndex();
            });
            indexTrack.appendChild(thumb);
        });
    }

    function buildCollections() {
        buildIndex();
        refreshLibrary();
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
            initFooterForm();
            layoutLibraryJustified();
        }
        syncScrollLock();
    });

    window.addEventListener('resize', scheduleJustifyLayout);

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

    fetch(GALLERIES_URL + '?v=' + Date.now(), { cache: 'no-store' })
        .then(function (res) {
            if (!res.ok) {
                throw new Error('HTTP ' + res.status);
            }
            return res.json();
        })
        .then(function (data) {
            galleriesData = (data && typeof data === 'object') ? data : {};
            refreshLibrary();
        })
        .catch(function (err) {
            console.log('V2 Galleries Error:', err);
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
                        img: resolveMediaUrl(img),
                        link: link
                    });
                }
            });

            if (projects.length) {
                buildCollections();
                var startIdx = Math.floor(Math.random() * projects.length);
                virtualPos = startIdx;
                lastRenderedVirtual = startIdx;
                renderSlide(startIdx, false);
                resetAutoplay();
            } else {
                refreshLibrary();
            }
        })
        .catch(function (err) {
            console.log('V2 RSS Error:', err);
        });
    }

    if (document.readyState !== 'loading') {
        init();
    } else {
        document.addEventListener('DOMContentLoaded', init);
    }
})();