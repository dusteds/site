(function () {
    var SITE_BASE_URL = 'https://dusteds.github.io/site/';
    var GALLERIES_URL = SITE_BASE_URL + 'galleries.json';
    var LANG_STORAGE_KEY = 'sm_proj_lang';

    function initProjectPage() {
        var root = document.getElementById('sm-project-root');
        if (!root) return;

        var projectId = (root.getAttribute('data-project') || '').trim();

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

        function cleanTildaBlocks() {
            var currentRec = root.closest('.t-rec');
            if (!currentRec) return;

            currentRec.style.setProperty('padding-top', '0', 'important');
            currentRec.style.setProperty('padding-bottom', '0', 'important');
            currentRec.style.setProperty('margin-top', '0', 'important');
            currentRec.style.setProperty('margin-bottom', '0', 'important');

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
        }

        cleanTildaBlocks();
        window.addEventListener('load', cleanTildaBlocks);

        var viewAllIconSvg =
            '<svg class="sm-proj-icon" viewBox="0 0 13 9" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<line x1="0" y1="2.7" x2="13" y2="2.7" stroke="currentColor" stroke-width="1"/>' +
            '<line x1="0" y1="6.3" x2="13" y2="6.3" stroke="currentColor" stroke-width="1"/>' +
            '</svg>';

        var docIconSvg =
            '<svg class="sm-proj-doc-icon" viewBox="0 0 10 12" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<path d="M1 1H6.2L9 3.8V11H1V1Z" stroke="currentColor" stroke-width="1" stroke-linejoin="miter"/>' +
            '<path d="M6.2 1V3.8H9" stroke="currentColor" stroke-width="1" stroke-linejoin="miter"/>' +
            '</svg>';

        var playIconSvg =
            '<svg class="sm-proj-grid-play-icon" viewBox="0 0 8 9" fill="currentColor" xmlns="http://www.w3.org/2000/svg">' +
            '<path d="M1 0.8L7.2 4.5L1 8.2V0.8Z"/>' +
            '</svg>';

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

        function formatMultiline(str) {
            return escapeHtml(str).replace(/\r?\n/g, '<br>');
        }

        function sanitizeUrl(url) {
            var raw = String(url || '').trim();
            if (!raw) return '#';
            if (/^(https?:\/\/|mailto:|\/|\.)/i.test(raw)) {
                return raw.replace(/ /g, '%20');
            }
            if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
                return (SITE_BASE_URL + raw.replace(/^\/+/, '')).replace(/ /g, '%20');
            }
            return '#';
        }

        function getSavedLang() {
            try {
                return localStorage.getItem(LANG_STORAGE_KEY) || '';
            } catch (e) {
                return '';
            }
        }

        function saveLang(lang) {
            try {
                localStorage.setItem(LANG_STORAGE_KEY, lang);
            } catch (e) { }
        }

        var initialTitle = projectId
            ? projectId.replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); })
            : 'Project';

        var headerBar = document.createElement('header');
        headerBar.className = 'sm-proj-header';
        headerBar.innerHTML =
            '<div class="sm-proj-header-left">' +
            '<span class="sm-proj-brand" id="smProjHeaderTitle">' + escapeHtml(initialTitle) + '</span>' +
            '</div>' +
            '<div class="sm-proj-header-center">' +
            '<a href="/" class="sm-proj-nav-btn" id="smProjCloseBtn">[Close...]</a>' +
            '</div>' +
            '<div class="sm-proj-header-right">' +
            '<button type="button" class="sm-proj-nav-btn" id="smProjViewAllBtn">' +
            viewAllIconSvg + '<span>View All</span>' +
            '</button>' +
            '</div>';
        document.body.appendChild(headerBar);

        root.innerHTML =
            '<div class="sm-proj-stage" id="smProjStage">' +
            '<div class="sm-proj-frame" id="smProjFrame">' +
            '<div class="sm-proj-viewport" id="smProjViewport">' +
            '<img class="sm-proj-media" id="smProjMainImg" src="" alt="" draggable="false" nopin="nopin" data-pin-nopin="true" hidden>' +
            '<video class="sm-proj-media" id="smProjMainVideo" autoplay loop muted playsinline webkit-playsinline preload="metadata" hidden></video>' +
            '<div class="sm-proj-embed-wrap" id="smProjEmbedWrap" hidden></div>' +
            '</div>' +
            '<div class="sm-proj-caption" id="smProjCaption">' +
            '<span class="sm-proj-count" id="smProjCount">00 of 00</span>' +
            '<span class="sm-proj-frame-title" id="smProjFrameTitle">LOADING...</span>' +
            '<span class="sm-proj-frame-desc" id="smProjFrameDesc"></span>' +
            '</div>' +
            '</div>' +
            '</div>';

        var bottomBar = document.createElement('div');
        bottomBar.className = 'sm-proj-bottom-bar';
        bottomBar.innerHTML =
            '<button type="button" class="sm-proj-info-btn" id="smProjInfoBtn">' +
            docIconSvg + '<span>Info</span>' +
            '</button>';
        document.body.appendChild(bottomBar);

        var gridOverlay = document.createElement('div');
        gridOverlay.className = 'sm-proj-grid-overlay';
        gridOverlay.id = 'smProjGridOverlay';
        gridOverlay.innerHTML =
            '<div class="sm-proj-grid-scroll-body" id="smProjGridScrollBody">' +
            '<div class="sm-proj-grid-inner">' +
            '<div class="sm-proj-grid-header">' +
            '<button type="button" class="sm-proj-grid-close" id="smProjGridClose">View All&nbsp;&nbsp;[Close...]</button>' +
            '</div>' +
            '<div class="sm-proj-grid" id="smProjGrid"></div>' +
            '</div>' +
            '</div>';
        document.body.appendChild(gridOverlay);

        var infoOverlay = document.createElement('div');
        infoOverlay.className = 'sm-proj-info-overlay';
        infoOverlay.id = 'smProjInfoOverlay';
        infoOverlay.innerHTML =
            '<div class="sm-proj-info-card" id="smProjInfoCard">' +
            '<div class="sm-proj-info-col-title">' +
            '<div class="sm-proj-info-heading">' + docIconSvg + '<span id="smProjInfoTitle"></span></div>' +
            '<div class="sm-proj-info-meta" id="smProjInfoMeta"></div>' +
            '<div class="sm-proj-lang-switch" id="smProjLangSwitch" role="group" aria-label="Language">' +
            '<button type="button" class="sm-proj-lang-btn" data-lang="en">EN</button>' +
            '<span class="sm-proj-lang-sep">/</span>' +
            '<button type="button" class="sm-proj-lang-btn" data-lang="ru">RU</button>' +
            '</div>' +
            '</div>' +
            '<div class="sm-proj-info-col-main" id="smProjInfoMain"></div>' +
            '<div class="sm-proj-info-col-links" id="smProjInfoLinks"></div>' +
            '<div class="sm-proj-info-col-close">' +
            '<button type="button" class="sm-proj-info-ok" id="smProjInfoClose">OK</button>' +
            '</div>' +
            '</div>';
        document.body.appendChild(infoOverlay);

        var headerTitleEl = document.getElementById('smProjHeaderTitle');
        var closeBtn = document.getElementById('smProjCloseBtn');
        var viewAllBtn = document.getElementById('smProjViewAllBtn');
        var stage = document.getElementById('smProjStage');
        var viewport = document.getElementById('smProjViewport');
        var mainImg = document.getElementById('smProjMainImg');
        var mainVideo = document.getElementById('smProjMainVideo');
        var embedWrap = document.getElementById('smProjEmbedWrap');
        var captionEl = document.getElementById('smProjCaption');
        var countEl = document.getElementById('smProjCount');
        var frameTitleEl = document.getElementById('smProjFrameTitle');
        var frameDescEl = document.getElementById('smProjFrameDesc');
        var infoBtn = document.getElementById('smProjInfoBtn');
        var gridScrollBody = document.getElementById('smProjGridScrollBody');
        var gridClose = document.getElementById('smProjGridClose');
        var gridEl = document.getElementById('smProjGrid');
        var infoCard = document.getElementById('smProjInfoCard');
        var infoTitleEl = document.getElementById('smProjInfoTitle');
        var infoMetaEl = document.getElementById('smProjInfoMeta');
        var langSwitchEl = document.getElementById('smProjLangSwitch');
        var infoMainEl = document.getElementById('smProjInfoMain');
        var infoLinksEl = document.getElementById('smProjInfoLinks');
        var infoClose = document.getElementById('smProjInfoClose');

        var projectData = null;
        var items = [];
        var activeLang = 'en';
        var currentIndex = 0;
        var isDragging = false;
        var isScrubbing = false;
        var startX = 0;
        var startY = 0;
        var lastX = 0;
        var lastMoveTime = 0;
        var virtualPos = 0;
        var lastRenderedVirtual = 0;
        var velocity = 0;
        var inertiaRaf = null;
        var scrubStep = 34;
        var captionTimer = null;
        var activeEmbedIndex = -1;
        var gridButtons = [];

        function isAnyOverlayOpen() {
            return (
                gridOverlay.classList.contains('is-open') ||
                infoOverlay.classList.contains('is-open')
            );
        }

        function syncScrollLock() {
            var locked = isAnyOverlayOpen();
            document.documentElement.classList.toggle('sm-proj-lock-scroll', locked);
            document.body.classList.toggle('sm-proj-lock-scroll', locked);
        }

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

        attachElasticPull(gridOverlay, gridScrollBody);
        attachElasticPull(infoOverlay, infoCard);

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

        function closeViewAll() {
            gridOverlay.classList.remove('is-open');
            viewAllBtn.classList.remove('is-active');
            syncScrollLock();
        }

        function closeInfo() {
            infoOverlay.classList.remove('is-open');
            infoBtn.classList.remove('is-active');
            syncScrollLock();
        }

        function clearEmbeds() {
            if (embedWrap) {
                var frames = embedWrap.querySelectorAll('iframe');
                frames.forEach(function (f) {
                    try {
                        f.src = 'about:blank';
                    } catch (e) { }
                    f.remove();
                });
                embedWrap.innerHTML = '';
            }
            activeEmbedIndex = -1;
        }

        function applyEmbedAspect(el, aspectStr) {
            if (!aspectStr) return;
            var match = String(aspectStr).trim().match(/^(\d+(?:\.\d+)?)\s*[/:x]\s*(\d+(?:\.\d+)?)$/i);
            if (!match) return;
            var w = parseFloat(match[1]);
            var h = parseFloat(match[2]);
            if (!(w > 0 && h > 0)) return;

            el.classList.add('has-aspect');
            if (Math.abs(w - 16) < 0.01 && Math.abs(h - 9) < 0.01) {
                el.classList.add('is-aspect-16-9');
            } else if (Math.abs(w - 9) < 0.01 && Math.abs(h - 16) < 0.01) {
                el.classList.add('is-aspect-9-16');
            } else if (w >= h) {
                el.style.width = '100%';
                el.style.height = ((h / w) * 100).toFixed(4) + '%';
            } else {
                el.style.height = '100%';
                el.style.width = ((w / h) * 100).toFixed(4) + '%';
            }
        }

        function showEmbedSlide(idx, item) {
            if (activeEmbedIndex === idx && embedWrap.querySelector('iframe')) {
                return;
            }

            clearEmbeds();

            if (isScrubbing || inertiaRaf !== null) {
                if (item.poster) {
                    var previewImg = document.createElement('img');
                    previewImg.className = 'sm-proj-embed-poster';
                    previewImg.src = sanitizeUrl(item.poster);
                    previewImg.alt = item.title || (projectData && projectData.title) || '';
                    previewImg.draggable = false;
                    applyEmbedAspect(previewImg, item.aspect);
                    embedWrap.appendChild(previewImg);
                }
                return;
            }

            var src = sanitizeUrl(item.src || item.url);
            var frame = document.createElement('iframe');
            frame.className = 'sm-proj-embed-frame';
            applyEmbedAspect(frame, item.aspect);
            frame.src = src;
            frame.title = item.title || (projectData && projectData.title) || 'Embed';
            frame.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
            frame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
            frame.setAttribute('allowfullscreen', '');
            frame.setAttribute('loading', 'lazy');
            activeEmbedIndex = idx;
            embedWrap.appendChild(frame);
        }

        function finalizeActiveEmbed() {
            if (!items.length || isScrubbing || inertiaRaf !== null) return;
            var item = items[currentIndex];
            if (item && String(item.type || 'image').toLowerCase() === 'embed') {
                showEmbedSlide(currentIndex, item);
            }
        }

        function updateGridHighlight(activeIdx) {
            gridButtons.forEach(function (btn, idx) {
                btn.classList.toggle('is-current', idx === activeIdx);
            });
        }

        function applySlideContent(item, idx) {
            var type = String(item.type || 'image').toLowerCase();
            var src = sanitizeUrl(item.src || item.url || item.img);
            var isEmbed = type === 'embed';

            stage.classList.toggle('is-embed', isEmbed);
            viewport.classList.toggle('is-embed', isEmbed);

            if (isEmbed) {
                mainImg.hidden = true;
                if (!mainVideo.paused) mainVideo.pause();
                mainVideo.hidden = true;
                embedWrap.hidden = false;
                showEmbedSlide(idx, item);
            } else if (type === 'video') {
                clearEmbeds();
                mainImg.hidden = true;
                embedWrap.hidden = true;
                if (mainVideo.getAttribute('data-src') !== src) {
                    mainVideo.setAttribute('data-src', src);
                    mainVideo.src = src;
                    if (item.poster) {
                        mainVideo.poster = sanitizeUrl(item.poster);
                    } else {
                        mainVideo.removeAttribute('poster');
                    }
                }
                mainVideo.muted = true;
                mainVideo.loop = true;
                mainVideo.playsInline = true;
                mainVideo.hidden = false;
                mainVideo.play().catch(function () { });
            } else {
                clearEmbeds();
                if (!mainVideo.paused) mainVideo.pause();
                mainVideo.hidden = true;
                embedWrap.hidden = true;
                mainImg.src = src;
                mainImg.alt = item.title || (projectData && projectData.title) || '';
                mainImg.hidden = false;
            }

            countEl.textContent = pad(idx + 1) + ' of ' + pad(items.length);
            frameTitleEl.textContent = item.title || (projectData && projectData.title) || '';
            frameDescEl.textContent = item.desc ? ', ' + item.desc : '';
            updateGridHighlight(idx);
        }

        function renderSlide(index, animate) {
            if (!items.length) return;
            var nextIndex = ((index % items.length) + items.length) % items.length;
            var changed = nextIndex !== currentIndex;

            if (changed && activeEmbedIndex !== -1 && nextIndex !== activeEmbedIndex) {
                clearEmbeds();
            }

            currentIndex = nextIndex;
            var item = items[currentIndex];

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

        function startInertia() {
            if (items.length < 2 || Math.abs(velocity) < 0.002) {
                velocity = 0;
                revealCaption();
                finalizeActiveEmbed();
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
                    finalizeActiveEmbed();
                }
            }

            inertiaRaf = requestAnimationFrame(step);
        }

        function buildGrid() {
            gridEl.innerHTML = '';
            gridButtons = [];

            items.forEach(function (item, idx) {
                var type = String(item.type || 'image').toLowerCase();
                var src = sanitizeUrl(item.src || item.url || item.img);
                var poster = item.poster ? sanitizeUrl(item.poster) : '';

                if (type === 'image' && src !== '#') {
                    var preload = new Image();
                    preload.src = src;
                } else if (poster) {
                    var posterPreload = new Image();
                    posterPreload.src = poster;
                }

                var card = document.createElement('button');
                card.type = 'button';
                card.className = 'sm-proj-grid-item' + (idx === currentIndex ? ' is-current' : '');

                var thumbInner = '';
                if (type === 'image') {
                    thumbInner = '<img src="' + escapeHtml(src) + '" alt="' + escapeHtml(item.title || '') + '" loading="lazy" draggable="false" nopin="nopin" data-pin-nopin="true">';
                } else if (type === 'video') {
                    if (poster) {
                        thumbInner =
                            '<img src="' + escapeHtml(poster) + '" alt="' + escapeHtml(item.title || '') + '" loading="lazy" draggable="false" nopin="nopin" data-pin-nopin="true">' +
                            '<span class="sm-proj-grid-badge">Video</span>';
                    } else {
                        thumbInner =
                            '<video src="' + escapeHtml(src) + '#t=0.1" muted playsinline webkit-playsinline preload="metadata"></video>' +
                            '<span class="sm-proj-grid-badge">Video</span>';
                    }
                } else {
                    if (poster) {
                        thumbInner =
                            '<img src="' + escapeHtml(poster) + '" alt="' + escapeHtml(item.title || '') + '" loading="lazy" draggable="false" nopin="nopin" data-pin-nopin="true">' +
                            '<span class="sm-proj-grid-badge" aria-hidden="true">' + playIconSvg + '</span>';
                    } else {
                        thumbInner =
                            '<div class="sm-proj-grid-placeholder">' +
                            playIconSvg +
                            '<span>' + escapeHtml(item.title || 'Embed') + '</span>' +
                            '</div>';
                    }
                }

                card.innerHTML =
                    '<div class="sm-proj-grid-thumb">' + thumbInner + '</div>' +
                    '<div class="sm-proj-grid-caption">' +
                    '<span class="sm-proj-grid-num">' + pad(idx + 1) + '</span>' +
                    '<span class="sm-proj-grid-name">' + escapeHtml(item.title || '') + '</span>' +
                    '</div>';

                card.addEventListener('click', function () {
                    stopInertia();
                    isScrubbing = false;
                    virtualPos = idx;
                    lastRenderedVirtual = idx;
                    renderSlide(idx, true);
                    closeViewAll();
                });

                gridButtons.push(card);
                gridEl.appendChild(card);
            });
        }

        function applyInfoTheme(theme) {
            if (!theme || typeof theme !== 'object') return;
            if (theme.bg) infoCard.style.setProperty('--sm-info-bg', theme.bg);
            if (theme.text) infoCard.style.setProperty('--sm-info-text', theme.text);
            if (theme.border) infoCard.style.setProperty('--sm-info-border', theme.border);
        }

        function renderInfoText() {
            if (!projectData) return;
            var info = projectData.info || {};
            var langBlock = info[activeLang] || info.en || info.ru || {};

            var langBtns = langSwitchEl.querySelectorAll('.sm-proj-lang-btn');
            langBtns.forEach(function (btn) {
                var langCode = btn.getAttribute('data-lang');
                var hasLang = Boolean(info[langCode]);
                btn.hidden = !hasLang;
                btn.classList.toggle('is-active', langCode === activeLang);
            });

            var sepEl = langSwitchEl.querySelector('.sm-proj-lang-sep');
            if (sepEl) {
                sepEl.hidden = !(info.en && info.ru);
            }
            langSwitchEl.hidden = !(info.en || info.ru);

            var mainParts = [];
            if (langBlock.text) {
                mainParts.push('<p>' + formatMultiline(langBlock.text) + '</p>');
            }
            if (langBlock.credits) {
                var creditsText = Array.isArray(langBlock.credits)
                    ? langBlock.credits.join('\n')
                    : langBlock.credits;
                if (mainParts.length) {
                    mainParts.push('<hr>');
                }
                mainParts.push('<p class="sm-proj-info-credits">' + formatMultiline(creditsText) + '</p>');
            }
            infoMainEl.innerHTML = mainParts.join('');
        }

        function setupInfoOverlay() {
            if (!projectData) return;
            applyInfoTheme(projectData.infoTheme);
            infoTitleEl.textContent = projectData.title || projectId;

            var metaParts = [];
            if (projectData.year) metaParts.push(projectData.year);
            if (Array.isArray(projectData.tags) && projectData.tags.length) {
                metaParts.push(projectData.tags.join(', '));
            }
            infoMetaEl.textContent = metaParts.join(' · ');
            infoMetaEl.hidden = !metaParts.length;

            var info = projectData.info || {};
            var saved = getSavedLang();
            if (saved && info[saved]) {
                activeLang = saved;
            } else if (info.en) {
                activeLang = 'en';
            } else if (info.ru) {
                activeLang = 'ru';
            }

            renderInfoText();

            var links = Array.isArray(info.links) ? info.links : [];
            infoLinksEl.innerHTML = links.map(function (linkItem) {
                var href = sanitizeUrl(linkItem && linkItem.url);
                var label = (linkItem && linkItem.label) ? linkItem.label : href;
                return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(label) + ' &#8599;</a>';
            }).join('');
            infoLinksEl.hidden = !links.length;
        }

        langSwitchEl.addEventListener('click', function (e) {
            var btn = e.target.closest('.sm-proj-lang-btn');
            if (!btn || !projectData) return;
            var lang = btn.getAttribute('data-lang');
            if (!lang || !(projectData.info && projectData.info[lang])) return;
            activeLang = lang;
            saveLang(lang);
            renderInfoText();
        });

        stage.addEventListener('mousedown', function (e) {
            if (e.button !== 0 || isAnyOverlayOpen() || items.length < 2) return;
            if (e.target.closest('a, button, iframe')) return;
            stopInertia();
            isDragging = true;
            isScrubbing = false;
            stage.classList.add('is-scrubbing');
            startX = e.clientX;
            lastX = e.clientX;
            lastMoveTime = performance.now();
            virtualPos = currentIndex;
            lastRenderedVirtual = currentIndex;
        });

        window.addEventListener('blur', function () {
            if (!isDragging) return;
            isDragging = false;
            isScrubbing = false;
            stage.classList.remove('is-scrubbing');
            revealCaption();
            finalizeActiveEmbed();
        });

        window.addEventListener('mousemove', function (e) {
            if (!isDragging) return;
            var now = performance.now();
            var dx = e.clientX - lastX;
            var dt = Math.max(now - lastMoveTime, 4);
            var slideDelta = dx / scrubStep;

            if (!isScrubbing && Math.abs(e.clientX - startX) >= 5) {
                isScrubbing = true;
                stage.classList.add('is-scrubbing');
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
            stage.classList.remove('is-scrubbing');

            if (!isScrubbing && Math.abs(e.clientX - startX) < 6) {
                var rect = stage.getBoundingClientRect();
                var clickX = e.clientX - rect.left;
                var dir = clickX < rect.width / 2 ? -1 : 1;
                renderSlide(currentIndex + dir, true);
                virtualPos = currentIndex;
                lastRenderedVirtual = currentIndex;
                return;
            }

            isScrubbing = false;
            if (performance.now() - lastMoveTime > 80) {
                velocity = 0;
            }
            startInertia();
        });

        stage.addEventListener('touchstart', function (e) {
            if (isAnyOverlayOpen() || items.length < 2) return;
            if (!e.touches || e.touches.length !== 1) {
                isDragging = false;
                isScrubbing = false;
                stage.classList.remove('is-scrubbing');
                return;
            }
            if (e.target.closest('a, button, iframe')) return;
            stopInertia();
            isDragging = true;
            isScrubbing = false;
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            lastX = startX;
            lastMoveTime = performance.now();
            virtualPos = currentIndex;
            lastRenderedVirtual = currentIndex;
        }, { passive: true });

        stage.addEventListener('touchmove', function (e) {
            if (!isDragging) return;
            if (!e.touches || e.touches.length !== 1) {
                isDragging = false;
                isScrubbing = false;
                stage.classList.remove('is-scrubbing');
                revealCaption();
                return;
            }

            var now = performance.now();
            var curX = e.touches[0].clientX;
            var curY = e.touches[0].clientY;
            var dx = curX - lastX;
            var dt = Math.max(now - lastMoveTime, 4);
            var slideDelta = -dx / scrubStep;

            if (!isScrubbing) {
                if (Math.abs(curY - startY) > 10 && Math.abs(curY - startY) > Math.abs(curX - startX)) {
                    isDragging = false;
                    return;
                }
                if (Math.abs(curX - startX) >= 6) {
                    isScrubbing = true;
                    stage.classList.add('is-scrubbing');
                    hideCaption();
                }
            }

            if (!isScrubbing) {
                lastX = curX;
                lastMoveTime = now;
                return;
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

        stage.addEventListener('touchend', function (e) {
            if (!isDragging) return;
            isDragging = false;
            stage.classList.remove('is-scrubbing');

            var touch = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : null;
            var endX = touch ? touch.clientX : startX;
            var endY = touch ? touch.clientY : startY;

            if (!isScrubbing && Math.abs(endX - startX) < 8 && Math.abs(endY - startY) < 10) {
                var rect = stage.getBoundingClientRect();
                var tapX = endX - rect.left;
                var dir = tapX < rect.width / 2 ? -1 : 1;
                renderSlide(currentIndex + dir, true);
                virtualPos = currentIndex;
                lastRenderedVirtual = currentIndex;
                return;
            }

            isScrubbing = false;
            if (performance.now() - lastMoveTime > 80) {
                velocity = 0;
            }
            startInertia();
        }, { passive: true });

        stage.addEventListener('touchcancel', function () {
            isDragging = false;
            isScrubbing = false;
            stage.classList.remove('is-scrubbing');
            revealCaption();
            finalizeActiveEmbed();
        }, { passive: true });

        closeBtn.addEventListener('click', function (e) {
            e.preventDefault();
            window.location.href = '/';
        });

        viewAllBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            stopInertia();
            isScrubbing = false;
            closeInfo();
            var opened = gridOverlay.classList.toggle('is-open');
            viewAllBtn.classList.toggle('is-active', opened);
            if (opened) {
                gridOverlay.scrollTop = 0;
                updateGridHighlight(currentIndex);
            }
            syncScrollLock();
        });

        gridClose.addEventListener('click', function (e) {
            e.stopPropagation();
            closeViewAll();
        });

        gridOverlay.addEventListener('click', function (e) {
            if (!e.target.closest('.sm-proj-grid-item, .sm-proj-grid-close')) {
                closeViewAll();
            }
        });

        infoBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            stopInertia();
            isScrubbing = false;
            closeViewAll();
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
                closeViewAll();
                closeInfo();
                return;
            }

            if (isAnyOverlayOpen() || items.length < 2) return;

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stopInertia();
                renderSlide(currentIndex - 1, true);
                virtualPos = currentIndex;
                lastRenderedVirtual = currentIndex;
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                stopInertia();
                renderSlide(currentIndex + 1, true);
                virtualPos = currentIndex;
                lastRenderedVirtual = currentIndex;
            }
        });

        function showErrorState(msg) {
            countEl.textContent = '00 of 00';
            frameTitleEl.textContent = msg;
            frameDescEl.textContent = '';
            revealCaption();
        }

        if (!projectId) {
            showErrorState('MISSING DATA-PROJECT');
            return;
        }

        fetch(GALLERIES_URL + '?v=' + Date.now(), { cache: 'no-store' })
            .then(function (res) {
                if (!res.ok) {
                    throw new Error('HTTP ' + res.status);
                }
                return res.json();
            })
            .then(function (data) {
                var project = data && data[projectId];
                if (!project) {
                    showErrorState('PROJECT NOT FOUND');
                    return;
                }

                projectData = project;
                items = Array.isArray(project.items) ? project.items : [];
                headerTitleEl.textContent = project.title || initialTitle;

                setupInfoOverlay();

                if (!items.length) {
                    showErrorState('NO ITEMS');
                    return;
                }

                buildGrid();
                virtualPos = 0;
                lastRenderedVirtual = 0;
                renderSlide(0, false);
            })
            .catch(function (err) {
                console.log('V2 Project Error:', err);
                showErrorState('FAILED TO LOAD');
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initProjectPage);
    } else {
        initProjectPage();
    }
})();
