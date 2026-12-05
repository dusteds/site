document.addEventListener('DOMContentLoaded', function () {
    var root = document.getElementById('sm-v2-gallery');
    if (!root) return;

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

    root.innerHTML =
        '<div class="sm-v2-topbar">' +
        '<button type="button" class="sm-v2-nav-btn sm-v2-nav-left" id="smV2IndexBtn">' +
        indexIconSvg + '<span>Index</span>' +
        '</button>' +
        '<button type="button" class="sm-v2-nav-btn sm-v2-nav-right" id="smV2LibraryBtn">' +
        libraryIconSvg + '<span>Library</span>' +
        '</button>' +
        '</div>' +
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
        '</div>' +
        '<div class="sm-v2-index-overlay" id="smV2IndexOverlay">' +
        '<div class="sm-v2-index-track" id="smV2IndexTrack"></div>' +
        '</div>' +
        '<div class="sm-v2-library-overlay" id="smV2LibraryOverlay">' +
        '<div class="sm-v2-library-header">' +
        '<span>Library</span>' +
        '<button type="button" class="sm-v2-library-close" id="smV2LibraryClose">[Close...]</button>' +
        '</div>' +
        '<div class="sm-v2-library-grid" id="smV2LibraryGrid"></div>' +
        '</div>';

    var viewport = document.getElementById('smV2Viewport');
    var mainImg = document.getElementById('smV2MainImg');
    var countEl = document.getElementById('smV2Count');
    var titleEl = document.getElementById('smV2Title');
    var descEl = document.getElementById('smV2Desc');
    var moreEl = document.getElementById('smV2More');
    var indexBtn = document.getElementById('smV2IndexBtn');
    var indexOverlay = document.getElementById('smV2IndexOverlay');
    var indexTrack = document.getElementById('smV2IndexTrack');
    var libraryBtn = document.getElementById('smV2LibraryBtn');
    var libraryOverlay = document.getElementById('smV2LibraryOverlay');
    var libraryClose = document.getElementById('smV2LibraryClose');
    var libraryGrid = document.getElementById('smV2LibraryGrid');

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

            // Миниатюра для Index
            var thumb = document.createElement('div');
            thumb.className = 'sm-v2-thumb-item' + (idx === 0 ? ' is-active' : '');
            thumb.innerHTML = '<img src="' + item.img + '" alt="">';
            thumb.addEventListener('mouseenter', playTick);
            thumb.addEventListener('click', function () {
                renderSlide(idx, false);
                closeIndex();
            });
            indexTrack.appendChild(thumb);

            // Карточка для Library
            var card = document.createElement('a');
            card.className = 'sm-v2-library-card';
            card.href = item.link;
            card.title = item.title;
            card.innerHTML = '<img src="' + item.img + '" alt="' + item.title + '">';
            card.addEventListener('mouseenter', playTick);
            libraryGrid.appendChild(card);
        });
    }

    // Скраббинг мышью на десктопе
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

    // Свайп и скраббинг на телефоне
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

    // Открытие/закрытие INDEX
    indexBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeLibrary();
        var opened = indexOverlay.classList.toggle('is-open');
        indexBtn.classList.toggle('is-active', opened);
    });

    indexOverlay.addEventListener('click', function (e) {
        if (!indexTrack.contains(e.target)) {
            closeIndex();
        }
    });

    // Открытие/закрытие LIBRARY
    libraryBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        closeIndex();
        var opened = libraryOverlay.classList.toggle('is-open');
        libraryBtn.classList.toggle('is-active', opened);
        document.body.style.overflow = opened ? 'hidden' : '';
    });

    libraryClose.addEventListener('click', closeLibrary);

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            closeIndex();
            closeLibrary();
        }
    });

    // Прокрут в подвал «с усилием» (порог сопротивления колёсика)
    var wheelAccum = 0;
    var wheelResetTimer = null;
    var isSnapping = false;
    var effortThreshold = 190;

    window.addEventListener('wheel', function (e) {
        if (libraryOverlay.classList.contains('is-open') || indexOverlay.classList.contains('is-open')) {
            return;
        }
        var menuOverlay = document.getElementById('sm-menu');
        if (menuOverlay && menuOverlay.classList.contains('is-open')) {
            return;
        }

        if (isSnapping) {
            e.preventDefault();
            return;
        }

        var atTop = window.scrollY < 15;

        // На первом экране с карточкой: сдерживаем мелкий скролл вниз, пускаем в подвал только при усилии
        if (atTop && e.deltaY > 0) {
            e.preventDefault();
            wheelAccum += e.deltaY;
            clearTimeout(wheelResetTimer);
            wheelResetTimer = setTimeout(function () { wheelAccum = 0; }, 280);

            if (wheelAccum >= effortThreshold) {
                wheelAccum = 0;
                isSnapping = true;
                window.scrollTo({
                    top: document.documentElement.scrollHeight - window.innerHeight,
                    behavior: 'smooth'
                });
                setTimeout(function () { isSnapping = false; }, 750);
            }
            return;
        }

        // В подвале: прокрут вверх с небольшим усилием плавно возвращает к карточке
        if (!atTop && e.deltaY < 0) {
            e.preventDefault();
            wheelAccum += e.deltaY;
            clearTimeout(wheelResetTimer);
            wheelResetTimer = setTimeout(function () { wheelAccum = 0; }, 280);

            if (wheelAccum <= -130) {
                wheelAccum = 0;
                isSnapping = true;
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setTimeout(function () { isSnapping = false; }, 750);
            }
        }
    }, { passive: false });

    // Загрузка постов из RSS-фида Тильды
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