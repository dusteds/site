document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('sm-v2-gallery');
    if (!root) return;

    function collapseTopSpacers() {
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
    }

    collapseTopSpacers();
    window.addEventListener('load', collapseTopSpacers);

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
    var startX = 0;
    var startIndex = 0;
    var scrubStep = 35;

    var indexIconSvg =
        '<svg class="sm-v2-icon" viewBox="0 0 12 10" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="0" y1="3" x2="12" y2="3" stroke="currentColor" stroke-width="1.2"/>' +
        '<line x1="0" y1="7" x2="12" y2="7" stroke="currentColor" stroke-width="1.2"/>' +
        '</svg>';

    var libraryIconSvg =
        '<svg class="sm-v2-icon" viewBox="0 0 12 10" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<line x1="0" y1="1.5" x2="12" y2="1.5" stroke="currentColor" stroke-width="1.2"/>' +
        '<line x1="0" y1="5" x2="12" y2="5" stroke="currentColor" stroke-width="1.2"/>' +
        '<line x1="0" y1="8.5" x2="12" y2="8.5" stroke="currentColor" stroke-width="1.2"/>' +
        '</svg>';

    var docIconSvg =
        '<svg class="sm-v2-doc-icon" viewBox="0 0 11 13" fill="none" xmlns="http://www.w3.org/2000/svg">' +
        '<path d="M1 1H6.8L10 4.2V12H1V1Z" stroke="currentColor" stroke-width="1.1" stroke-linejoin="miter"/>' +
        '<path d="M6.8 1V4.2H10" stroke="currentColor" stroke-width="1.1" stroke-linejoin="miter"/>' +
        '</svg>';

    // Новая верхняя панель как у Alex.com
    var headerBar = document.createElement('header');
    headerBar.className = 'sm-v2-header';
    headerBar.innerHTML =
        '<div class="sm-v2-header-left">' +
        '<a href="https://sashamanik.com/" class="sm-v2-brand">sashamanik.com</a>' +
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
        '<div class="sm-v2-caption">' +
        '<span class="sm-v2-count" id="smV2Count">00 of 00</span>' +
        '<span class="sm-v2-title" id="smV2Title">LOADING...</span>' +
        '<span class="sm-v2-desc" id="smV2Desc"></span>' +
        '<a href="#" class="sm-v2-more" id="smV2More">[More...]</a>' +
        '</div>' +
        '</div>' +
        '</div>';

    // Оверлей INDEX в document.body — блюрит всю страницу включая верхнюю панель
    var indexOverlay = document.createElement('div');
    indexOverlay.className = 'sm-v2-index-overlay';
    indexOverlay.id = 'smV2IndexOverlay';
    indexOverlay.innerHTML = '<div class="sm-v2-index-track" id="smV2IndexTrack"></div>';
    document.body.appendChild(indexOverlay);

    // Оверлей LIBRARY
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

    // Оверлей INFORMATION
    var infoOverlay = document.createElement('div');
    infoOverlay.className = 'sm-v2-info-overlay';
    infoOverlay.id = 'smV2InfoOverlay';
    infoOverlay.innerHTML =
        '<div class="sm-v2-library-header">' +
        '<span>Information</span>' +
        '<button type="button" class="sm-v2-library-close" id="smV2InfoClose">[Close...]</button>' +
        '</div>' +
        '<div class="sm-v2-info-body">' +
        '<p>Sasha Manik — multidisciplinary visual artist, sound &amp; digital archive.</p>' +
        '<div class="sm-v2-info-links">' +
        '<a href="https://sashamanik.com/blog">Blog</a>' +
        '<a href="#" id="smV2InfoToNewsletter">Newsletter</a>' +
        '</div>' +
        '</div>';
    document.body.appendChild(infoOverlay);

    var viewport = document.getElementById('smV2Viewport');
    var mainImg = document.getElementById('smV2MainImg');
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
    var infoClose = document.getElementById('smV2InfoClose');
    var infoToNewsletter = document.getElementById('smV2InfoToNewsletter');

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
        document.body.style.overflow = '';
    }

    function closeInfo() {
        infoOverlay.classList.remove('is-open');
        infoBtn.classList.remove('is-active');
        document.body.style.overflow = '';
    }

    function renderSlide(index, silent) {
        if (!projects.length) return;
        var nextIndex = ((index % projects.length) + projects.length) % projects.length;
        if (nextIndex !== currentIndex && !silent) {
            playTick();
        }
        currentIndex = nextIndex;

        var item = projects[currentIndex];
        mainImg.src = item.img;
        mainImg.alt = item.title;
        countEl.textContent = pad(currentIndex + 1) + ' of ' + pad(projects.length);
        titleEl.textContent = item.title;
        descEl.textContent = item.desc ? ', ' + item.desc : '';
        moreEl.href = item.link;

        var thumbs = indexTrack.querySelectorAll('.sm-v2-thumb-item');
        thumbs.forEach(function (el, idx) {
            el.classList.toggle('is-active', idx === currentIndex);
        });
    }

    function buildCollections() {
        indexTrack.innerHTML = '';
        libraryGrid.innerHTML = '';

        projects.forEach(function (item, idx) {
            var preload = new Image();
            preload.src = item.img;

            var thumb = document.createElement('div');
            thumb.className = 'sm-v2-thumb-item' + (idx === 0 ? ' is-active' : '');
            thumb.innerHTML = '<img src="' + item.img + '" alt="">';
            thumb.addEventListener('mouseenter', playTick);
            thumb.addEventListener('click', function () {
                renderSlide(idx, false);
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

    function tuneFooterCopyright() {
        var allEls = document.querySelectorAll('div, p, span, a, footer, small, h1, h2, h3, h4, h5, h6');
        var copyEl = null;

        for (var i = 0; i < allEls.length; i++) {
            var el = allEls[i];
            if (el.closest('.sm-header, .sm-v2-header, .sm-v2-info-overlay, .sm-menu-overlay, #sm-block-wrapper, .uc-hidden-form-wrapp')) continue;
            var txt = (el.textContent || '').trim();
            if (txt.length > 0 && txt.length < 80 && /sasha\s*manik/i.test(txt)) {
                var hasMatchingChild = false;
                for (var c = 0; c < el.children.length; c++) {
                    if (/sasha\s*manik/i.test(el.children[c].textContent || '')) {
                        hasMatchingChild = true;
                        break;
                    }
                }
                if (!hasMatchingChild) {
                    copyEl = el;
                    break;
                }
            }
        }

        if (copyEl) {
            copyEl.classList.add('sm-v2-copyright-text');
            if (copyEl.parentElement && (copyEl.parentElement.textContent || '').trim().length < 80 && !copyEl.parentElement.querySelector('input')) {
                copyEl.parentElement.classList.add('sm-v2-copyright-text');
            }
        }

        var inputs = document.querySelectorAll('input');
        var emailInput = null;
        for (var j = 0; j < inputs.length; j++) {
            var inp = inputs[j];
            if (inp.closest('.uc-hidden-form-wrapp') || inp.type === 'hidden') continue;
            var ph = (inp.placeholder || '').toLowerCase();
            if (inp.type === 'email' || ph.indexOf('mail') !== -1 || ph.indexOf('newsletter') !== -1 || ph.indexOf('updates') !== -1) {
                emailInput = inp;
                break;
            }
        }

        if (!emailInput) return;

        var formWrap = emailInput.parentElement;
        if (formWrap) {
            var submitEls = formWrap.querySelectorAll('button, input[type="submit"], a, [role="button"], svg');
            submitEls.forEach(function (btn) {
                btn.classList.add('sm-v2-email-submit');
            });
            for (var s = 0; s < formWrap.children.length; s++) {
                var sib = formWrap.children[s];
                if (sib !== emailInput && sib.tagName !== 'INPUT') {
                    sib.classList.add('sm-v2-email-submit');
                }
            }
        }

        if (!copyEl) return;

        var common = copyEl.parentElement;
        while (common && !common.contains(emailInput)) {
            common = common.parentElement;
        }
        if (!common || common === document.body) return;

        var copyBranch = copyEl;
        while (copyBranch.parentElement && copyBranch.parentElement !== common) {
            copyBranch = copyBranch.parentElement;
        }

        var formBranch = emailInput;
        while (formBranch.parentElement && formBranch.parentElement !== common) {
            formBranch = formBranch.parentElement;
        }

        formBranch.querySelectorAll('button, input[type="submit"], [role="button"]').forEach(function (btn) {
            btn.classList.add('sm-v2-email-submit');
        });

        var commonStyle = window.getComputedStyle(common);
        if (commonStyle.display === 'flex' && commonStyle.flexDirection === 'column') {
            if (commonStyle.justifyContent === 'space-between' || commonStyle.justifyContent === 'space-around' || commonStyle.justifyContent === 'space-evenly') {
                common.style.setProperty('justify-content', 'center', 'important');
            }
            common.style.setProperty('row-gap', '0px', 'important');
        }

        var copyBranchStyle = window.getComputedStyle(copyBranch);
        if (copyBranchStyle.position === 'absolute') {
            copyBranch.style.setProperty('position', 'relative', 'important');
            copyBranch.style.setProperty('bottom', 'auto', 'important');
            copyBranch.style.setProperty('top', 'auto', 'important');
            copyBranch.style.setProperty('left', 'auto', 'important');
            copyBranch.style.setProperty('transform', 'none', 'important');
        }

        copyBranch.style.setProperty('margin-top', '72px', 'important');
        copyBranch.style.setProperty('padding-top', '0', 'important');
        if (copyEl !== copyBranch) {
            copyEl.style.setProperty('margin-top', '0', 'important');
            copyEl.style.setProperty('padding-top', '0', 'important');
        }

        formBranch.style.setProperty('margin-bottom', '0', 'important');
        formBranch.style.setProperty('padding-bottom', '0', 'important');
    }

    tuneFooterCopyright();
    window.addEventListener('load', tuneFooterCopyright);

    viewport.addEventListener('mousemove', function (e) {
        if (!isDragging) return;
        var delta = e.clientX - startX;
        var offset = Math.trunc(delta / scrubStep);
        renderSlide(startIndex + offset, false);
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
            renderSlide(clickX < rect.width / 2 ? currentIndex - 1 : currentIndex + 1, false);
        }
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
        renderSlide(startIndex - offset, false);
    }, { passive: true });

    viewport.addEventListener('touchend', function (e) {
        if (!isDragging) return;
        isDragging = false;
        var endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : startX;
        if (Math.abs(endX - startX) < 8) {
            var rect = viewport.getBoundingClientRect();
            var tapX = endX - rect.left;
            renderSlide(tapX < rect.width / 2 ? currentIndex - 1 : currentIndex + 1, false);
        }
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
        document.body.style.overflow = opened ? 'hidden' : '';
    });

    libraryClose.addEventListener('click', closeLibrary);

    infoBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeIndex();
        closeLibrary();
        var opened = infoOverlay.classList.toggle('is-open');
        infoBtn.classList.toggle('is-active', opened);
        document.body.style.overflow = opened ? 'hidden' : '';
    });

    infoClose.addEventListener('click', closeInfo);

    infoToNewsletter.addEventListener('click', function (e) {
        e.preventDefault();
        closeInfo();
        var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        smoothScrollTo(maxScroll, 650);
    });

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeIndex();
            closeLibrary();
            closeInfo();
        }
    });

    var wheelAccum = 0;
    var wheelResetTimer = null;
    var isSnapping = false;
    var effortDown = 180;
    var effortUp = 100;

    function smoothScrollTo(targetY, duration) {
        isSnapping = true;
        var startY = window.scrollY;
        var diff = targetY - startY;

        if (Math.abs(diff) < 2) {
            window.scrollTo(0, targetY);
            isSnapping = false;
            return;
        }

        var startTime = performance.now();

        function step(now) {
            var progress = Math.min((now - startTime) / duration, 1);
            var ease = progress < 0.5
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;

            window.scrollTo(0, Math.round(startY + diff * ease));

            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                window.scrollTo(0, targetY);
                setTimeout(function () { isSnapping = false; }, 140);
            }
        }

        requestAnimationFrame(step);
    }

    window.addEventListener('wheel', function (e) {
        if (
            libraryOverlay.classList.contains('is-open') ||
            indexOverlay.classList.contains('is-open') ||
            infoOverlay.classList.contains('is-open')
        ) {
            return;
        }

        if (isSnapping) {
            e.preventDefault();
            return;
        }

        var atTop = window.scrollY <= 10;

        if (atTop && e.deltaY > 0) {
            e.preventDefault();
            if (wheelAccum < 0) wheelAccum = 0;
            wheelAccum += e.deltaY;
            clearTimeout(wheelResetTimer);
            wheelResetTimer = setTimeout(function () { wheelAccum = 0; }, 280);

            if (wheelAccum >= effortDown) {
                wheelAccum = 0;
                var maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
                smoothScrollTo(maxScroll, 650);
            }
            return;
        }

        if (!atTop && e.deltaY < 0) {
            e.preventDefault();
            if (wheelAccum > 0) wheelAccum = 0;
            wheelAccum += e.deltaY;
            clearTimeout(wheelResetTimer);
            wheelResetTimer = setTimeout(function () { wheelAccum = 0; }, 280);

            if (wheelAccum <= -effortUp) {
                wheelAccum = 0;
                smoothScrollTo(0, 620);
            }
        }
    }, { passive: false });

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
                renderSlide(0, true);
            }
        })
        .catch(function (err) {
            console.log('V2 RSS Error:', err);
        });
});