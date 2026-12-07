document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('sm-v2-gallery');
    if (!root) return;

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

        var next = currentRec.nextElementSibling;
        while (next) {
            if (next.classList && next.classList.contains('t-rec')) {
                next.classList.add('sm-v2-hidden-rec');
            }
            next = next.nextElementSibling;
        }
    }

    cleanTildaBlocks();
    window.addEventListener('load', cleanTildaBlocks);

    var projects = [];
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
    var lastDirection = 1;
    var inertiaRaf = null;
    var scrubStep = 34;
    var captionTimer = null;
    var autoplayTimer = null;
    var autoplayDelay = 7000;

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
        '<img id="smV2MainImg" src="" alt="" draggable="false">' +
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
        '<div class="sm-v2-index-mobile-bar" id="smV2IndexMobileBar">' +
        '<button type="button" class="sm-v2-index-mobile-close" id="smV2IndexMobileClose">Index&nbsp;&nbsp;[Close...]</button>' +
        '</div>' +
        '<div class="sm-v2-index-track" id="smV2IndexTrack"></div>';
    document.body.appendChild(indexOverlay);

    var libraryOverlay = document.createElement('div');
    libraryOverlay.className = 'sm-v2-library-overlay';
    libraryOverlay.id = 'smV2LibraryOverlay';
    libraryOverlay.innerHTML =
        '<div class="sm-v2-library-header">' +
        '<button type="button" class="sm-v2-library-close" id="smV2LibraryClose">Library&nbsp;&nbsp;[Close...]</button>' +
        '</div>' +
        '<div class="sm-v2-library-grid" id="smV2LibraryGrid"></div>';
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
    var indexTrack = document.getElementById('smV2IndexTrack');
    var indexMobileClose = document.getElementById('smV2IndexMobileClose');
    var libraryBtn = document.getElementById('smV2LibraryBtn');
    var libraryClose = document.getElementById('smV2LibraryClose');
    var libraryGrid = document.getElementById('smV2LibraryGrid');
    var infoBtn = document.getElementById('smV2InfoBtn');
    var infoCard = document.getElementById('smV2InfoCard');
    var infoClose = document.getElementById('smV2InfoClose');

    function pad(num) {
        return num < 10 ? '0' + num : '' + num;
    }

    function hideCaption(dir) {
        clearTimeout(captionTimer);
        captionEl.classList.remove('is-instant', 'is-hidden-left', 'is-hidden-right');
        captionEl.classList.add(dir >= 0 ? 'is-hidden-left' : 'is-hidden-right');
    }

    function revealCaption(dir) {
        clearTimeout(captionTimer);
        captionEl.classList.add('is-instant');
        captionEl.classList.remove('is-hidden-left', 'is-hidden-right');
        captionEl.classList.add(dir >= 0 ? 'is-hidden-right' : 'is-hidden-left');
        void captionEl.offsetWidth;
        captionEl.classList.remove('is-instant', 'is-hidden-left', 'is-hidden-right');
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
    }

    function closeLibrary() {
        libraryOverlay.classList.remove('is-open');
        libraryBtn.classList.remove('is-active');
    }

    function closeInfo() {
        infoOverlay.classList.remove('is-open');
        infoBtn.classList.remove('is-active');
    }

    function isAnyOverlayOpen() {
        return (
            indexOverlay.classList.contains('is-open') ||
            libraryOverlay.classList.contains('is-open') ||
            infoOverlay.classList.contains('is-open')
        );
    }

    function applySlideContent(item, idx) {
        mainImg.src = item.img;
        mainImg.alt = item.title;
        countEl.textContent = pad(idx + 1) + ' of ' + pad(projects.length);
        titleEl.textContent = item.title;
        descEl.textContent = item.desc ? ', ' + item.desc : '';
        moreEl.href = item.link;
    }

    function renderSlide(index, animate, dir) {
        if (!projects.length) return;
        var nextIndex = ((index % projects.length) + projects.length) % projects.length;
        var changed = nextIndex !== currentIndex;
        var slideDir = typeof dir === 'number' ? dir : 1;

        currentIndex = nextIndex;
        var item = projects[currentIndex];

        clearTimeout(captionTimer);

        if (animate && changed) {
            hideCaption(slideDir);
            captionTimer = setTimeout(function () {
                applySlideContent(item, currentIndex);
                revealCaption(slideDir);
            }, 65);
        } else {
            applySlideContent(item, currentIndex);
            if (!isScrubbing && inertiaRaf === null) {
                captionEl.classList.remove('is-instant', 'is-hidden-left', 'is-hidden-right');
            }
        }
    }

    function resetAutoplay() {
        clearInterval(autoplayTimer);
        if (projects.length < 2) return;
        autoplayTimer = setInterval(function () {
            if (!isDragging && inertiaRaf === null && !isHoveringViewport && !isAnyOverlayOpen()) {
                renderSlide(currentIndex + 1, true, 1);
            }
        }, autoplayDelay);
    }

    function startInertia() {
        if (Math.abs(velocity) < 0.002) {
            velocity = 0;
            revealCaption(lastDirection);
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
                renderSlide(targetIdx, false, velocity >= 0 ? 1 : -1);
            }

            if (Math.abs(velocity) > 0.0012) {
                inertiaRaf = requestAnimationFrame(step);
            } else {
                inertiaRaf = null;
                velocity = 0;
                revealCaption(lastDirection);
                resetAutoplay();
            }
        }

        inertiaRaf = requestAnimationFrame(step);
    }

    function buildCollections() {
        indexTrack.innerHTML = '';
        libraryGrid.innerHTML = '';

        projects.forEach(function (item, idx) {
            var preload = new Image();
            preload.src = item.img;

            var thumb = document.createElement('div');
            thumb.className = 'sm-v2-thumb-item';
            thumb.innerHTML = '<img src="' + item.img + '" alt="">';
            thumb.addEventListener('click', function () {
                stopInertia();
                isScrubbing = false;
                renderSlide(idx, true, 1);
                resetAutoplay();
                closeIndex();
            });
            indexTrack.appendChild(thumb);

            var card = document.createElement('a');
            card.className = 'sm-v2-library-card';
            card.href = item.link;
            card.title = item.title;
            card.innerHTML = '<img src="' + item.img + '" alt="' + item.title + '">';
            libraryGrid.appendChild(card);
        });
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
            lastDirection = dx >= 0 ? 1 : -1;
            hideCaption(lastDirection);
        }

        if (dx !== 0) {
            lastDirection = dx > 0 ? 1 : -1;
        }

        virtualPos += slideDelta;
        var instVel = slideDelta / dt;
        velocity = velocity * 0.62 + instVel * 0.38;

        lastX = e.clientX;
        lastMoveTime = now;

        var targetIdx = Math.round(virtualPos);
        if (targetIdx !== lastRenderedVirtual) {
            lastRenderedVirtual = targetIdx;
            renderSlide(targetIdx, false, lastDirection);
        }
    });

    window.addEventListener('mouseup', function (e) {
        if (!isDragging) return;
        isDragging = false;

        if (!isScrubbing && Math.abs(e.clientX - startX) < 6) {
            var rect = viewport.getBoundingClientRect();
            var clickX = e.clientX - rect.left;
            var dir = clickX < rect.width / 2 ? -1 : 1;
            renderSlide(currentIndex + dir, true, dir);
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
            lastDirection = slideDelta >= 0 ? 1 : -1;
            hideCaption(lastDirection);
        }

        if (slideDelta !== 0) {
            lastDirection = slideDelta > 0 ? 1 : -1;
        }

        virtualPos += slideDelta;
        var instVel = slideDelta / dt;
        velocity = velocity * 0.62 + instVel * 0.38;

        lastX = curX;
        lastMoveTime = now;

        var targetIdx = Math.round(virtualPos);
        if (targetIdx !== lastRenderedVirtual) {
            lastRenderedVirtual = targetIdx;
            renderSlide(targetIdx, false, lastDirection);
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
            renderSlide(currentIndex + dir, true, dir);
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
    });

    indexMobileClose.addEventListener('click', function (e) {
        e.stopPropagation();
        closeIndex();
    });

    indexOverlay.addEventListener('click', function (e) {
        if (!indexTrack.contains(e.target) && !indexMobileClose.contains(e.target)) {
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

                var cleanDesc = rawDesc.replace(/<[^>]*>/g, '').trim();
                if (cleanDesc.length > 42) {
                    cleanDesc = cleanDesc.substring(0, 42).trim() + '…';
                }
                var pubDate = item.querySelector('pubDate') ? item.querySelector('pubDate').textContent : '';
                var year = pubDate ? new Date(pubDate).getFullYear() : '';
                var desc = cleanDesc && year ? cleanDesc + ', ' + year : (cleanDesc || year);

                if (img) {
                    projects.push({ title: title, desc: desc, img: img, link: link });
                }
            });

            if (projects.length) {
                buildCollections();
                renderSlide(0, false, 1);
                resetAutoplay();
            }
        })
        .catch(function (err) {
            console.log('V2 RSS Error:', err);
        });
});