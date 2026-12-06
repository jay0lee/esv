const APP_VERSION = '2.2026.1206.2244';

// --- Safe localStorage Wrapper --- //
const storage = {
    get(key) {
        try {
            return localStorage.getItem(key);
        } catch {
            return null;
        }
    },
    set(key, value) {
        try {
            localStorage.setItem(key, String(value));
        } catch {
            // Ignore storage errors in restricted/private webviews
        }
    },
    remove(key) {
        try {
            localStorage.removeItem(key);
        } catch {
            // Ignore storage errors in restricted/private webviews
        }
    }
};

// --- PWA Service Worker Registration --- //
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch((err) => {
            console.warn('ServiceWorker registration failed:', err);
        });
    });
}

// --- Bible Metadata --- //
const BIBLE_BOOKS = {
    "Genesis": 50, "Exodus": 40, "Leviticus": 27, "Numbers": 36, "Deuteronomy": 34,
    "Joshua": 24, "Judges": 21, "Ruth": 4, "1 Samuel": 31, "2 Samuel": 24,
    "1 Kings": 22, "2 Kings": 25, "1 Chronicles": 29, "2 Chronicles": 36,
    "Ezra": 10, "Nehemiah": 13, "Esther": 10, "Job": 42, "Psalms": 150,
    "Proverbs": 31, "Ecclesiastes": 12, "Song of Solomon": 8, "Isaiah": 66,
    "Jeremiah": 52, "Lamentations": 5, "Ezekiel": 48, "Daniel": 12, "Hosea": 14,
    "Joel": 3, "Amos": 9, "Obadiah": 1, "Jonah": 4, "Micah": 7, "Nahum": 3,
    "Habakkuk": 3, "Zephaniah": 3, "Haggai": 2, "Zechariah": 14, "Malachi": 4,
    "Matthew": 28, "Mark": 16, "Luke": 24, "John": 21, "Acts": 28, "Romans": 16,
    "1 Corinthians": 16, "2 Corinthians": 13, "Galatians": 6, "Ephesians": 6,
    "Philippians": 4, "Colossians": 4, "1 Thessalonians": 5, "2 Thessalonians": 3,
    "1 Timothy": 6, "2 Timothy": 4, "Titus": 3, "Philemon": 1, "Hebrews": 13,
    "James": 5, "1 Peter": 5, "2 Peter": 3, "1 John": 5, "2 John": 1, "3 John": 1,
    "Jude": 1, "Revelation": 22
};

const BOOK_NAMES = Object.keys(BIBLE_BOOKS);
const BOOK_ALIASES = {
    "psalm": "Psalms",
    "song of songs": "Song of Solomon",
    "canticles": "Song of Solomon",
    "revelations": "Revelation"
};

const SEARCHABLE_BOOKS = [
    ...BOOK_NAMES.map((name) => ({ match: name.toLowerCase(), canonical: name })),
    ...Object.entries(BOOK_ALIASES).map(([alias, canonical]) => ({ match: alias, canonical }))
].sort((a, b) => b.match.length - a.match.length);

const OBFUSCATED_KEY = 'rrr77q6375p5pq47r60s164366pns4r7549sp105';
const API_KEY = OBFUSCATED_KEY.replace(/[a-zA-Z]/g, (c) => {
    const limit = c <= 'Z' ? 90 : 122;
    const code = c.charCodeAt(0) + 13;
    return String.fromCharCode(limit >= code ? code : code - 26);
});

const MAX_MEMORY_CACHE_ENTRIES = 50;
const passageMemoryCache = new Map();

const THEME_COLORS = {
    light: '#fcfcfc',
    dark: '#121212'
};

const DEFAULT_FONT_SIZE = 18;
const MIN_FONT_SIZE = 12;
const MAX_FONT_SIZE = 40;
const FONT_STEP = 2;

