const APP_VERSION = '2.2026.1206.2327';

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
            // Ignore quota or security errors in restricted webviews
        }
    },
    remove(key) {
        try {
            localStorage.removeItem(key);
        } catch {
            // Ignore security errors in restricted webviews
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

// --- Bible Metadata & Common Abbreviations --- //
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
    "gen": "Genesis", "ge": "Genesis", "gn": "Genesis",
    "ex": "Exodus", "exo": "Exodus", "exod": "Exodus",
    "lev": "Leviticus", "lv": "Leviticus",
    "num": "Numbers", "nm": "Numbers", "nb": "Numbers",
    "deut": "Deuteronomy", "dt": "Deuteronomy", "deu": "Deuteronomy",
    "josh": "Joshua", "jos": "Joshua",
    "judg": "Judges", "jdg": "Judges",
    "ru": "Ruth", "rth": "Ruth",
    "1 sam": "1 Samuel", "1sa": "1 Samuel", "1sam": "1 Samuel",
    "2 sam": "2 Samuel", "2sa": "2 Samuel", "2sam": "2 Samuel",
    "1 kgs": "1 Kings", "1ki": "1 Kings", "1kgs": "1 Kings",
    "2 kgs": "2 Kings", "2ki": "2 Kings", "2kgs": "2 Kings",
    "1 chr": "1 Chronicles", "1ch": "1 Chronicles", "1chron": "1 Chronicles",
    "2 chr": "2 Chronicles", "2ch": "2 Chronicles", "2chron": "2 Chronicles",
    "ezr": "Ezra",
    "neh": "Nehemiah", "ne": "Nehemiah",
    "esth": "Esther", "est": "Esther",
    "jb": "Job",
    "psalm": "Psalms", "ps": "Psalms", "psa": "Psalms", "pss": "Psalms",
    "prov": "Proverbs", "pr": "Proverbs", "prv": "Proverbs",
    "eccl": "Ecclesiastes", "ecc": "Ecclesiastes", "qoh": "Ecclesiastes",
    "song": "Song of Solomon", "song of songs": "Song of Solomon", "sos": "Song of Solomon", "canticles": "Song of Solomon",
    "isa": "Isaiah", "is": "Isaiah",
    "jer": "Jeremiah", "je": "Jeremiah",
    "lam": "Lamentations", "la": "Lamentations",
    "ezek": "Ezekiel", "eze": "Ezekiel", "ezk": "Ezekiel",
    "dan": "Daniel", "da": "Daniel", "dn": "Daniel",
    "hos": "Hosea", "ho": "Hosea",
    "jl": "Joel",
    "am": "Amos",
    "obad": "Obadiah", "ob": "Obadiah",
    "jon": "Jonah", "jnh": "Jonah",
    "mic": "Micah", "mi": "Micah",
    "nah": "Nahum", "na": "Nahum",
    "hab": "Habakkuk", "hb": "Habakkuk",
    "zeph": "Zephaniah", "zep": "Zephaniah",
    "hag": "Haggai", "hg": "Haggai",
    "zech": "Zechariah", "zec": "Zechariah",
    "mal": "Malachi", "ml": "Malachi",
    "matt": "Matthew", "mt": "Matthew", "mat": "Matthew",
    "mk": "Mark", "mrk": "Mark",
    "lk": "Luke", "luk": "Luke",
    "jn": "John", "jhn": "John",
    "ac": "Acts", "act": "Acts",
    "rom": "Romans", "ro": "Romans", "rm": "Romans",
    "1 cor": "1 Corinthians", "1co": "1 Corinthians", "1cor": "1 Corinthians",
    "2 cor": "2 Corinthians", "2co": "2 Corinthians", "2cor": "2 Corinthians",
    "gal": "Galatians", "ga": "Galatians",
    "eph": "Ephesians",
    "phil": "Philippians", "php": "Philippians",
    "col": "Colossians",
    "1 thess": "1 Thessalonians", "1th": "1 Thessalonians", "1thess": "1 Thessalonians",
    "2 thess": "2 Thessalonians", "2th": "2 Thessalonians", "2thess": "2 Thessalonians",
    "1 tim": "1 Timothy", "1ti": "1 Timothy", "1tim": "1 Timothy",
    "2 tim": "2 Timothy", "2ti": "2 Timothy", "2tim": "2 Timothy",
    "tit": "Titus",
    "phlm": "Philemon", "phm": "Philemon",
    "heb": "Hebrews",
    "jas": "James", "jm": "James",
    "1 pet": "1 Peter", "1pe": "1 Peter", "1pt": "1 Peter", "1pet": "1 Peter",
    "2 pet": "2 Peter", "2pe": "2 Peter", "2pt": "2 Peter", "2pet": "2 Peter",
    "1 jn": "1 John", "1jn": "1 John", "1john": "1 John",
    "2 jn": "2 John", "2jn": "2 John", "2john": "2 John",
    "3 jn": "3 John", "3jn": "3 John", "3john": "3 John",
    "jud": "Jude",
    "rev": "Revelation", "rv": "Revelation", "revelations": "Revelation"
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

const ESV_DEFAULT_PARAMS = {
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
};

const MAX_MEMORY_CACHE_ENTRIES = 50;
const MAX_RECENT_PASSAGES = 6;
const DEFAULT_AUTO_OPEN_MS = '1800000'; // 30 minutes
const CACHED_PASSAGE_STORAGE_KEY = 'esv-cached-passage-v1';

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
    // Views & Header
    const readerView = document.getElementById('reader-view');
    const readerHeader = document.getElementById('reader-header');
    const settingsView = document.getElementById('settings-view');
    const openSettingsBtn = document.getElementById('open-settings');
    const settingsBackBtn = document.getElementById('settings-back-btn');

    // Reader Controls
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
    const otColumn = document.getElementById('ot-column');
    const ntColumn = document.getElementById('nt-column');
    const otBooksContainer = document.getElementById('ot-books');
    const ntBooksContainer = document.getElementById('nt-books');
    const quickJumpForm = document.getElementById('quick-jump-form');
    const quickJumpInput = document.getElementById('quick-jump-input');
    const quickJumpSubmit = document.getElementById('quick-jump-submit');
    const recentPassagesContainer = document.getElementById('recent-passages');
    const chapterFooter = document.getElementById('chapter-footer');
    const footerPrevBtn = document.getElementById('footer-prev-btn');
    const footerNextBtn = document.getElementById('footer-next-btn');
    const themeColorMeta = document.getElementById('theme-color-meta');

    // Settings Controls
    const themeSegmentBtns = document.querySelectorAll('.segment-btn[data-theme-mode]');
    const systemSegmentBtn = document.querySelector('.segment-btn[data-theme-mode="system"]');
    const fontSizeValue = document.getElementById('font-size-value');
    const resetFontBtn = document.getElementById('reset-font-btn');
    const settingsDecreaseFontBtn = document.getElementById('settings-decrease-font');
    const settingsIncreaseFontBtn = document.getElementById('settings-increase-font');
    const fontSizeSlider = document.getElementById('font-size-slider');
    const settingsWakeLockToggle = document.getElementById('settings-wake-lock-toggle');
    const autoOpenSelect = document.getElementById('auto-open-select');
    const settingsVersionText = document.getElementById('settings-version-text');
    const checkUpdatesBtn = document.getElementById('check-updates-btn');

    let currentBook = 'John';
    let currentChapter = 1;
    let currentIsPartial = false;
    let lastLoadedQuery = null;
    let activeFetchController = null;
    let prefetchTimerId = null;
    let savedReaderScrollY = 0;
    let openedSettingsViaPush = false;

    if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
    }

    const isSettingsOpen = () => !settingsView.hidden;

    const updateDocumentTitle = () => {
        document.title = isSettingsOpen()
            ? 'Settings – ESV Bible'
            : `${currentBook} ${currentChapter} – ESV Bible`;
    };

    // --- Activity Tracking & Auto-Open Picker Setting --- //
    const savedAutoOpen = storage.get('esv-auto-open-ms');
    if (savedAutoOpen !== null && Array.from(autoOpenSelect.options).some((o) => o.value === savedAutoOpen)) {
        autoOpenSelect.value = savedAutoOpen;
    } else {
        autoOpenSelect.value = DEFAULT_AUTO_OPEN_MS;
    }

    autoOpenSelect.addEventListener('change', () => {
        storage.set('esv-auto-open-ms', autoOpenSelect.value);
    });

    const recordActivity = () => {
        storage.set('esv-last-active-at', Date.now());
    };

    const shouldAutoOpenPicker = ({ isExplicitDeepLink = false } = {}) => {
        if (isSettingsOpen() || isExplicitDeepLink) return false;
        const mode = storage.get('esv-auto-open-ms') ?? DEFAULT_AUTO_OPEN_MS;
        if (mode === 'off') return false;

        const thresholdMs = parseInt(mode, 10);
        if (thresholdMs === 0) return true;

        const lastActive = parseInt(storage.get('esv-last-active-at') || '0', 10);
        if (!lastActive) return false;
        return Date.now() - lastActive >= thresholdMs;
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
        fontSizeValue.textContent = cssSize;
        fontSizeSlider.value = String(clamped);

        const atMin = clamped <= MIN_FONT_SIZE;
        const atMax = clamped >= MAX_FONT_SIZE;
        decreaseFontBtn.disabled = atMin;
        settingsDecreaseFontBtn.disabled = atMin;
        increaseFontBtn.disabled = atMax;
        settingsIncreaseFontBtn.disabled = atMax;
        resetFontBtn.hidden = clamped === DEFAULT_FONT_SIZE;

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

        if (systemSegmentBtn) {
            systemSegmentBtn.textContent = mode === 'system'
                ? `System (${isDark ? 'Dark' : 'Light'})`
                : 'System';
        }

        themeSegmentBtns.forEach((btn) => {
            const active = btn.dataset.themeMode === mode;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
        });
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
            return;
        }
        settingsWakeLockToggle.setAttribute('aria-checked', String(keepAwakeEnabled));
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

        document.addEventListener('pointerdown', () => {
            if (keepAwakeEnabled && !wakeLockSentinel) {
                requestWakeLock();
            }
        }, { passive: true });
    }

    // --- App Version Reporting & Atomic Update Check --- //
    settingsVersionText.textContent = `v${APP_VERSION} UTC`;

    let isCheckingUpdate = false;
    checkUpdatesBtn.addEventListener('click', async () => {
        if (isCheckingUpdate) return;
        isCheckingUpdate = true;
        checkUpdatesBtn.disabled = true;
        checkUpdatesBtn.textContent = 'Checking...';

        try {
            if ('serviceWorker' in navigator) {
                const reg = await navigator.serviceWorker.getRegistration();
                if (reg) await reg.update();
            }

            const res = await fetch(`./index.html?_=${Date.now()}`, { cache: 'reload' });
            if (res.ok) {
                const html = await res.text();
                const match = html.match(/app\.js\?v=([^"'&>\s]+)/);
                if (match && match[1] !== APP_VERSION) {
                    checkUpdatesBtn.textContent = 'Updating...';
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
            checkUpdatesBtn.textContent = 'Up to date ✓';
        } catch {
            checkUpdatesBtn.textContent = 'Offline';
        } finally {
            setTimeout(() => {
                checkUpdatesBtn.textContent = 'Check Update';
                checkUpdatesBtn.disabled = false;
                isCheckingUpdate = false;
            }, 1800);
        }
    });

    // --- Recent Passages History --- //
    const getRecentPassages = () => {
        try {
            const parsed = JSON.parse(storage.get('esv-recent-passages') || '[]');
            return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
        } catch {
            return [];
        }
    };

    const recordRecentPassage = (label) => {
        if (!label) return;
        const lower = label.toLowerCase();
        const updated = [label, ...getRecentPassages().filter((p) => p.toLowerCase() !== lower)]
            .slice(0, MAX_RECENT_PASSAGES);
        storage.set('esv-recent-passages', JSON.stringify(updated));
    };

    const getCurrentDisplayLabel = () => (
        currentIsPartial && lastLoadedQuery
            ? lastLoadedQuery
            : `${currentBook} ${currentChapter}`
    );

    const renderRecentPassages = () => {
        const activeLabelLower = getCurrentDisplayLabel().toLowerCase();
        const currentChapLower = `${currentBook} ${currentChapter}`.toLowerCase();
        const others = getRecentPassages()
            .filter((item) => {
                const l = item.toLowerCase();
                return l !== activeLabelLower && l !== currentChapLower;
            })
            .slice(0, 4);

        if (others.length === 0) {
            recentPassagesContainer.hidden = true;
            recentPassagesContainer.replaceChildren();
            return;
        }

        const labelSpan = document.createElement('span');
        labelSpan.className = 'recent-label';
        labelSpan.textContent = 'Recent';

        const fragment = document.createDocumentFragment();
        fragment.appendChild(labelSpan);

        others.forEach((passage) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'recent-chip';
            chip.dataset.query = passage;
            chip.textContent = passage;
            fragment.appendChild(chip);
        });

        recentPassagesContainer.replaceChildren(fragment);
        recentPassagesContainer.hidden = false;
    };

    recentPassagesContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.recent-chip');
        if (!chip) return;
        e.stopPropagation();
        setMenuOpen(false);
        navigateTo(chip.dataset.query);
    });

    // --- Two-Column Independent-Scroll Menu & Quick-Jump Filter --- //
    const bookElementsByName = new Map();

    const initAccordionMenu = () => {
        const otFrag = document.createDocumentFragment();
        const ntFrag = document.createDocumentFragment();

        BOOK_NAMES.forEach((book, index) => {
            const bookBtn = document.createElement('button');
            bookBtn.type = 'button';
            bookBtn.className = 'book-item';
            bookBtn.dataset.book = book;
            bookBtn.textContent = book;
            bookElementsByName.set(book, bookBtn);

            if (index < 39) {
                otFrag.appendChild(bookBtn);
            } else {
                ntFrag.appendChild(bookBtn);
            }
        });

        otBooksContainer.replaceChildren(otFrag);
        ntBooksContainer.replaceChildren(ntFrag);
    };

    const showChapterGridForBook = (book, { shouldScroll = true, previewChapter = null } = {}) => {
        navMenu.querySelectorAll('.chapter-grid').forEach((el) => el.remove());
        navMenu.querySelectorAll('.book-item.active-book').forEach((el) => el.classList.remove('active-book'));

        const bookElement = bookElementsByName.get(book);
        if (!bookElement || bookElement.hidden) return;
        bookElement.classList.add('active-book');

        const grid = document.createElement('div');
        grid.className = 'chapter-grid';
        const maxChapters = BIBLE_BOOKS[book] || 1;
        let previewBtn = null;

        for (let i = 1; i <= maxChapters; i++) {
            const chapBtn = document.createElement('button');
            chapBtn.type = 'button';
            chapBtn.className = 'chapter-btn';
            chapBtn.dataset.book = book;
            chapBtn.dataset.chapter = String(i);
            chapBtn.textContent = String(i);

            if (previewChapter !== null && i === previewChapter) {
                chapBtn.classList.add('preview-chapter');
                previewBtn = chapBtn;
            } else if (previewChapter === null && book === currentBook && i === currentChapter) {
                chapBtn.classList.add('active-chapter');
            }

            grid.appendChild(chapBtn);
        }

        bookElement.insertAdjacentElement('afterend', grid);

        if (shouldScroll) {
            const target = previewBtn || grid;
            target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
    };

    const parseQuickJumpInput = (rawValue) => {
        const cleaned = String(rawValue || '').trim().replace(/\s+/g, ' ');
        if (!cleaned) {
            return { raw: '', bookPart: '', remainder: '', exactBook: null, matchedBooks: BOOK_NAMES };
        }

        // Split optional trailing chapter/verse part (e.g. "1 cor 13:4", "ps 46", "rom 8")
        const refMatch = cleaned.match(/^([1-3]?\s*[a-zA-Z][a-zA-Z.\s]*?)(?:\s+(\d+.*))?$/);
        const bookPart = (refMatch ? refMatch[1] : cleaned).replace(/\.$/, '').trim().toLowerCase();
        const remainder = refMatch && refMatch[2] ? refMatch[2].trim() : '';

        let exactBook = null;
        for (const entry of SEARCHABLE_BOOKS) {
            if (entry.match === bookPart) {
                exactBook = entry.canonical;
                break;
            }
        }

        // Prefix matches first, then substring matches
        const prefixMatches = BOOK_NAMES.filter((name) => {
            const lower = name.toLowerCase();
            const withoutNum = lower.replace(/^[1-3]\s+/, '');
            return lower.startsWith(bookPart) || withoutNum.startsWith(bookPart);
        });

        let matchedBooks = prefixMatches;
        if (matchedBooks.length === 0 && exactBook) {
            matchedBooks = [exactBook];
        } else if (matchedBooks.length === 0) {
            matchedBooks = BOOK_NAMES.filter((name) => name.toLowerCase().includes(bookPart));
        } else if (exactBook && !matchedBooks.includes(exactBook)) {
            matchedBooks = [exactBook, ...matchedBooks];
        }

        return { raw: cleaned, bookPart, remainder, exactBook, matchedBooks };
    };

    const resetMenuFilter = () => {
        quickJumpInput.value = '';
        quickJumpSubmit.hidden = true;
        navMenu.querySelectorAll('.empty-filter-msg').forEach((el) => el.remove());
        bookElementsByName.forEach((btn) => {
            btn.hidden = false;
        });
    };

    const handleQuickJumpFilterChange = () => {
        const parsed = parseQuickJumpInput(quickJumpInput.value);
        navMenu.querySelectorAll('.empty-filter-msg').forEach((el) => el.remove());

        if (!parsed.raw) {
            quickJumpSubmit.hidden = true;
            bookElementsByName.forEach((btn) => { btn.hidden = false; });
            showChapterGridForBook(currentBook, { shouldScroll: false });
            return;
        }

        const matchedSet = new Set(parsed.matchedBooks);
        let otVisible = 0;
        let ntVisible = 0;

        BOOK_NAMES.forEach((book, idx) => {
            const btn = bookElementsByName.get(book);
            const visible = matchedSet.has(book);
            btn.hidden = !visible;
            if (visible) {
                if (idx < 39) otVisible++;
                else ntVisible++;
            }
        });

        if (otVisible === 0) {
            const msg = document.createElement('div');
            msg.className = 'empty-filter-msg';
            msg.textContent = 'No OT matches';
            otBooksContainer.appendChild(msg);
        }
        if (ntVisible === 0) {
            const msg = document.createElement('div');
            msg.className = 'empty-filter-msg';
            msg.textContent = 'No NT matches';
            ntBooksContainer.appendChild(msg);
        }

        const primaryBook = parsed.exactBook || (parsed.matchedBooks.length === 1 ? parsed.matchedBooks[0] : null);
        const chapMatch = parsed.remainder.match(/^(\d+)/);
        const typedChap = chapMatch ? parseInt(chapMatch[1], 10) : null;

        quickJumpSubmit.hidden = !(primaryBook || parsed.matchedBooks.length > 0);

        if (primaryBook) {
            const maxCh = BIBLE_BOOKS[primaryBook] || 1;
            const validPreview = typedChap && typedChap >= 1 && typedChap <= maxCh ? typedChap : null;
            showChapterGridForBook(primaryBook, { shouldScroll: true, previewChapter: validPreview });
        } else {
            navMenu.querySelectorAll('.chapter-grid').forEach((el) => el.remove());
        }
    };

    quickJumpInput.addEventListener('input', handleQuickJumpFilterChange);

    quickJumpForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const parsed = parseQuickJumpInput(quickJumpInput.value);
        if (!parsed.raw) return;

        const targetBook = parsed.exactBook || parsed.matchedBooks[0];
        let targetQuery = parsed.raw;

        if (targetBook) {
            targetQuery = parsed.remainder
                ? `${targetBook} ${parsed.remainder}`
                : `${targetBook} 1`;
        }

        setMenuOpen(false);
        navigateTo(targetQuery);
    });

    const setMenuOpen = (isOpen) => {
        navMenu.classList.toggle('active', isOpen);
        navToggle.setAttribute('aria-expanded', String(isOpen));

        if (isOpen) {
            readerHeader.classList.remove('header-hidden');
            resetMenuFilter();
            renderRecentPassages();
            showChapterGridForBook(currentBook, { shouldScroll: false });

            requestAnimationFrame(() => {
                const isOt = BOOK_NAMES.indexOf(currentBook) < 39;
                if (isOt) {
                    ntColumn.scrollTop = 0;
                } else {
                    otColumn.scrollTop = 0;
                }

                const activeEl = bookElementsByName.get(currentBook);
                if (activeEl) activeEl.scrollIntoView({ block: 'center' });

                if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                    quickJumpInput.focus({ preventScroll: true });
                }
            });
        } else {
            recordActivity();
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
            const book = bookBtn.dataset.book;
            if (BIBLE_BOOKS[book] === 1) {
                setMenuOpen(false);
                navigateTo(`${book} 1`);
                return;
            }
            showChapterGridForBook(book, { shouldScroll: true });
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

    // --- Auto-Hiding Header on Scroll --- //
    let lastScrollY = window.scrollY;
    window.addEventListener('scroll', () => {
        if (isSettingsOpen() || navMenu.classList.contains('active')) return;
        const currentY = window.scrollY;
        const delta = currentY - lastScrollY;

        if (currentY <= 50) {
            readerHeader.classList.remove('header-hidden');
            lastScrollY = currentY;
            return;
        }

        if (delta > 12) {
            readerHeader.classList.add('header-hidden');
            lastScrollY = currentY;
        } else if (delta < -10) {
            readerHeader.classList.remove('header-hidden');
            lastScrollY = currentY;
        }
    }, { passive: true });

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
        readerHeader.classList.remove('header-hidden');
        updateDocumentTitle();
        if (restoreScroll) {
            const targetY = savedReaderScrollY;
            window.scrollTo({ top: targetY, behavior: 'instant' });
            requestAnimationFrame(() => {
                window.scrollTo({ top: targetY, behavior: 'instant' });
                lastScrollY = targetY;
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
    const getPrevChapterRef = (book, chapter) => {
        if (chapter > 1) return `${book} ${chapter - 1}`;
        const idx = BOOK_NAMES.indexOf(book);
        if (idx > 0) {
            const prevBook = BOOK_NAMES[idx - 1];
            return `${prevBook} ${BIBLE_BOOKS[prevBook]}`;
        }
        return null;
    };

    const getNextChapterRef = (book, chapter) => {
        const maxChap = BIBLE_BOOKS[book] || 1;
        if (chapter < maxChap) return `${book} ${chapter + 1}`;
        const idx = BOOK_NAMES.indexOf(book);
        if (idx >= 0 && idx < BOOK_NAMES.length - 1) {
            return `${BOOK_NAMES[idx + 1]} 1`;
        }
        return null;
    };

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

    const syncChapterFooter = () => {
        const prevRef = getPrevChapterRef(currentBook, currentChapter);
        const nextRef = getNextChapterRef(currentBook, currentChapter);

        footerPrevBtn.hidden = !prevRef;
        if (prevRef) {
            footerPrevBtn.textContent = `‹ ${prevRef}`;
            footerPrevBtn.dataset.query = prevRef;
        }

        footerNextBtn.hidden = !nextRef;
        if (nextRef) {
            footerNextBtn.textContent = `${nextRef} ›`;
            footerNextBtn.dataset.query = nextRef;
        }

        chapterFooter.hidden = !prevRef && !nextRef;
    };

    const syncUIToState = (parsedInfo) => {
        if (parsedInfo && parsedInfo.book) {
            currentBook = parsedInfo.book;
            currentChapter = parsedInfo.chapter;
            navToggleText.textContent = `${currentBook} ${currentChapter}`;
            updateDocumentTitle();
        }

        currentIsPartial = Boolean(parsedInfo && parsedInfo.isPartial);
        fullChapterContainer.hidden = !currentIsPartial;

        const prevRef = getPrevChapterRef(currentBook, currentChapter);
        const nextRef = getNextChapterRef(currentBook, currentChapter);

        prevBtn.disabled = !prevRef;
        nextBtn.disabled = !nextRef;
    };

    const goToPrevChapter = () => {
        const prevRef = getPrevChapterRef(currentBook, currentChapter);
        if (prevRef) navigateTo(prevRef);
    };

    const goToNextChapter = () => {
        const nextRef = getNextChapterRef(currentBook, currentChapter);
        if (nextRef) navigateTo(nextRef);
    };

    const navigateTo = (query) => {
        recordActivity();
        readerHeader.classList.remove('header-hidden');
        const url = new URL(window.location);
        url.searchParams.delete('settings');
        url.searchParams.set('q', query);
        window.history.pushState({}, '', url);
        fetchESV(query, { scrollToTop: true });
    };

    fullChapterBtn.addEventListener('click', () => navigateTo(`${currentBook} ${currentChapter}`));
    prevBtn.addEventListener('click', goToPrevChapter);
    nextBtn.addEventListener('click', goToNextChapter);
    footerPrevBtn.addEventListener('click', () => {
        if (footerPrevBtn.dataset.query) navigateTo(footerPrevBtn.dataset.query);
    });
    footerNextBtn.addEventListener('click', () => {
        if (footerNextBtn.dataset.query) navigateTo(footerNextBtn.dataset.query);
    });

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
            const samePassage = lastLoadedQuery && lastLoadedQuery.toLowerCase() === query.trim().toLowerCase();
            showReaderView(Boolean(samePassage));
            if (!samePassage) {
                fetchESV(query, { scrollToTop: false });
            }
        }
    });

    // Re-check Wake Lock and Inactivity Auto-Open on App Resume
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') {
            recordActivity();
            return;
        }
        if (document.visibilityState === 'visible') {
            requestWakeLock();
            if (shouldAutoOpenPicker()) {
                setMenuOpen(true);
            }
            recordActivity();
        }
    });

    // --- Passage Rendering, Footnotes & Instant Startup HTML Cache --- //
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

    // Idle Prefetch of Adjacent Chapters (Next + Prev) for 0ms Page Turns
    const prefetchPassageSilently = async (chapterRef) => {
        if (!chapterRef) return;
        const parsed = parseQueryToState(chapterRef);
        const apiQuery = buildApiQuery(chapterRef, parsed);
        const cacheKey = apiQuery.toLowerCase();
        if (passageMemoryCache.has(cacheKey)) return;

        try {
            const apiParams = new URLSearchParams({ q: apiQuery, ...ESV_DEFAULT_PARAMS });
            const res = await fetch(`https://api.esv.org/v3/passage/html/?${apiParams}`, {
                method: 'GET',
                headers: { 'Authorization': `Token ${API_KEY}` }
            });
            if (!res.ok) return;
            const data = await res.json();
            if (Array.isArray(data.passages) && data.passages.length > 0) {
                rememberPassageInCache(cacheKey, data);
            }
        } catch {
            // Silent background prefetch
        }
    };

    const scheduleAdjacentPrefetch = () => {
        if (prefetchTimerId !== null) {
            clearTimeout(prefetchTimerId);
        }
        const nextRef = getNextChapterRef(currentBook, currentChapter);
        const prevRef = getPrevChapterRef(currentBook, currentChapter);

        prefetchTimerId = setTimeout(() => {
            const run = () => {
                prefetchPassageSilently(nextRef);
                prefetchPassageSilently(prevRef);
            };
            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(run, { timeout: 2000 });
            } else {
                run();
            }
        }, 500);
    };

    const renderPassageData = (data, originalQuery, scrollToTop) => {
        const authoritativeState = parseApiMetadata(data);
        if (authoritativeState) {
            syncUIToState(authoritativeState);
        }

        if (Array.isArray(data.passages) && data.passages.length > 0) {
            const html = data.passages.join('<br>');
            contentDiv.innerHTML = html;
            enhancePassageLinks();

            const canonicalLabel = currentIsPartial
                ? (data.canonical || originalQuery)
                : `${currentBook} ${currentChapter}`;

            lastLoadedQuery = originalQuery;
            storage.set('esv-last-passage', originalQuery);
            storage.set(CACHED_PASSAGE_STORAGE_KEY, JSON.stringify({
                query: originalQuery,
                book: currentBook,
                chapter: currentChapter,
                isPartial: currentIsPartial,
                html
            }));
            recordRecentPassage(canonicalLabel);
            syncChapterFooter();
            scheduleAdjacentPrefetch();
        } else {
            const p = document.createElement('p');
            p.textContent = 'No passage found for the given query.';
            contentDiv.replaceChildren(p);
            chapterFooter.hidden = true;
        }

        contentDiv.style.opacity = '1';
        if (scrollToTop && !isSettingsOpen()) {
            readerHeader.classList.remove('header-hidden');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            lastScrollY = 0;
        }
    };

    const tryInstantCachedRestore = (query) => {
        try {
            const raw = storage.get(CACHED_PASSAGE_STORAGE_KEY);
            if (!raw) return false;
            const saved = JSON.parse(raw);
            if (!saved || !saved.html || !saved.query) return false;
            if (saved.query.trim().toLowerCase() !== query.trim().toLowerCase()) return false;

            syncUIToState({
                book: saved.book,
                chapter: saved.chapter,
                isPartial: Boolean(saved.isPartial)
            });
            contentDiv.innerHTML = saved.html;
            enhancePassageLinks();
            contentDiv.style.opacity = '1';
            lastLoadedQuery = query;
            syncChapterFooter();
            scheduleAdjacentPrefetch();
            return true;
        } catch {
            return false;
        }
    };

    const renderFetchError = (message) => {
        const errorBox = document.createElement('div');
        errorBox.className = 'error-msg';

        const heading = document.createElement('strong');
        heading.textContent = 'Failed to fetch passage:';

        errorBox.append(heading, document.createElement('br'), document.createTextNode(message));
        contentDiv.replaceChildren(errorBox);
        chapterFooter.hidden = true;
        contentDiv.style.opacity = '1';
    };

    async function fetchESV(query, { scrollToTop = true, silentRefresh = false } = {}) {
        const cleanQuery = String(query || 'John 1').trim() || 'John 1';
        const optimisticState = parseQueryToState(cleanQuery);
        if (!silentRefresh) {
            syncUIToState(optimisticState);
        }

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

        if (!silentRefresh) {
            if (!contentDiv.hasChildNodes()) {
                contentDiv.innerHTML = '<em>Loading...</em>';
            }
            contentDiv.style.opacity = '0.5';
        }

        try {
            const apiParams = new URLSearchParams({ q: apiQuery, ...ESV_DEFAULT_PARAMS });
            const response = await fetch(`https://api.esv.org/v3/passage/html/?${apiParams}`, {
                method: 'GET',
                headers: { 'Authorization': `Token ${API_KEY}` },
                signal: controller.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            if (controller.signal.aborted) return;

            if (Array.isArray(data.passages) && data.passages.length > 0) {
                rememberPassageInCache(cacheKey, data);
                if (!silentRefresh) {
                    renderPassageData(data, cleanQuery, scrollToTop);
                }
            } else if (!silentRefresh) {
                renderPassageData(data, cleanQuery, scrollToTop);
            }
        } catch (error) {
            if (error.name === 'AbortError' || silentRefresh) return;
            renderFetchError(error.message || 'Network request failed.');
        } finally {
            if (activeFetchController === controller) {
                activeFetchController = null;
            }
        }
    }

    // --- Cold Startup Sequence --- //
    const urlParams = new URLSearchParams(window.location.search);
    const urlQuery = urlParams.get('q');
    const savedQuery = storage.get('esv-last-passage');
    const initialQuery = urlQuery || savedQuery || 'John 1';

    const isExplicitDeepLink = Boolean(
        urlQuery &&
        (!savedQuery || urlQuery.trim().toLowerCase() !== savedQuery.trim().toLowerCase())
    );

    if (!urlQuery && savedQuery) {
        const url = new URL(window.location);
        url.searchParams.set('q', savedQuery);
        window.history.replaceState({}, '', url);
    }

    if (urlParams.get('settings') === '1') {
        showSettingsView();
    }

    // 1. Paint synchronously in < 5ms if cached HTML matches initial query
    const restoredSynchronously = tryInstantCachedRestore(initialQuery);
    if (restoredSynchronously) {
        // Warm memory cache quietly without touching DOM or flashing
        fetchESV(initialQuery, { scrollToTop: false, silentRefresh: true });
    } else {
        fetchESV(initialQuery, { scrollToTop: false });
    }

    // 2. Auto-open passage picker if returning after inactivity threshold
    if (shouldAutoOpenPicker({ isExplicitDeepLink })) {
        setMenuOpen(true);
    }
    recordActivity();

    // --- PWA Install Banner --- //
    let deferredPrompt = null;
    const installBanner = document.getElementById('install-banner');
    const installBtn = document.getElementById('install-btn');
    const installText = document.getElementById('install-text');
    const closeBannerBtn = document.getElementById('close-banner-btn');

    const isStandalone =
        window.matchMedia('(display-mode: fullscreen)').matches ||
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
