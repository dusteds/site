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

    var scrubSound = new Audio('https://dusteds.github.io/site/post-hover.mp3');
    scrubSound.preload = 'auto';

    function playTick() {
        var clone = scrubSound.cloneNode();
        clone.volume = 0.35;
        clone.play().catch(function () { });
    }

    var projects = [];
    var currentIndex = 0;
    var isDragging = false;
    var isHoveringViewport = false;
    var startX = 0;
    var startIndex = 0;
    var scrubStep = 35;
    var captionTimer = null;
    var autoplayTimer = null;
    var autoplayDelay = 5000;

    var indexIconSvg =
        '<svg class="sm-v2-icon" viewBox="0 0 14 11" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="0" y1="3" x2="14" y2="3" stroke="currentColor" stroke-width="1.15"/>' +
        '<line x1="0" y1="8" x2="14" y2="8" stroke="currentColor" stroke-width="1.15"/>' +
        '</svg>';

    var libraryIconSvg =
        '<svg class="sm-v2-icon" viewBox="0 0 14 11" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="0" y1="1.5" x2="14" y2="1.5" stroke="currentColor" stroke-width="1.15"/>' +
        '<line x1="0" y1="5.5" x2="14" y2="5.5" stroke="currentColor" stroke-width="1.15"/>' +
        '<line x1="0" y1="9.5" x2="14" y2="9.5" stroke="currentColor" stroke-width="1.15"/>' +
        '</svg>';

    var docIconSvg =
        '<svg class="sm-v2-doc-icon" viewBox="0 0 11 13" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M1 1H6.8L10 4.2V12H1V1Z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="miter"/>' +
        '<path d="M6.8 1V4.2H10" stroke="currentColor" stroke-width="1.1" stroke-linejoin="miter"/>' +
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
        docIconSvg + '<span>Information</span>' +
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
    indexOverlay.innerHTML = '<div class="sm-v2-index-track" id="smV2IndexTrack"></div>';
    document.body.appendChild(indexOverlay);

    var libraryOverlay = document.createElement('div');
    libraryOverlay.className = 'sm-v2-library-overlay';
    libraryOverlay.id = 'smV2LibraryOverlay';
    libraryOverlay.innerHTML =
        '<div class="sm-v2-library-header">' +
        '<span>Library</span>' +
        '<button type="button" class="sm-v2-library-close" id="smV2LibraryClose">[Close...]</button>' +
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
    var libraryBtn = document.getElementById('smV2LibraryBtn');
    var libraryClose = document.getElementById('smV2LibraryClose');
    var libraryGrid = document.getElementById('smV2LibraryGrid');
    var infoBtn = document.getElementById('smV2InfoBtn');
    var infoCard = document.getElementById('smV2InfoCard');
    var infoClose = document.getElementById('smV2InfoClose');

    function pad(num) {
        return num < 10 ? '0' + num : '' + num;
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

    function renderSlide(index, silent, animate) {
        if (!projects.length) return;
        var nextIndex = ((index % projects.length) + projects.length) % projects.length;
        var changed = nextIndex !== currentIndex;

        if (changed && !silent) {
            playTick();
        }
        currentIndex = nextIndex;
        var item = projects[currentIndex];

        clearTimeout(captionTimer);

        if (animate && changed) {
            captionEl.classList.add('is-fading');
            captionTimer = setTimeout(function () {
                applySlideContent(item, currentIndex);
                captionEl.classList.remove('is-fading');
            }, 110);
        } else {
            captionEl.classList.remove('is-fading');
            applySlideContent(item, currentIndex);
        }
    }

    function resetAutoplay() {
        clearInterval(autoplayTimer);
        if (projects.length < 2) return;
        autoplayTimer = setInterval(function () {
            if (!isDragging && !isHoveringViewport && !isAnyOverlayOpen()) {
                renderSlide(currentIndex + 1, true, true);
            }
        }, autoplayDelay);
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
            thumb.addEventListener('mouseenter', playTick);
            thumb.addEventListener('click', function () {
                renderSlide(idx, false, true);
                resetAutoplay();
                closeIndex();
            });
            indexTrack.appendChild(thumb);

            var card = document.createElement('a');
            card.className = 'sm-v2-library-card';
            card.href = item.link;
            card.title = item.title;
            card.innerHTML = '<img src="' + item.img + '" alt="' + item.title + '">';
            card.addEventListener('mouseenter', playTick);
            libraryGrid.appendChild(card);
        });
    }

    viewport.addEventListener('mouseenter', function () {
        isHoveringViewport = true;
    });

    viewport.addEventListener('mouseleave', function () {
        isHoveringViewport = false;
    });

    viewport.addEventListener('mousemove', function (e) {
        if (!isDragging) return;
        var delta = e.clientX - startX;
        var offset = Math.trunc(delta / scrubStep);
        renderSlide(startIndex + offset, false, false);
    });

    viewport.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        isDragging = true;
        startX = e.clientX;
        startIndex = currentIndex;
    });

    window.addEventListener('mouseup', function (e) {
        if (!isDragging) return;
        isDragging = false;

        if (Math.abs(e.clientX - startX) < 6) {
            var rect = viewport.getBoundingClientRect();
            var clickX = e.clientX - rect.left;
            renderSlide(clickX < rect.width / 2 ? currentIndex - 1 : currentIndex + 1, false, true);
        }
        resetAutoplay();
    });

    viewport.addEventListener('touchstart', function (e) {
        if (!e.touches.length) return;
        isDragging = true;
        startX = e.touches[0].clientX;
        startIndex = currentIndex;
    }, { passive: true });

    viewport.addEventListener('touchmove', function (e) {
        if (!isDragging || !e.touches.length) return;
        var delta = e.touches[0].clientX - startX;
        var offset = Math.trunc(delta / scrubStep);
        renderSlide(startIndex - offset, false, false);
    }, { passive: true });

    viewport.addEventListener('touchend', function (e) {
        if (!isDragging) return;
        isDragging = false;
        var endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : startX;
        if (Math.abs(endX - startX) < 8) {
            var rect = viewport.getBoundingClientRect();
            var tapX = endX - rect.left;
            renderSlide(tapX < rect.width / 2 ? currentIndex - 1 : currentIndex + 1, false, true);
        }
        resetAutoplay();
    });

    indexBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeLibrary();
        closeInfo();
        var opened = indexOverlay.classList.toggle('is-open');
        indexBtn.classList.toggle('is-active', opened);
    });

    indexOverlay.addEventListener('click', function (e) {
        if (!indexTrack.contains(e.target)) {
            closeIndex();
        }
    });

    libraryBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeIndex();
        closeInfo();
        var opened = libraryOverlay.classList.toggle('is-open');
        libraryBtn.classList.toggle('is-active', opened);
    });

    libraryClose.addEventListener('click', closeLibrary);

    infoBtn.addEventListener('click', function (e) {
        e.stopPropagation();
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
                renderSlide(0, true, false);
                resetAutoplay();
            }
        })
        .catch(function (err) {
            console.log('V2 RSS Error:', err);
        });
});