document.addEventListener('DOMContentLoaded', () => {
    // Views
    const readerView = document.getElementById('reader-view');
    const settingsView = document.getElementById('settings-view');
    const openSettingsBtn = document.getElementById('open-settings');
    const settingsBackBtn = document.getElementById('settings-back-btn');

    // Reader Elements
    const contentDiv = document.getElementById('content');
    const toggleThemeBtn = document.getElementById('toggle-theme');
    const increaseFontBtn = document.getElementById('increase-font');
    const decreaseFontBtn = document.getElementById('decrease-font');
    const prevBtn = document.getElementById('prev-btn');
    const nextBtn = document.getElementById('next-btn');
    const fullChapterContainer = document.getElementById('full-chapter-container');
    const fullChapterBtn = document.getElementById('full-chapter-btn');
    const navToggle = document.getElementById('nav-toggle');
    const navToggleText = document.getElementById('nav-toggle-text');
    const navMenu = document.getElementById('nav-menu');
    const themeColorMeta = document.getElementById('theme-color-meta');

    // Settings Page Elements
    const themeStatusText = document.getElementById('theme-status-text');
    const themeSegmentBtns = document.querySelectorAll('.segment-btn[data-theme-mode]');
    const fontSizeValue = document.getElementById('font-size-value');
    const resetFontBtn = document.getElementById('reset-font-btn');
    const settingsDecreaseFontBtn = document.getElementById('settings-decrease-font');
    const settingsIncreaseFontBtn = document.getElementById('settings-increase-font');
    const fontSizeSlider = document.getElementById('font-size-slider');
    const fontPreview = document.getElementById('font-preview');
    const settingsWakeLockToggle = document.getElementById('settings-wake-lock-toggle');
    const wakeLockStatusText = document.getElementById('wake-lock-status-text');
    const settingsVersionText = document.getElementById('settings-version-text');
    const checkUpdatesBtn = document.getElementById('check-updates-btn');
    const updateStatusText = document.getElementById('update-status-text');

    let currentBook = 'John';
    let currentChapter = 1;
    let lastLoadedQuery = null;
    let activeFetchController = null;
    let savedReaderScrollY = 0;
    let openedSettingsViaPush = false;

    const isSettingsOpen = () => !settingsView.hidden;

    const updateDocumentTitle = () => {
        if (isSettingsOpen()) {
            document.title = 'Settings – ESV Bible';
        } else {
            document.title = `${currentBook} ${currentChapter} – ESV Bible`;
        }
    };

    // --- Typography (Shared between Main Page & Settings Page) --- //
    const savedSize = parseInt(storage.get('esv-fontSize') || '', 10);
    let currentFontSize = Number.isFinite(savedSize)
        ? Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, savedSize))
        : DEFAULT_FONT_SIZE;

    const applyFontSize = (size, persist = true) => {
        const clamped = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(size / 2) * 2));
        currentFontSize = clamped;
        const cssSize = `${clamped}px`;

        contentDiv.style.fontSize = cssSize;
        fontPreview.style.fontSize = cssSize;
        fontSizeValue.textContent = cssSize;
        fontSizeSlider.value = String(clamped);

        const atMin = clamped <= MIN_FONT_SIZE;
        const atMax = clamped >= MAX_FONT_SIZE;
        decreaseFontBtn.disabled = atMin;
        settingsDecreaseFontBtn.disabled = atMin;
        increaseFontBtn.disabled = atMax;
        settingsIncreaseFontBtn.disabled = atMax;
        resetFontBtn.disabled = clamped === DEFAULT_FONT_SIZE;

        if (persist) {
            storage.set('esv-fontSize', clamped);
        }
    };

    applyFontSize(currentFontSize, false);

    increaseFontBtn.addEventListener('click', () => applyFontSize(currentFontSize + FONT_STEP));
    decreaseFontBtn.addEventListener('click', () => applyFontSize(currentFontSize - FONT_STEP));
    settingsIncreaseFontBtn.addEventListener('click', () => applyFontSize(currentFontSize + FONT_STEP));
    settingsDecreaseFontBtn.addEventListener('click', () => applyFontSize(currentFontSize - FONT_STEP));
    fontSizeSlider.addEventListener('input', () => applyFontSize(parseInt(fontSizeSlider.value, 10)));
    resetFontBtn.addEventListener('click', () => applyFontSize(DEFAULT_FONT_SIZE));

    // --- Theme Management (Shared between Main Page & Settings Page) --- //
    const systemDarkMedia = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    const getSavedThemeMode = () => {
        const saved = storage.get('esv-theme');
        return saved === 'light' || saved === 'dark' ? saved : 'system';
    };

    const syncThemeUI = () => {
        const mode = getSavedThemeMode();
        const systemIsDark = systemDarkMedia ? systemDarkMedia.matches : false;
        const isDark = mode === 'dark' || (mode === 'system' && systemIsDark);

        document.documentElement.classList.toggle('dark-mode', isDark);
        if (themeColorMeta) {
            themeColorMeta.setAttribute('content', isDark ? THEME_COLORS.dark : THEME_COLORS.light);
        }

        themeSegmentBtns.forEach((btn) => {
            const active = btn.dataset.themeMode === mode;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });

        if (mode === 'system') {
            themeStatusText.textContent = `Following system (${isDark ? 'Dark' : 'Light'} active)`;
        } else if (mode === 'dark') {
            themeStatusText.textContent = 'Dark mode active';
        } else {
            themeStatusText.textContent = 'Light mode active';
        }
    };

    const setThemeMode = (mode) => {
        if (mode === 'light' || mode === 'dark') {
            storage.set('esv-theme', mode);
        } else {
            storage.remove('esv-theme');
        }
        syncThemeUI();
    };

    syncThemeUI();

    if (systemDarkMedia) {
        systemDarkMedia.addEventListener('change', () => {
            if (getSavedThemeMode() === 'system') {
                syncThemeUI();
            }
        });
    }

    toggleThemeBtn.addEventListener('click', () => {
        const currentlyDark = document.documentElement.classList.contains('dark-mode');
        setThemeMode(currentlyDark ? 'light' : 'dark');
    });

    themeSegmentBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            setThemeMode(btn.dataset.themeMode);
        });
    });

    // --- Screen Wake Lock (Keep Awake) --- //
    const supportsWakeLock = 'wakeLock' in navigator;
    let wakeLockSentinel = null;
    let keepAwakeEnabled = storage.get('esv-keep-awake') !== 'false';

    const syncWakeLockUI = () => {
        if (!supportsWakeLock) {
            settingsWakeLockToggle.disabled = true;
            settingsWakeLockToggle.setAttribute('aria-checked', 'false');
            wakeLockStatusText.textContent = 'Not supported on this browser';
            return;
        }

        settingsWakeLockToggle.setAttribute('aria-checked', String(keepAwakeEnabled));
        wakeLockStatusText.textContent = keepAwakeEnabled
            ? 'On — prevents screen from dimming or locking while open'
            : 'Off — follows device screen timeout';
    };

    const requestWakeLock = async () => {
        if (!supportsWakeLock || !keepAwakeEnabled || document.visibilityState !== 'visible') return;
        if (wakeLockSentinel && !wakeLockSentinel.released) return;

        try {
            const sentinel = await navigator.wakeLock.request('screen');
            if (!keepAwakeEnabled) {
                await sentinel.release();
                return;
            }
            wakeLockSentinel = sentinel;
            sentinel.addEventListener('release', () => {
                if (wakeLockSentinel === sentinel) {
                    wakeLockSentinel = null;
                }
            });
        } catch {
            // Silently ignore if gesture-gated on initial load or blocked by OS Low Power Mode
        }
    };

    const releaseWakeLock = async () => {
        if (!wakeLockSentinel) return;
        const sentinel = wakeLockSentinel;
        wakeLockSentinel = null;
        try {
            await sentinel.release();
        } catch {
            // Already released
        }
    };

    syncWakeLockUI();

    if (supportsWakeLock) {
        requestWakeLock();

        settingsWakeLockToggle.addEventListener('click', () => {
            keepAwakeEnabled = !keepAwakeEnabled;
            storage.set('esv-keep-awake', keepAwakeEnabled);
            syncWakeLockUI();
            if (keepAwakeEnabled) {
                requestWakeLock();
            } else {
                releaseWakeLock();
            }
        });

        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') {
                requestWakeLock();
            }
        });

        // Fallback acquisition on user interaction when mobile browsers require a gesture
        document.addEventListener('pointerdown', () => {
            if (keepAwakeEnabled && !wakeLockSentinel) {
                requestWakeLock();
            }
        }, { passive: true });
    }

    // --- App Version Reporting & Update Check --- //
    settingsVersionText.textContent = `v${APP_VERSION}`;

    let isCheckingUpdate = false;
    checkUpdatesBtn.addEventListener('click', async () => {
        if (isCheckingUpdate) return;
        isCheckingUpdate = true;
        checkUpdatesBtn.disabled = true;
        updateStatusText.hidden = false;
        updateStatusText.textContent = 'Checking for updates...';

        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg) await reg.update();
            }

            const res = await fetch('./app.js', { cache: 'reload' });
            if (res.ok) {
                const source = await res.text();
                const match = source.match(/APP_VERSION\s*=\s*['"]([^'"]+)['"]/);
                if (match && match[1] !== APP_VERSION) {
                    updateStatusText.textContent = `Updating to v${match[1]}...`;
                    if ('caches' in window) {
                        const keys = await caches.keys();
                        await Promise.all(
                            keys.filter((k) => k.startsWith('esv-shell-')).map((k) => caches.delete(k))
                        );
                    }
                    window.location.reload();
                    return;
                }
            }
            updateStatusText.textContent = 'Up to date';
        } catch {
            updateStatusText.textContent = 'Could not check for updates while offline';
        } finally {
            checkUpdatesBtn.disabled = false;
            isCheckingUpdate = false;
        }
    });

    // --- Two-Column Accordion Menu (Built Once with Event Delegation) --- //
    const bookElementsByName = new Map();

    const initAccordionMenu = () => {
        const columns = document.createElement('div');
        columns.className = 'menu-columns';

        const createColumn = (title) => {
            const col = document.createElement('div');
            col.className = 'menu-column';
            const header = document.createElement('div');
            header.className = 'column-header';
            header.textContent = title;
            col.appendChild(header);
            return col;
        };

        const otColumn = createColumn('Old Testament');
        const ntColumn = createColumn('New Testament');

        BOOK_NAMES.forEach((book, index) => {
            const bookBtn = document.createElement('button');
            bookBtn.type = 'button';
            bookBtn.className = 'book-item';
            bookBtn.dataset.book = book;
            bookBtn.textContent = book;
            bookElementsByName.set(book, bookBtn);

            if (index < 39) {
                otColumn.appendChild(bookBtn);
            } else {
                ntColumn.appendChild(bookBtn);
            }
        });

        columns.append(otColumn, ntColumn);
        navMenu.replaceChildren(columns);
    };

    const showChapterGridForBook = (book, shouldScroll = true) => {
        navMenu.querySelectorAll('.chapter-grid').forEach((el) => el.remove());
        navMenu.querySelectorAll('.book-item.active-book').forEach((el) => el.classList.remove('active-book'));

        const bookElement = bookElementsByName.get(book);
        if (!bookElement) return;
        bookElement.classList.add('active-book');

        const grid = document.createElement('div');
        grid.className = 'chapter-grid';
        const maxChapters = BIBLE_BOOKS[book] || 1;

        for (let i = 1; i <= maxChapters; i++) {
            const chapBtn = document.createElement('button');
            chapBtn.type = 'button';
            chapBtn.className = 'chapter-btn';
            chapBtn.dataset.book = book;
            chapBtn.dataset.chapter = String(i);
            chapBtn.textContent = String(i);

            if (book === currentBook && i === currentChapter) {
                chapBtn.classList.add('active-chapter');
            }

            grid.appendChild(chapBtn);
        }

        bookElement.insertAdjacentElement('afterend', grid);

        if (shouldScroll) {
            grid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    };

    const setMenuOpen = (isOpen) => {
        navMenu.classList.toggle('active', isOpen);
        navToggle.setAttribute('aria-expanded', String(isOpen));

        if (isOpen) {
            showChapterGridForBook(currentBook, false);
            requestAnimationFrame(() => {
                const activeEl = bookElementsByName.get(currentBook);
                if (activeEl) activeEl.scrollIntoView({ block: 'center' });
            });
        }
    };

    initAccordionMenu();

    navMenu.addEventListener('click', (e) => {
        const chapBtn = e.target.closest('.chapter-btn');
        if (chapBtn) {
            e.stopPropagation();
            setMenuOpen(false);
            navigateTo(`${chapBtn.dataset.book} ${chapBtn.dataset.chapter}`);
            return;
        }

        const bookBtn = e.target.closest('.book-item');
        if (bookBtn) {
            showChapterGridForBook(bookBtn.dataset.book, true);
        }
    });

    navToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setMenuOpen(!navMenu.classList.contains('active'));
    });

    document.addEventListener('click', (e) => {
        if (navMenu.classList.contains('active') && !e.target.closest('.nav-menu-container')) {
            setMenuOpen(false);
        }
    });

    if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
    }

    // --- View Switching (Reader <-> Settings Page) --- //
    const showSettingsView = () => {
        setMenuOpen(false);
        readerView.hidden = true;
        settingsView.hidden = false;
        updateDocumentTitle();
        window.scrollTo({ top: 0, behavior: 'instant' });
    };

    const showReaderView = (restoreScroll = false) => {
        settingsView.hidden = true;
        readerView.hidden = false;
        updateDocumentTitle();
        if (restoreScroll) {
            const targetY = savedReaderScrollY;
            window.scrollTo({ top: targetY, behavior: 'instant' });
            requestAnimationFrame(() => {
                window.scrollTo({ top: targetY, behavior: 'instant' });
            });
        }
    };

    openSettingsBtn.addEventListener('click', () => {
        savedReaderScrollY = window.scrollY;
        const url = new URL(window.location);
        url.searchParams.set('settings', '1');
        window.history.pushState({ view: 'settings' }, '', url);
        openedSettingsViaPush = true;
        showSettingsView();
    });

    const closeSettingsPage = () => {
        if (openedSettingsViaPush) {
            openedSettingsViaPush = false;
            window.history.back();
            return;
        }
        const url = new URL(window.location);
        url.searchParams.delete('settings');
        window.history.replaceState({}, '', url);
        showReaderView(true);
    };

    settingsBackBtn.addEventListener('click', closeSettingsPage);

    // --- Navigation & Query Parsing --- //
    const parseQueryToState = (query) => {
        const normalized = String(query || '').trim().replace(/\s+/g, ' ');
        const lower = normalized.toLowerCase();

        let foundBook = null;
        let matchedLength = 0;

        for (const entry of SEARCHABLE_BOOKS) {
            if (lower === entry.match || lower.startsWith(`${entry.match} `) || lower.startsWith(`${entry.match}.`)) {
                foundBook = entry.canonical;
                matchedLength = entry.match.length;
                break;
            }
        }

        if (!foundBook) {
            return { isPartial: false };
        }

        const maxChapters = BIBLE_BOOKS[foundBook];
        const remainder = normalized.slice(matchedLength).replace(/^[.\s]+/, '').trim();
        const numMatch = remainder.match(/^(\d+)/);
        const parsedNumber = numMatch ? parseInt(numMatch[1], 10) : 1;

        if (maxChapters === 1) {
            const isVerseInSingleChapBook = remainder !== '' && remainder !== '1';
            return {
                book: foundBook,
                chapter: 1,
                isPartial: isVerseInSingleChapBook || remainder.includes(':') || remainder.includes('-') || remainder.includes('–')
            };
        }

        const chapter = Math.min(maxChapters, Math.max(1, parsedNumber));
        const isPartial = remainder.includes(':') || remainder.includes('-') || remainder.includes('–');

        return { book: foundBook, chapter, isPartial };
    };

    const parseApiMetadata = (data) => {
        const firstRange = Array.isArray(data.parsed) && data.parsed[0];
        const firstMeta = Array.isArray(data.passage_meta) && data.passage_meta[0];
        if (!firstRange || firstRange.length < 2) return null;

        const startCode = firstRange[0];
        const bookIndex = Math.floor(startCode / 1000000) - 1;
        const chapter = Math.floor((startCode % 1000000) / 1000) || 1;
        const book = BOOK_NAMES[bookIndex];
        if (!book) return null;

        let isPartial = data.parsed.length > 1;
        if (!isPartial && firstMeta && Array.isArray(firstMeta.chapter_start)) {
            isPartial =
                firstRange[0] !== firstMeta.chapter_start[0] ||
                firstRange[1] !== firstMeta.chapter_start[1];
        }

        return { book, chapter, isPartial };
    };

    const syncUIToState = (parsedInfo) => {
        if (parsedInfo && parsedInfo.book) {
            currentBook = parsedInfo.book;
            currentChapter = parsedInfo.chapter;
            navToggleText.textContent = `${currentBook} ${currentChapter}`;
            updateDocumentTitle();
        }

        fullChapterContainer.hidden = !(parsedInfo && parsedInfo.isPartial);

        const isFirst = currentBook === BOOK_NAMES[0] && currentChapter === 1;
        const isLast = currentBook === BOOK_NAMES[BOOK_NAMES.length - 1] && currentChapter === BIBLE_BOOKS[currentBook];

        prevBtn.disabled = isFirst;
        nextBtn.disabled = isLast;
    };

    const goToPrevChapter = () => {
        let newChapter = currentChapter - 1;
        let newBook = currentBook;

        if (newChapter < 1) {
            const bookIndex = BOOK_NAMES.indexOf(currentBook);
            if (bookIndex > 0) {
                newBook = BOOK_NAMES[bookIndex - 1];
                newChapter = BIBLE_BOOKS[newBook];
            } else {
                return;
            }
        }
        navigateTo(`${newBook} ${newChapter}`);
    };

    const goToNextChapter = () => {
        let newChapter = currentChapter + 1;
        let newBook = currentBook;
        const maxChapter = BIBLE_BOOKS[currentBook];

        if (newChapter > maxChapter) {
            const bookIndex = BOOK_NAMES.indexOf(currentBook);
            if (bookIndex < BOOK_NAMES.length - 1) {
                newBook = BOOK_NAMES[bookIndex + 1];
                newChapter = 1;
            } else {
                return;
            }
        }
        navigateTo(`${newBook} ${newChapter}`);
    };

    const navigateTo = (query) => {
        const url = new URL(window.location);
        url.searchParams.delete('settings');
        url.searchParams.set('q', query);
        window.history.pushState({}, '', url);
        fetchESV(query, { scrollToTop: true });
    };

    fullChapterBtn.addEventListener('click', () => {
        navigateTo(`${currentBook} ${currentChapter}`);
    });

    prevBtn.addEventListener('click', goToPrevChapter);
    nextBtn.addEventListener('click', goToNextChapter);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (isSettingsOpen()) {
                closeSettingsPage();
                openSettingsBtn.focus();
                return;
            }
            if (navMenu.classList.contains('active')) {
                setMenuOpen(false);
                navToggle.focus();
            }
            return;
        }

        if (isSettingsOpen() || navMenu.classList.contains('active')) return;
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

        if (e.key === 'ArrowLeft' && !prevBtn.disabled) {
            goToPrevChapter();
        } else if (e.key === 'ArrowRight' && !nextBtn.disabled) {
            goToNextChapter();
        }
    });

    window.addEventListener('popstate', () => {
        const urlParams = new URLSearchParams(window.location.search);
        const wantsSettings = urlParams.get('settings') === '1';
        const query = urlParams.get('q') || storage.get('esv-last-passage') || 'John 1';

        if (wantsSettings) {
            showSettingsView();
        } else {
            openedSettingsViaPush = false;
            const samePassage = lastLoadedQuery === query;
            showReaderView(samePassage);
            if (!samePassage) {
                fetchESV(query, { scrollToTop: false });
            }
        }
    });

    // --- Passage Rendering & Footnote Links --- //
    const enhancePassageLinks = () => {
        contentDiv.querySelectorAll('a.fn[title]').forEach((anchor) => {
            const rawTitle = anchor.getAttribute('title') || '';
            const tmp = document.createElement('div');
            tmp.innerHTML = rawTitle;
            const cleanText = (tmp.textContent || '').trim();
            if (cleanText) {
                anchor.setAttribute('title', cleanText);
            } else {
                anchor.removeAttribute('title');
            }
        });

        contentDiv.querySelectorAll('a.copyright').forEach((anchor) => {
            anchor.setAttribute('href', 'https://www.esv.org');
            anchor.setAttribute('target', '_blank');
            anchor.setAttribute('rel', 'noopener noreferrer');
        });
    };

    contentDiv.addEventListener('click', (e) => {
        const anchor = e.target.closest('a[href^="#"]');
        if (!anchor) return;

        const targetId = anchor.getAttribute('href').slice(1);
        const targetEl = targetId ? document.getElementById(targetId) : null;
        if (!targetEl) return;

        e.preventDefault();
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const highlightContainer = targetEl.closest('span.footnote')?.parentElement || targetEl;
        highlightContainer.classList.remove('footnote-highlight');
        void highlightContainer.offsetWidth;
        highlightContainer.classList.add('footnote-highlight');
    });

    const renderPassageData = (data, originalQuery, scrollToTop) => {
        const authoritativeState = parseApiMetadata(data);
        if (authoritativeState) {
            syncUIToState(authoritativeState);
        }

        if (Array.isArray(data.passages) && data.passages.length > 0) {
            contentDiv.innerHTML = data.passages.join('<br>');
            enhancePassageLinks();
            lastLoadedQuery = originalQuery;
            storage.set('esv-last-passage', originalQuery);
        } else {
            const p = document.createElement('p');
            p.textContent = 'No passage found for the given query.';
            contentDiv.replaceChildren(p);
        }

        contentDiv.style.opacity = '1';
        if (scrollToTop && !isSettingsOpen()) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const renderFetchError = (message) => {
        const errorBox = document.createElement('div');
        errorBox.className = 'error-msg';

        const heading = document.createElement('strong');
        heading.textContent = 'Failed to fetch passage:';

        errorBox.append(heading, document.createElement('br'), document.createTextNode(message));
        contentDiv.replaceChildren(errorBox);
        contentDiv.style.opacity = '1';
    };

    // --- API Fetching with AbortController & Memory Cache --- //
    const buildApiQuery = (query, parsed) => {
        if (parsed.book && BIBLE_BOOKS[parsed.book] === 1 && !parsed.isPartial) {
            return parsed.book;
        }
        return query.trim();
    };

    const rememberPassageInCache = (cacheKey, data) => {
        if (passageMemoryCache.has(cacheKey)) {
            passageMemoryCache.delete(cacheKey);
        } else if (passageMemoryCache.size >= MAX_MEMORY_CACHE_ENTRIES) {
            const oldestKey = passageMemoryCache.keys().next().value;
            passageMemoryCache.delete(oldestKey);
        }
        passageMemoryCache.set(cacheKey, data);
    };

    async function fetchESV(query, { scrollToTop = true } = {}) {
        const cleanQuery = String(query || 'John 1').trim() || 'John 1';
        const optimisticState = parseQueryToState(cleanQuery);
        syncUIToState(optimisticState);

        const apiQuery = buildApiQuery(cleanQuery, optimisticState);
        const cacheKey = apiQuery.toLowerCase();

        if (activeFetchController) {
            activeFetchController.abort();
            activeFetchController = null;
        }

        if (passageMemoryCache.has(cacheKey)) {
            renderPassageData(passageMemoryCache.get(cacheKey), cleanQuery, scrollToTop);
            return;
        }

        const controller = new AbortController();
        activeFetchController = controller;

        contentDiv.innerHTML = '<em>Loading...</em>';
        contentDiv.style.opacity = '0.5';

        try {
            const apiParams = new URLSearchParams({
                'q': apiQuery,
                'include-passage-references': 'false',
                'include-verse-numbers': 'true',
                'include-first-verse-numbers': 'false',
                'include-footnotes': 'true',
                'include-footnote-body': 'true',
                'include-headings': 'true',
                'include-short-copyright': 'true',
                'include-copyright': 'false',
                'include-line-formatting': 'true',
                'include-chapter-numbers': 'true',
                'include-subheadings': 'true',
                'include-surrounding-chapters': 'false',
                'include-audio-link': 'false',
                'inline-styles': 'false',
                'wrapping-div': 'false',
                'include-book-titles': 'false'
            });

            const response = await fetch(`https://api.esv.org/v3/passage/html/?${apiParams}`, {
                method: 'GET',
                headers: {
                    'Authorization': `Token ${API_KEY}`
                },
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            if (controller.signal.aborted) return;

            if (Array.isArray(data.passages) && data.passages.length > 0) {
                rememberPassageInCache(cacheKey, data);
            }
            renderPassageData(data, cleanQuery, scrollToTop);
        } catch (error) {
            if (error.name === 'AbortError') return;
            renderFetchError(error.message || 'Network request failed.');
        } finally {
            if (activeFetchController === controller) {
                activeFetchController = null;
            }
        }
    }

    // --- Initial Load --- //
    const urlParams = new URLSearchParams(window.location.search);
    const urlQuery = urlParams.get('q');
    const savedQuery = storage.get('esv-last-passage');
    const initialQuery = urlQuery || savedQuery || 'John 1';

    if (!urlQuery && savedQuery) {
        const url = new URL(window.location);
        url.searchParams.set('q', savedQuery);
        window.history.replaceState({}, '', url);
    }

    if (urlParams.get('settings') === '1') {
        showSettingsView();
    }

    fetchESV(initialQuery, { scrollToTop: false });

    // --- PWA Install Banner --- //
    let deferredPrompt = null;
    const installBanner = document.getElementById('install-banner');
    const installBtn = document.getElementById('install-btn');
    const installText = document.getElementById('install-text');
    const closeBannerBtn = document.getElementById('close-banner-btn');

    const isStandalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        window.navigator.standalone === true;

    const isIosDevice = () => {
        const ua = window.navigator.userAgent.toLowerCase();
        const isClassicIos = /iphone|ipad|ipod/.test(ua);
        const isIpadOs = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
        return isClassicIos || isIpadOs;
    };

    const isBannerDismissed = storage.get('esv-install-dismissed') === '1';

    if (!isStandalone && !isBannerDismissed) {
        if (isIosDevice()) {
            installText.innerHTML = 'To install this app, tap the <b>Share</b> icon in Safari and select <b>Add to Home Screen</b>.';
            installBtn.style.display = 'none';
            installBanner.style.display = 'block';
        } else {
            window.addEventListener('beforeinstallprompt', (e) => {
                if (storage.get('esv-install-dismissed') === '1') return;
                e.preventDefault();
                deferredPrompt = e;
                installBanner.style.display = 'block';
            });

            installBtn.addEventListener('click', async () => {
                if (!deferredPrompt) return;
                deferredPrompt.prompt();
                const { outcome } = await deferredPrompt.userChoice;
                if (outcome === 'accepted') {
                    installBanner.style.display = 'none';
                }
                deferredPrompt = null;
            });
        }
    }

    closeBannerBtn.addEventListener('click', () => {
        installBanner.style.display = 'none';
        storage.set('esv-install-dismissed', '1');
    });
});
