(function () {
    var SITE_BASE_URL = 'https://dusteds.github.io/site/';
    var GALLERIES_URL = SITE_BASE_URL + 'galleries.json';
    var LANG_STORAGE_KEY = 'sm_proj_lang';
    var VIEW_ALL_HASH = '#all';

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
            '<svg class="sm-proj-doc-icon" viewBox="0 0 11 14" fill="none" xmlns="http://www.w3.org/2000/svg">' +
            '<path d="M1.5 1.5H6.5L9.5 4.5V12.5H1.5V1.5Z" stroke="currentColor" stroke-width="1" stroke-linejoin="miter"/>' +
            '<path d="M6.5 1.5V4.5H9.5" stroke="currentColor" stroke-width="1" stroke-linejoin="miter"/>' +
            '</svg>';

        var playIconSvg =
            '<svg class="sm-proj-grid-play-icon" viewBox="0 0 8 9" fill="currentColor" xmlns="http://www.w3.org/2000/svg">' +
            '<path d="M1 0.8L7.2 4.5L1 8.2V0.8Z"/>' +
            '</svg>';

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

        function hasViewAllHash() {
            return (window.location.hash || '').toLowerCase() === VIEW_ALL_HASH;
        }

        function setViewAllHash(active) {
            try {
                var target = window.location.pathname + window.location.search + (active ? VIEW_ALL_HASH : '');
                if (window.location.pathname + window.location.search + window.location.hash !== target) {
                    window.history.replaceState(null, '', target);
                }
            } catch (e) {
                if (active) {
                    if (!hasViewAllHash()) {
                        window.location.hash = 'all';
                    }
                } else if (hasViewAllHash()) {
                    window.location.hash = '';
                }
            }
        }

        function getCachedProject(key) {
            try {
                var raw = sessionStorage.getItem(key);
                if (!raw) return null;
                var parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    return { raw: raw, project: parsed };
                }
            } catch (e) { }
            return null;
        }

        function saveCachedProject(key, raw) {
            try {
                sessionStorage.setItem(key, raw);
            } catch (e) { }
        }

        var startInViewAll = Boolean(projectId) && hasViewAllHash();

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
        if (startInViewAll) {
            headerBar.style.visibility = 'hidden';
        }

        root.innerHTML =
            '<div class="sm-proj-stage" id="smProjStage">' +
            '<div class="sm-proj-frame" id="smProjFrame">' +
            '<div class="sm-proj-viewport" id="smProjViewport">' +
            '<div class="sm-proj-status" id="smProjStatus">LOADING...</div>' +
            '<img class="sm-proj-media" id="smProjMainImg" alt="" draggable="false" nopin="nopin" data-pin-nopin="true" hidden>' +
            '<video class="sm-proj-media" id="smProjMainVideo" autoplay loop muted playsinline webkit-playsinline preload="metadata" hidden></video>' +
            '<div class="sm-proj-embed-wrap" id="smProjEmbedWrap" hidden></div>' +
            '</div>' +
            '</div>' +
            '</div>';

        var bottomBar = document.createElement('div');
        bottomBar.className = 'sm-proj-bottom-bar';
        bottomBar.innerHTML =
            '<button type="button" class="sm-proj-info-btn" id="smProjInfoBtn">' +
            '<span>Info</span>' + docIconSvg +
            '</button>';
        document.body.appendChild(bottomBar);

        var gridOverlay = document.createElement('div');
        gridOverlay.className = startInViewAll
            ? 'sm-proj-grid-overlay is-open is-instant'
            : 'sm-proj-grid-overlay';
        gridOverlay.id = 'smProjGridOverlay';
        gridOverlay.innerHTML =
            '<div class="sm-proj-grid-header">' +
            '<button type="button" class="sm-proj-grid-pill" id="smProjGridClose">' +
            '<span class="sm-proj-grid-title" id="smProjGridTitle">All ' + escapeHtml(initialTitle) + '</span>' +
            '<span>[Close...]</span>' +
            '</button>' +
            '</div>' +
            '<div class="sm-proj-grid-scroll-body" id="smProjGridScrollBody">' +
            '<div class="sm-proj-grid-inner">' +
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
            '<div class="sm-proj-info-heading"><span id="smProjInfoTitle"></span></div>' +
            '<div class="sm-proj-info-meta" id="smProjInfoMeta"></div>' +
            '<div class="sm-proj-lang-switch" id="smProjLangSwitch" role="group" aria-label="Language">' +
            '<button type="button" class="sm-proj-lang-btn" data-lang="en">EN</button>' +
            '<span class="sm-proj-lang-sep">/</span>' +
            '<button type="button" class="sm-proj-lang-btn" data-lang="ru">RU</button>' +
            '</div>' +
            '</div>' +
            '<div class="sm-proj-info-col-content">' +
            '<div class="sm-proj-info-col-main" id="smProjInfoMain"></div>' +
            '<div class="sm-proj-info-col-links" id="smProjInfoLinks"></div>' +
            '</div>' +
            '<button type="button" class="sm-proj-info-ok" id="smProjInfoClose">OK</button>' +
            '</div>';
        document.body.appendChild(infoOverlay);

        var headerTitleEl = document.getElementById('smProjHeaderTitle');
        var closeBtn = document.getElementById('smProjCloseBtn');
        var viewAllBtn = document.getElementById('smProjViewAllBtn');
        var stage = document.getElementById('smProjStage');
        var viewport = document.getElementById('smProjViewport');
        var statusEl = document.getElementById('smProjStatus');
        var mainImg = document.getElementById('smProjMainImg');
        var mainVideo = document.getElementById('smProjMainVideo');
        var embedWrap = document.getElementById('smProjEmbedWrap');
        var infoBtn = document.getElementById('smProjInfoBtn');
        var gridScrollBody = document.getElementById('smProjGridScrollBody');
        var gridTitleEl = document.getElementById('smProjGridTitle');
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
        var lastTouchTime = 0;
        var virtualPos = 0;
        var lastRenderedVirtual = 0;
        var velocity = 0;
        var inertiaRaf = null;
        var scrubStep = 34;
        var activeEmbedIndex = -1;
        var gridEntries = [];
        var gridJustifyRaf = null;
        var lastGridBreakKey = '';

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

        if (startInViewAll) {
            viewAllBtn.classList.add('is-active');
            syncScrollLock();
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
                var scroller = targetEl.scrollHeight > targetEl.clientHeight + 1 ? targetEl : overlayEl;
                var atTop = scroller.scrollTop <= 0;
                var atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1;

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

        function stopInertia() {
            if (inertiaRaf !== null) {
                cancelAnimationFrame(inertiaRaf);
                inertiaRaf = null;
            }
            velocity = 0;
        }

        function setGridVideosPlaying(playing) {
            gridEntries.forEach(function (entry) {
                var vid = entry.card.querySelector('video');
                if (!vid) return;
                if (playing) {
                    vid.play().catch(function () { });
                } else if (!vid.paused) {
                    vid.pause();
                }
            });
        }

        function openViewAll(instant) {
            stopInertia();
            isScrubbing = false;
            closeInfo();
            if (instant) {
                gridOverlay.classList.add('is-instant');
            } else {
                gridOverlay.classList.remove('is-instant');
            }
            gridOverlay.scrollTop = 0;
            gridOverlay.classList.add('is-open');
            viewAllBtn.classList.add('is-active');
            layoutViewAllJustified();
            setGridVideosPlaying(true);
            syncScrollLock();
            setViewAllHash(true);
        }

        function closeViewAll(preserveHash) {
            headerBar.style.visibility = '';
            if (gridOverlay.classList.contains('is-instant')) {
                gridOverlay.classList.remove('is-instant');
                void gridOverlay.offsetHeight;
            }
            gridOverlay.classList.remove('is-open');
            viewAllBtn.classList.remove('is-active');
            setGridVideosPlaying(false);
            syncScrollLock();
            if (!preserveHash) {
                setViewAllHash(false);
            }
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

        function parseAspectRatio(aspectStr) {
            if (!aspectStr) return null;
            var match = String(aspectStr).trim().match(/^(\d+(?:\.\d+)?)\s*[/:x]\s*(\d+(?:\.\d+)?)$/i);
            if (!match) return null;
            var w = parseFloat(match[1]);
            var h = parseFloat(match[2]);
            if (!(w > 0 && h > 0)) return null;
            return { w: w, h: h };
        }

        function applyEmbedAspect(el, aspectStr) {
            var parsed = parseAspectRatio(aspectStr);
            if (!parsed) return;

            el.classList.add('has-aspect');
            if (Math.abs(parsed.w - 16) < 0.01 && Math.abs(parsed.h - 9) < 0.01) {
                el.classList.add('is-aspect-16-9');
            } else if (Math.abs(parsed.w - 9) < 0.01 && Math.abs(parsed.h - 16) < 0.01) {
                el.classList.add('is-aspect-9-16');
            } else {
                var ratio = parsed.w / parsed.h;
                el.style.width = 'min(100%, calc(72dvh * ' + ratio.toFixed(4) + '))';
                el.style.aspectRatio = parsed.w + ' / ' + parsed.h;
            }
        }

        function clampGridRatio(r) {
            if (!isFinite(r) || r <= 0) return 1;
            return Math.max(0.2, Math.min(5, r));
        }

        function layoutViewAllJustified() {
            gridJustifyRaf = null;
            if (!gridEntries.length) {
                gridEl.innerHTML = '';
                lastGridBreakKey = '';
                return;
            }

            var isMobile = window.innerWidth <= 767;
            var parsedGutter = (projectData && projectData.gridGutter !== undefined && projectData.gridGutter !== null && projectData.gridGutter !== '')
                ? Number(projectData.gridGutter)
                : NaN;
            var gap = (isFinite(parsedGutter) && parsedGutter >= 0) ? parsedGutter : 6;
            var vh = window.innerHeight || document.documentElement.clientHeight || 800;
            var targetH = isMobile
                ? Math.max(140, Math.round(vh * 0.30))
                : Math.max(200, Math.round(vh * 0.42));
            var fallbackWidth = Math.max(window.innerWidth - 12, 240);
            var containerWidth = gridEl.clientWidth || fallbackWidth;

            var rows = [];
            var i = 0;
            while (i < gridEntries.length) {
                var nextManualEnd = -1;
                for (var k = i; k < gridEntries.length; k++) {
                    if (gridEntries[k].rowEnd) {
                        nextManualEnd = k;
                        break;
                    }
                }

                if (nextManualEnd !== -1) {
                    var manualRow = [];
                    var manualSumRatios = 0;
                    for (var m = i; m <= nextManualEnd; m++) {
                        manualRow.push(gridEntries[m]);
                        manualSumRatios += gridEntries[m].ratio;
                    }
                    rows.push({
                        items: manualRow,
                        sumRatios: manualSumRatios,
                        full: true,
                        manualEnd: true
                    });
                    i = nextManualEnd + 1;
                } else {
                    var currentRow = [];
                    var sumRatios = 0;
                    while (i < gridEntries.length) {
                        var entry = gridEntries[i];
                        var projectedWidth = (sumRatios + entry.ratio) * targetH + currentRow.length * gap;

                        if (currentRow.length > 0 && projectedWidth > containerWidth) {
                            var hBefore = (containerWidth - (currentRow.length - 1) * gap) / sumRatios;
                            var hWith = (containerWidth - currentRow.length * gap) / (sumRatios + entry.ratio);

                            if (Math.abs(hWith - targetH) < Math.abs(hBefore - targetH) && hWith >= targetH * 0.65) {
                                currentRow.push(entry);
                                sumRatios += entry.ratio;
                                rows.push({ items: currentRow, sumRatios: sumRatios, full: true, manualEnd: false });
                                currentRow = [];
                                sumRatios = 0;
                                i++;
                            } else {
                                rows.push({ items: currentRow, sumRatios: sumRatios, full: true, manualEnd: false });
                                currentRow = [entry];
                                sumRatios = entry.ratio;
                                i++;
                            }
                        } else {
                            currentRow.push(entry);
                            sumRatios += entry.ratio;
                            i++;
                        }
                    }

                    if (currentRow.length > 0) {
                        var naturalWidth = sumRatios * targetH + (currentRow.length - 1) * gap;
                        rows.push({
                            items: currentRow,
                            sumRatios: sumRatios,
                            full: naturalWidth >= containerWidth * 0.78,
                            manualEnd: false
                        });
                    }
                }
            }

            var breakKey = rows.map(function (r) { return r.items.length; }).join(',') + ':' + gap + ':' + (isMobile ? 'm' : 'd');
            var needsReparent = breakKey !== lastGridBreakKey || gridEl.children.length !== rows.length;

            if (needsReparent) {
                lastGridBreakKey = breakKey;
                gridEl.innerHTML = '';
            }

            for (var rIdx = 0; rIdx < rows.length; rIdx++) {
                var rowData = rows[rIdx];
                var rowCount = rowData.items.length;
                var availableWidth = Math.max(1, containerWidth - (rowCount - 1) * gap);
                var rawRowH = availableWidth / rowData.sumRatios;
                var rowHeight = rowData.manualEnd
                    ? rawRowH
                    : (rowData.full
                        ? (rowCount === 1 ? Math.min(targetH * 1.45, rawRowH) : rawRowH)
                        : Math.min(targetH, rawRowH));
                var isExactFlush = rowData.manualEnd || (rowData.full && (rowCount > 1 || rawRowH <= targetH * 1.45));
                var roundedH = Math.max(40, Math.round(rowHeight));

                var rowEl = needsReparent ? document.createElement('div') : gridEl.children[rIdx];
                if (needsReparent) {
                    rowEl.className = 'sm-proj-grid-row';
                }
                rowEl.style.gap = gap + 'px';
                rowEl.style.marginBottom = (rIdx < rows.length - 1 ? gap : 0) + 'px';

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
                    gridEl.appendChild(rowEl);
                }
            }
        }

        function scheduleGridJustify() {
            if (gridJustifyRaf !== null) return;
            gridJustifyRaf = requestAnimationFrame(layoutViewAllJustified);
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

        function applySlideContent(item, idx) {
            var type = String(item.type || 'image').toLowerCase();
            var src = sanitizeUrl(item.src || item.url || item.img);
            var isEmbed = type === 'embed';

            statusEl.hidden = true;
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
        }

        function renderSlide(index) {
            if (!items.length) return;
            var nextIndex = ((index % items.length) + items.length) % items.length;
            var changed = nextIndex !== currentIndex;

            if (changed && activeEmbedIndex !== -1 && nextIndex !== activeEmbedIndex) {
                clearEmbeds();
            }

            currentIndex = nextIndex;
            applySlideContent(items[currentIndex], currentIndex);
        }

        function startInertia() {
            if (items.length < 2 || Math.abs(velocity) < 0.002) {
                velocity = 0;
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
                    renderSlide(targetIdx);
                }

                if (Math.abs(velocity) > 0.0012) {
                    inertiaRaf = requestAnimationFrame(step);
                } else {
                    inertiaRaf = null;
                    velocity = 0;
                    finalizeActiveEmbed();
                }
            }

            inertiaRaf = requestAnimationFrame(step);
        }

        function syncEntryRatio(entry, w, h, shouldJustify) {
            if (!(w > 0 && h > 0)) return;
            var nextRatio = clampGridRatio(w / h);
            if (Math.abs(nextRatio - entry.ratio) > 0.002) {
                entry.ratio = nextRatio;
                if (shouldJustify) {
                    scheduleGridJustify();
                }
            }
        }

        function buildGrid() {
            gridEl.innerHTML = '';
            gridEntries = [];
            lastGridBreakKey = '';

            items.forEach(function (item) {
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

                var card = document.createElement('div');
                card.className = 'sm-proj-grid-item';

                var thumb = document.createElement('div');
                thumb.className = 'sm-proj-grid-thumb';

                var parsedAspect = parseAspectRatio(item.aspect);
                var entry = {
                    card: card,
                    ratio: parsedAspect ? clampGridRatio(parsedAspect.w / parsedAspect.h) : (type === 'embed' ? 16 / 9 : 1),
                    rowEnd: Boolean(item && item.rowEnd)
                };

                if (type === 'image') {
                    var imgEl = document.createElement('img');
                    imgEl.src = src;
                    imgEl.alt = item.title || '';
                    imgEl.draggable = false;
                    imgEl.setAttribute('nopin', 'nopin');
                    imgEl.setAttribute('data-pin-nopin', 'true');
                    if (imgEl.complete) {
                        syncEntryRatio(entry, imgEl.naturalWidth, imgEl.naturalHeight, false);
                    } else {
                        imgEl.addEventListener('load', function () {
                            syncEntryRatio(entry, imgEl.naturalWidth, imgEl.naturalHeight, true);
                        });
                    }
                    thumb.appendChild(imgEl);
                } else if (type === 'video') {
                    var videoEl = document.createElement('video');
                    videoEl.src = src;
                    if (poster) videoEl.poster = poster;
                    videoEl.autoplay = true;
                    videoEl.loop = true;
                    videoEl.muted = true;
                    videoEl.playsInline = true;
                    videoEl.setAttribute('autoplay', '');
                    videoEl.setAttribute('loop', '');
                    videoEl.setAttribute('muted', '');
                    videoEl.setAttribute('playsinline', '');
                    videoEl.setAttribute('webkit-playsinline', '');
                    videoEl.preload = 'metadata';
                    if (videoEl.readyState >= 1) {
                        syncEntryRatio(entry, videoEl.videoWidth, videoEl.videoHeight, false);
                    } else {
                        videoEl.addEventListener('loadedmetadata', function () {
                            syncEntryRatio(entry, videoEl.videoWidth, videoEl.videoHeight, true);
                        });
                    }
                    thumb.appendChild(videoEl);

                    var videoBadge = document.createElement('span');
                    videoBadge.className = 'sm-proj-grid-badge';
                    videoBadge.setAttribute('aria-hidden', 'true');
                    videoBadge.innerHTML = playIconSvg;
                    thumb.appendChild(videoBadge);
                } else {
                    if (poster) {
                        var posterEl = document.createElement('img');
                        posterEl.src = poster;
                        posterEl.alt = item.title || '';
                        posterEl.draggable = false;
                        posterEl.setAttribute('nopin', 'nopin');
                        posterEl.setAttribute('data-pin-nopin', 'true');
                        if (!parsedAspect) {
                            if (posterEl.complete) {
                                syncEntryRatio(entry, posterEl.naturalWidth, posterEl.naturalHeight, false);
                            } else {
                                posterEl.addEventListener('load', function () {
                                    syncEntryRatio(entry, posterEl.naturalWidth, posterEl.naturalHeight, true);
                                });
                            }
                        }
                        thumb.appendChild(posterEl);

                        var embedBadge = document.createElement('span');
                        embedBadge.className = 'sm-proj-grid-badge';
                        embedBadge.setAttribute('aria-hidden', 'true');
                        embedBadge.innerHTML = playIconSvg;
                        thumb.appendChild(embedBadge);
                    } else {
                        var placeholder = document.createElement('div');
                        placeholder.className = 'sm-proj-grid-placeholder';
                        placeholder.innerHTML = playIconSvg + '<span>' + escapeHtml(item.title || 'Embed') + '</span>';
                        thumb.appendChild(placeholder);
                    }
                }

                card.appendChild(thumb);
                gridEntries.push(entry);
            });

            layoutViewAllJustified();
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
            langSwitchEl.hidden = !(info.en && info.ru);

            var mainParts = [];
            var rawInfoImage = projectData.infoImage || info.infoImage;
            if (rawInfoImage) {
                var infoImageUrl = sanitizeUrl(rawInfoImage);
                if (infoImageUrl !== '#') {
                    mainParts.push('<img class="sm-proj-info-img" src="' + escapeHtml(infoImageUrl) + '" alt="" draggable="false" nopin="nopin" data-pin-nopin="true">');
                }
            }
            var paragraphs = Array.isArray(langBlock.text)
                ? langBlock.text
                : (langBlock.text ? String(langBlock.text).split(/\r?\n\s*\r?\n/) : []);
            paragraphs.forEach(function (para) {
                var trimmed = String(para || '').trim();
                if (trimmed) {
                    mainParts.push('<p>' + formatMultiline(trimmed) + '</p>');
                }
            });
            if (langBlock.credits) {
                var creditsText = Array.isArray(langBlock.credits)
                    ? langBlock.credits.join('\n')
                    : langBlock.credits;
                if (paragraphs.length) {
                    mainParts.push('<hr>');
                }
                mainParts.push('<p class="sm-proj-info-credits">' + formatMultiline(creditsText) + '</p>');
            }
            infoMainEl.innerHTML = mainParts.join('');
        }

        function setupInfoOverlay() {
            if (!projectData) return;
            applyInfoTheme(projectData.infoTheme);
            infoTitleEl.textContent = projectData.infoTitle || projectData.title || projectId;

            var metaParts = [];
            if (projectData.year) metaParts.push(projectData.year);
            if (projectData.label) {
                metaParts.push(projectData.label);
            } else if (Array.isArray(projectData.tags) && projectData.tags.length) {
                metaParts.push(projectData.tags.join(', '));
            }
            infoMetaEl.textContent = metaParts.join(' · ');
            infoMetaEl.hidden = !metaParts.length;

            var info = projectData.info || {};
            var rawPreloadInfoImg = projectData.infoImage || info.infoImage;
            if (rawPreloadInfoImg) {
                var preloadInfoImgUrl = sanitizeUrl(rawPreloadInfoImg);
                if (preloadInfoImgUrl !== '#') {
                    var infoImgPreload = new Image();
                    infoImgPreload.src = preloadInfoImgUrl;
                }
            }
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
                return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer"><span>' + escapeHtml(label) + '</span><span aria-hidden="true">&#8599;</span></a>';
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
            if (Date.now() - lastTouchTime < 600) return;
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
            finalizeActiveEmbed();
        });

        window.addEventListener('mousemove', function (e) {
            if (Date.now() - lastTouchTime < 600) return;
            if (!isDragging) return;
            var now = performance.now();
            var dx = e.clientX - lastX;
            var dt = Math.max(now - lastMoveTime, 4);
            var slideDelta = dx / scrubStep;

            if (!isScrubbing && Math.abs(e.clientX - startX) >= 5) {
                isScrubbing = true;
                stage.classList.add('is-scrubbing');
            }

            virtualPos += slideDelta;
            var instVel = slideDelta / dt;
            velocity = velocity * 0.62 + instVel * 0.38;

            lastX = e.clientX;
            lastMoveTime = now;

            var targetIdx = Math.round(virtualPos);
            if (targetIdx !== lastRenderedVirtual) {
                lastRenderedVirtual = targetIdx;
                renderSlide(targetIdx);
            }
        });

        window.addEventListener('mouseup', function (e) {
            if (Date.now() - lastTouchTime < 600) return;
            if (!isDragging) return;
            isDragging = false;
            stage.classList.remove('is-scrubbing');

            if (!isScrubbing && Math.abs(e.clientX - startX) < 6) {
                var rect = stage.getBoundingClientRect();
                var clickX = e.clientX - rect.left;
                var dir = clickX < rect.width / 2 ? -1 : 1;
                renderSlide(currentIndex + dir);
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
            lastTouchTime = Date.now();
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
            lastTouchTime = Date.now();
            if (!isDragging) return;
            if (!e.touches || e.touches.length !== 1) {
                isDragging = false;
                isScrubbing = false;
                stage.classList.remove('is-scrubbing');
                finalizeActiveEmbed();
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
                }
            }

            if (!isScrubbing) {
                lastX = curX;
                lastMoveTime = now;
                return;
            }

            e.preventDefault();
            virtualPos += slideDelta;
            var instVel = slideDelta / dt;
            velocity = velocity * 0.62 + instVel * 0.38;

            lastX = curX;
            lastMoveTime = now;

            var targetIdx = Math.round(virtualPos);
            if (targetIdx !== lastRenderedVirtual) {
                lastRenderedVirtual = targetIdx;
                renderSlide(targetIdx);
            }
        }, { passive: false });

        stage.addEventListener('touchend', function (e) {
            lastTouchTime = Date.now();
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
                renderSlide(currentIndex + dir);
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
            finalizeActiveEmbed();
        }, { passive: true });

        closeBtn.addEventListener('click', function (e) {
            e.preventDefault();
            window.location.href = '/';
        });

        viewAllBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            if (gridOverlay.classList.contains('is-open')) {
                stopInertia();
                isScrubbing = false;
                closeInfo();
                closeViewAll();
            } else {
                openViewAll(false);
            }
        });

        gridClose.addEventListener('click', function (e) {
            e.stopPropagation();
            closeViewAll();
        });

        window.addEventListener('hashchange', function () {
            if (hasViewAllHash()) {
                if (!gridOverlay.classList.contains('is-open')) {
                    openViewAll(false);
                }
            } else if (gridOverlay.classList.contains('is-open')) {
                closeViewAll(true);
            }
        });

        window.addEventListener('resize', scheduleGridJustify);

        infoBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            stopInertia();
            isScrubbing = false;
            var opened = infoOverlay.classList.toggle('is-open');
            infoBtn.classList.toggle('is-active', opened);
            if (opened) {
                infoOverlay.scrollTop = 0;
                infoCard.scrollTop = 0;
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
                if (infoOverlay.classList.contains('is-open')) {
                    closeInfo();
                } else {
                    closeViewAll();
                }
                return;
            }

            if (isAnyOverlayOpen() || items.length < 2) return;

            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                stopInertia();
                renderSlide(currentIndex - 1);
                virtualPos = currentIndex;
                lastRenderedVirtual = currentIndex;
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                stopInertia();
                renderSlide(currentIndex + 1);
                virtualPos = currentIndex;
                lastRenderedVirtual = currentIndex;
            }
        });

        function showErrorState(msg) {
            closeViewAll(true);
            mainImg.hidden = true;
            mainVideo.hidden = true;
            embedWrap.hidden = true;
            statusEl.textContent = msg;
            statusEl.hidden = false;
        }

        function applyProjectData(project, preserveIndex) {
            projectData = project;
            items = Array.isArray(project.items) ? project.items : [];
            var resolvedTitle = project.title || initialTitle;
            if (headerTitleEl.textContent !== resolvedTitle) {
                headerTitleEl.textContent = resolvedTitle;
            }
            if (gridTitleEl) {
                var nextGridTitle = 'All ' + resolvedTitle;
                if (gridTitleEl.textContent !== nextGridTitle) {
                    gridTitleEl.textContent = nextGridTitle;
                }
            }

            setupInfoOverlay();

            if (!items.length) {
                showErrorState('NO ITEMS');
                return;
            }

            buildGrid();
            if (gridOverlay.classList.contains('is-open')) {
                layoutViewAllJustified();
                setGridVideosPlaying(true);
            }
            var targetSlide = preserveIndex
                ? Math.max(0, Math.min(currentIndex, items.length - 1))
                : 0;
            virtualPos = targetSlide;
            lastRenderedVirtual = targetSlide;
            renderSlide(targetSlide);
        }

        if (!projectId) {
            showErrorState('MISSING DATA-PROJECT');
            return;
        }

        var PROJECT_CACHE_KEY = 'sm_proj_cache_' + projectId;
        var cachedRawJson = '';
        var cachedEntry = getCachedProject(PROJECT_CACHE_KEY);
        if (cachedEntry && cachedEntry.project) {
            cachedRawJson = cachedEntry.raw;
            applyProjectData(cachedEntry.project, false);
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

                var nextRawJson = JSON.stringify(project);
                if (cachedRawJson && nextRawJson === cachedRawJson) {
                    return;
                }
                saveCachedProject(PROJECT_CACHE_KEY, nextRawJson);
                applyProjectData(project, Boolean(cachedRawJson));
                cachedRawJson = nextRawJson;
            })
            .catch(function (err) {
                console.log('V2 Project Error:', err);
                if (!projectData) {
                    showErrorState('FAILED TO LOAD');
                }
            });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initProjectPage);
    } else {
        initProjectPage();
    }
})();
