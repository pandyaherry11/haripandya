/* =========================================================
   Hari Dictionary — dictionary logic
   Definitions: dictionaryapi.dev, then Wiktionary
   Suggestions: Datamuse
   Translations: Google Translate (dict-chrome-ex endpoint)
   ========================================================= */

(() => {
  "use strict";

  const DICT_API = "https://api.dictionaryapi.dev/api/v2/entries/en/";
  const WIKT_API = "https://en.wiktionary.org/api/rest_v1/page/definition/";
  const SUG_API = "https://api.datamuse.com/sug";
  const TRANS_API = "https://clients5.google.com/translate_a/t";
  const DEFAULT_TITLE = "Hari Dictionary — An English dictionary, out loud";
  const DEFAULT_VISIBLE_LANGS = 10;
  const MAX_TRANSLATION_CACHE = 120;
  const TRANSLATION_CONCURRENCY = 4;
  const SPELLCHECK_DELAY = 520;
  const LOOKUP_CACHE_TTL = 10 * 60 * 1000;
  const MAX_LOOKUP_CACHE = 40;

  const STORAGE = {
    recent: "hari.recent.v1",
    saved: "hari.saved.v1",
    theme: "hari.theme.v1",
    autoVoice: "hari.autovoice.v1",
    translations: "hari.translations.v1",
  };

  const LEGACY_STORAGE = {
    "hari.recent.v1": "lexica.recent.v1",
    "hari.saved.v1": "lexica.saved.v1",
    "hari.theme.v1": "lexica.theme.v1",
    "hari.autovoice.v1": "lexica.autovoice.v1",
    "hari.translations.v1": "lexica.translations.v1",
  };

  /* ---------------------------------------------------------
     Languages
     --------------------------------------------------------- */

  const LANGS = [
    { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
    { code: "hi", name: "Hindi", native: "हिन्दी" },
    { code: "mr", name: "Marathi", native: "मराठी" },
    { code: "bn", name: "Bengali", native: "বাংলা" },
    { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
    { code: "ta", name: "Tamil", native: "தமிழ்" },
    { code: "te", name: "Telugu", native: "తెలుగు" },
    { code: "kn", name: "Kannada", native: "ಕನ್ನಡ" },
    { code: "ml", name: "Malayalam", native: "മലയാളം" },
    { code: "ur", name: "Urdu", native: "اردو", rtl: true },
    { code: "ar", name: "Arabic", native: "العربية", rtl: true },
    { code: "fr", name: "French", native: "Français" },
    { code: "es", name: "Spanish", native: "Español" },
    { code: "de", name: "German", native: "Deutsch" },
    { code: "pt", name: "Portuguese", native: "Português" },
    { code: "ru", name: "Russian", native: "Русский" },
    { code: "ja", name: "Japanese", native: "日本語" },
    { code: "zh-CN", name: "Chinese", native: "中文" },
    { code: "ko", name: "Korean", native: "한국어" },
    { code: "tr", name: "Turkish", native: "Türkçe" },
    { code: "id", name: "Indonesian", native: "Bahasa Indonesia" },
    { code: "fa", name: "Persian", native: "فارسی", rtl: true },
    { code: "sw", name: "Swahili", native: "Kiswahili" },
    { code: "th", name: "Thai", native: "ไทย" },
    { code: "vi", name: "Vietnamese", native: "Tiếng Việt" },
    { code: "it", name: "Italian", native: "Italiano" },
    { code: "nl", name: "Dutch", native: "Nederlands" },
    { code: "he", name: "Hebrew", native: "עברית", rtl: true },
    { code: "el", name: "Greek", native: "Ελληνικά" },
    { code: "sa", name: "Sanskrit", native: "संस्कृतम्" },
  ];

  const LANG_BY_CODE = new Map(LANGS.map((lang) => [lang.code, lang]));

  /* Hand-checked Gujarati and Hindi for the curated words. These
     take priority over machine translation. */
  const TRANSLATION_OVERRIDES = {
    serendipity: { gu: "સુખદ સંયોગ", hi: "सुखद संयोग" },
    ephemeral: { gu: "ક્ષણભંગુર", hi: "क्षणभंगुर" },
    eloquent: { gu: "વાક્પટુ", hi: "वाक्पटु" },
    wanderlust: { gu: "ભ્રમણની ધૂન", hi: "भ्रमण की लालसा" },
    petrichor: { gu: "વરસાદ પછીની માટીની સુગંધ", hi: "वर्षा के बाद मिट्टी की सोंधी गंध" },
    halcyon: { gu: "શાંત અને સુખદ", hi: "शांत और सुखद" },
    lucid: { gu: "સ્પષ્ટ", hi: "स्पष्ट" },
    solace: { gu: "આશ્વાસન", hi: "सांत्वना" },
    verdant: { gu: "લીલાછમ", hi: "हरा-भरा" },
    sonorous: { gu: "ગુંજતો", hi: "गूंजता हुआ" },
    mellifluous: { gu: "મધુર", hi: "मधुर" },
    quixotic: { gu: "કલ્પનાશીલ આદર્શવાદી", hi: "काल्पनिक आदर्शवादी" },
    zephyr: { gu: "હળવો પવન", hi: "हल्की बयार" },
    resplendent: { gu: "ઝળહળતું", hi: "चमकदार" },
  };

  /* ---------------------------------------------------------
     Curated words — word of the day & discovery
     --------------------------------------------------------- */

  const CURATED = [
    { word: "serendipity", ipa: "/ˌser.ənˈdɪp.ə.ti/", pos: "noun", gloss: "The luck of finding something good without looking for it." },
    { word: "ephemeral", ipa: "/ɪˈfem.ər.əl/", pos: "adjective", gloss: "Lasting for only a very short time." },
    { word: "eloquent", ipa: "/ˈel.ə.kwənt/", pos: "adjective", gloss: "Fluent, graceful, and persuasive in speech or writing." },
    { word: "wanderlust", ipa: "/ˈwɒn.də.lʌst/", pos: "noun", gloss: "A restless urge to travel and see the world." },
    { word: "petrichor", ipa: "/ˈpet.rɪ.kɔːr/", pos: "noun", gloss: "The earthy scent that follows rain on dry ground." },
    { word: "halcyon", ipa: "/ˈhæl.si.ən/", pos: "adjective", gloss: "Calm, peaceful, and happily idyllic." },
    { word: "lucid", ipa: "/ˈluː.sɪd/", pos: "adjective", gloss: "Clear enough to be understood easily." },
    { word: "solace", ipa: "/ˈsɒl.əs/", pos: "noun", gloss: "Comfort in a time of sadness or trouble." },
    { word: "verdant", ipa: "/ˈvɜː.dənt/", pos: "adjective", gloss: "Green with lush, healthy vegetation." },
    { word: "sonorous", ipa: "/ˈsɒn.ər.əs/", pos: "adjective", gloss: "Deep, rich, and resonant in sound." },
    { word: "mellifluous", ipa: "/məˈlɪf.lu.əs/", pos: "adjective", gloss: "Sweet and musical to the ear." },
    { word: "quixotic", ipa: "/kwɪkˈsɒt.ɪk/", pos: "adjective", gloss: "Idealistic in a way that is wildly impractical." },
    { word: "zephyr", ipa: "/ˈzef.ər/", pos: "noun", gloss: "A soft, gentle breeze." },
    { word: "resplendent", ipa: "/rɪˈsplen.dənt/", pos: "adjective", gloss: "Shining brilliantly; splendid to behold." },
    { word: "aurora", ipa: "/ɔːˈrɔː.rə/", pos: "noun", gloss: "A ribbon of coloured light in the polar sky." },
    { word: "soliloquy", ipa: "/səˈlɪl.ə.kwi/", pos: "noun", gloss: "A speech spoken aloud while a character is alone." },
    { word: "ethereal", ipa: "/iˈθɪə.ri.əl/", pos: "adjective", gloss: "Delicate and light, as if not of this world." },
    { word: "luminous", ipa: "/ˈluː.mɪ.nəs/", pos: "adjective", gloss: "Giving off or glowing with light." },
    { word: "intricate", ipa: "/ˈɪn.trɪ.kət/", pos: "adjective", gloss: "Very detailed or complicated in structure." },
    { word: "reverie", ipa: "/ˈrev.ər.i/", pos: "noun", gloss: "A pleasant state of being lost in thought." },
    { word: "tranquility", ipa: "/træŋˈkwɪl.ə.ti/", pos: "noun", gloss: "A state of calm quiet and peace." },
    { word: "elixir", ipa: "/ɪˈlɪk.sər/", pos: "noun", gloss: "A magical liquid said to cure all ills." },
    { word: "crystalline", ipa: "/ˈkrɪs.təl.aɪn/", pos: "adjective", gloss: "Made of crystal; clear and sparkling." },
    { word: "euphoria", ipa: "/juːˈfɔː.ri.ə/", pos: "noun", gloss: "A feeling of intense happiness and excitement." },
    { word: "nuance", ipa: "/ˈnjuː.ɑːns/", pos: "noun", gloss: "A subtle difference in meaning or tone." },
    { word: "ponder", ipa: "/ˈpɒn.dər/", pos: "verb", gloss: "To think about something carefully." },
  ];

  /* ---------------------------------------------------------
     Helpers
     --------------------------------------------------------- */

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const HTML_ESCAPES = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
  }

  function readLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function writeLS(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* Storage may be unavailable — the app still works. */
    }
  }

  /* Carry saved words, history and preferences over from the old name. */
  function migrateStorage() {
    try {
      Object.entries(LEGACY_STORAGE).forEach(([key, legacy]) => {
        if (localStorage.getItem(key) !== null) return;
        const value = localStorage.getItem(legacy);
        if (value !== null) localStorage.setItem(key, value);
      });
    } catch {
      /* Storage may be unavailable — the app still works. */
    }
  }

  function normalizeWord(raw) {
    return String(raw ?? "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[’‘`]/g, "'")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
  }

  function uniqueStrings(values) {
    const seen = new Set();
    const out = [];
    for (const value of values || []) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(trimmed);
    }
    return out;
  }

  function shuffle(list) {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function plural(count, singular, pluralForm = `${singular}s`) {
    return count === 1 ? singular : pluralForm;
  }

  function chevronIcon() {
    return '<svg class="icon" aria-hidden="true"><use href="#i-chevron"/></svg>';
  }

  function isSaved(word) {
    return state.saved.includes(word);
  }

  /* ---------------------------------------------------------
     State & DOM
     --------------------------------------------------------- */

  const state = {
    word: "",
    data: null,
    recent: [],
    saved: [],
    theme: "light",
    autoVoice: true,
    speakLang: "en",
    translations: {},
    panel: null,
    searchId: 0,
    dictionaryAbort: null,
    suggestions: [],
    suggestIndex: -1,
    suggestQuery: "",
    suggestTimer: 0,
    suggestRequest: 0,
    toastTimer: 0,
    cacheTimer: 0,
    recognition: null,
    listening: false,
    themeStored: false,
    spellTimer: 0,
    spellRequest: 0,
    spellAbort: null,
    spellWord: "",
    lookupCache: new Map(),
    cameraActive: false,
    cameraStream: null,
    cameraVideo: null,
    cameraBusy: false,
  };

  const els = {
    form: $("#searchForm"),
    input: $("#wordInput"),
    clearBtn: $("#clearBtn"),
    micBtn: $("#micBtn"),
    cameraBtn: $("#cameraBtn"),
    suggestions: $("#suggestions"),
    searchAnchor: $(".search-anchor"),
    spellcheck: $("#spellcheck"),
    autoVoiceBtn: $("#autoVoiceBtn"),
    randomBtn: $("#randomBtn"),
    themeBtn: $("#themeBtn"),
    clearRecent: $("#clearRecent"),
    shuffleDiscover: $("#shuffleDiscover"),
    result: $("#result"),
    resultStatus: $("#resultStatus"),
    discovery: $("#discovery"),
    discoverGrid: $("#discoverGrid"),
    wotdBody: $("#wotdBody"),
    recentCard: $("#recentCard"),
    recentList: $("#recentList"),
    savedCard: $("#savedCard"),
    savedList: $("#savedList"),
    savedCount: $("#savedCount"),
    toast: $("#toast"),
    metaTheme: document.querySelector('meta[name="theme-color"]'),
  };

  /* Translation queue */
  const translationQueue = [];
  let translationActive = 0;

  /* ---------------------------------------------------------
     Theme
     --------------------------------------------------------- */

  function storedTheme() {
    try {
      const raw = localStorage.getItem(STORAGE.theme);
      if (!raw) return null;
      let value = raw;
      try {
        value = JSON.parse(raw);
      } catch {
        /* Older versions stored a bare string. */
      }
      return value === "dark" || value === "light" ? value : null;
    } catch {
      return null;
    }
  }

  function applyTheme(theme, persist = false) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = state.theme;
    if (persist) {
      writeLS(STORAGE.theme, state.theme);
      state.themeStored = true;
    }
    if (els.metaTheme) {
      els.metaTheme.setAttribute("content", state.theme === "dark" ? "#14110c" : "#f4efe5");
    }
    if (els.themeBtn) {
      const next = state.theme === "dark" ? "light" : "dark";
      els.themeBtn.setAttribute("aria-label", `Switch to ${next} theme`);
      els.themeBtn.setAttribute("title", `Switch to ${next} theme`);
    }
  }

  function toggleTheme() {
    applyTheme(state.theme === "dark" ? "light" : "dark", true);
  }

  /* ---------------------------------------------------------
     Voice
     --------------------------------------------------------- */

  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;

  function pickEnglishVoice() {
    if (!synth) return null;
    const voices = synth.getVoices();
    if (!voices.length) return null;
    const preferredNames = /Samantha|Google US English|Google UK English|Microsoft (Aria|Jenny|Guy|Sonia|Libby)|Daniel|Karen|Alex/i;
    return (
      voices.find((voice) => /^en[-_]/i.test(voice.lang) && preferredNames.test(voice.name)) ||
      voices.find((voice) => /^en[-_]US/i.test(voice.lang)) ||
      voices.find((voice) => /^en[-_]GB/i.test(voice.lang)) ||
      voices.find((voice) => /^en/i.test(voice.lang)) ||
      null
    );
  }

  const TTS_LANGUAGE_MAP = {
    gu: "gu-IN",
    hi: "hi-IN",
    bn: "bn-IN",
    pa: "pa-IN",
    ta: "ta-IN",
    te: "te-IN",
    kn: "kn-IN",
    ml: "ml-IN",
    mr: "mr-IN",
    ur: "ur-PK",
    ar: "ar",
    fa: "fa",
    sw: "sw",
    th: "th",
    vi: "vi",
    id: "id",
    ja: "ja-JP",
    zh: "zh-CN",
    ko: "ko",
    ru: "ru",
    el: "el",
    he: "he",
    tr: "tr",
    es: "es-ES",
    fr: "fr-FR",
    de: "de-DE",
    it: "it-IT",
    pt: "pt-PT",
  };

  function scriptLanguageForWord(text) {
    const sample = String(text || "");
    if (/[\u0A80-\u0AFF]/.test(sample) || /[\u0C00-\u0C7F]/.test(sample)) return "gu-IN";
    if (/[\u0900-\u097F]/.test(sample)) return "hi-IN";
    if (/[\u0400-\u04FF]/.test(sample)) return "ru-RU";
    if (/[\u3040-\u30FF]/.test(sample)) return "ja-JP";
    if (/[\u4E00-\u9FFF]/.test(sample)) return "zh-CN";
    return "en-US";
  }

  function speak(text, langCode) {
    if (!text) return;
    if (!synth) {
      toast("This browser can't speak words aloud.");
      return;
    }
    try {
      synth.cancel();
      const requested = String(langCode || "en-US").toLowerCase();
      const language =
        TTS_LANGUAGE_MAP[requested] || (requested.length === 2 ? `${requested}-IN` : requested);
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 0.92;
      utterance.pitch = 1;
      utterance.volume = 1;
      const voices = synth.voices || [];
      const voice = voices.find((candidate) => candidate.lang && candidate.lang.toLowerCase().startsWith(`${language.toLowerCase().slice(0, 2)}-`)) || null;
      if (voice) utterance.voice = voice;
      synth.speak(utterance);
    } catch {
      toast("Pronunciation couldn't start. Try again.");
    }
  }

  function setCameraActive(active) {
    state.cameraActive = active;
    const overlay = document.getElementById("cameraOverlay");
    if (!overlay) return;
    overlay.hidden = !active;
    if (!active) {
      state.cameraStream?.getTracks?.().forEach((track) => track.stop().catch(() => {}));
      state.cameraStream = null;
      state.cameraVideo = null;
    }
  }

  async function startCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast("Camera is not available in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      state.cameraStream = stream;
      if (state.cameraActive === false) {
        // The overlay is not open yet; start it once the stream is ready.
        state.cameraActive = true;
        ensureCameraOverlay();
        state.cameraVideo = overlayVideo();
      }
      const video = state.cameraVideo;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => {});
      }
    } catch {
      state.cameraStream = null;
      toast("Camera permission was denied or no camera is available.");
    }
  }

  function stopCamera() {
    state.cameraStream?.getTracks?.().forEach((track) => track.stop().catch(() => {}));
    state.cameraStream = null;
    const video = state.cameraVideo;
    if (video) video.srcObject = null;
    state.cameraVideo = null;
    setCameraActive(false);
  }

  function ensureCameraOverlay() {
    let overlay = document.getElementById("cameraOverlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "cameraOverlay";
      overlay.hidden = true;
      overlay.className = "camera-overlay";
      overlay.innerHTML = `
        <video class="camera-video" id="cameraVideo" autoplay playsinline muted></video>
        <div class="camera-hint">Point the camera at the text you want to read aloud.</div>
        <button class="camera-close" type="button" id="cameraClose" aria-label="Close camera scan">
          <svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>
        </button>`;
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  function overlayVideo() {
    const overlay = document.getElementById("cameraOverlay");
    if (!overlay) return null;
    return overlay.querySelector("video");
  }

  async function scanPhotoAndSpeak() {
    const video = state.cameraVideo;
    if (!video || !video.videoWidth) {
      toast("Camera is not ready yet.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      toast("This browser can't scan photos right now.");
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    state.cameraBusy = true;
    try {
      const result = await window.Tesseract?.recognize?.(canvas, "eng");
      state.cameraBusy = false;
      const text = String(result?.data?.text || "").trim();
      if (text) {
        speak(text, "en");
        toast("Scanned and read aloud.");
      } else {
        toast("No text was found in that photo.");
      }
    } catch {
      state.cameraBusy = false;
      toast("Photo scan is not available right now.");
    }
  }

  function renderAutoVoice() {
    if (!els.autoVoiceBtn) return;
    els.autoVoiceBtn.setAttribute("aria-pressed", String(state.autoVoice));
    els.autoVoiceBtn.setAttribute("aria-label", `Auto voice, currently ${state.autoVoice ? "on" : "off"}`);
    els.autoVoiceBtn.setAttribute("title", `Auto-pronounce: ${state.autoVoice ? "on" : "off"}`);
  }

  function toggleAutoVoice() {
    state.autoVoice = !state.autoVoice;
    writeLS(STORAGE.autoVoice, state.autoVoice);
    renderAutoVoice();
    toast(state.autoVoice ? "Auto voice on — every word will speak." : "Auto voice off.");
  }

  function setupVoiceSearch() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition || !els.micBtn) return;

    const recognition = new Recognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;
    state.recognition = recognition;

    recognition.addEventListener("start", () => {
      state.listening = true;
      els.micBtn.classList.add("listening");
      els.micBtn.setAttribute("aria-label", "Listening — say a word");
    });

    recognition.addEventListener("result", (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      const word = normalizeWord(transcript.replace(/[.!?]+$/g, ""));
      if (!word) {
        toast("I didn't catch a word. Try again.");
        return;
      }
      els.input.value = word;
      updateClearButton();
      search(word);
    });

    recognition.addEventListener("error", (event) => {
      const error = event.error;
      if (error === "not-allowed" || error === "service-not-allowed") {
        toast("Microphone permission is needed for voice search.");
      } else if (error === "no-speech") {
        toast("I didn't hear anything. Try again.");
      } else if (error === "network") {
        toast("Voice search needs a connection. Try again.");
      } else if (error !== "aborted") {
        toast("Voice search couldn't start. Try again.");
      }
    });

    recognition.addEventListener("end", () => {
      state.listening = false;
      els.micBtn.classList.remove("listening");
      els.micBtn.setAttribute("aria-label", "Search by voice");
    });

    els.micBtn.hidden = false;
    els.micBtn.addEventListener("click", () => {
      if (state.listening) {
        recognition.stop();
        return;
      }
      try {
        recognition.start();
      } catch {
        toast("Voice search is already starting. Try again.");
      }
    });

    if (els.cameraBtn) {
      els.cameraBtn.addEventListener("click", () => {
        if (state.cameraBusy) return;
        if (state.cameraActive) {
          stopCamera();
          return;
        }
        void startCamera();
      });
    }

    const cameraClose = document.getElementById("cameraClose");
    if (cameraClose) {
      cameraClose.addEventListener("click", () => stopCamera());
    }

    const cameraOverlay = document.getElementById("cameraOverlay");
    if (cameraOverlay) {
      cameraOverlay.addEventListener("click", (event) => {
        if (event.target === overlay || event.target.id === "cameraOverlay") stopCamera();
      });
    }
  }

  /* ---------------------------------------------------------
     Toast
     --------------------------------------------------------- */

  function toast(message) {
    if (!els.toast) return;
    clearTimeout(state.toastTimer);
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    state.toastTimer = window.setTimeout(() => {
      els.toast.classList.remove("is-visible");
    }, 2800);
  }

  /* ---------------------------------------------------------
     Recent & saved words
     --------------------------------------------------------- */

  function renderRecent() {
    if (!els.recentCard || !els.recentList) return;
    els.recentCard.hidden = state.recent.length === 0;
    els.recentList.innerHTML = state.recent
      .map(
        (word) =>
          `<button class="history-chip" type="button" data-word="${esc(word)}" title="Look up ${esc(word)}">${esc(word)}</button>`,
      )
      .join("");
  }

  function pushRecent(word) {
    if (!word) return;
    state.recent = [word, ...state.recent.filter((item) => item !== word)].slice(0, 12);
    writeLS(STORAGE.recent, state.recent);
    renderRecent();
  }

  function renderSaved() {
    if (!els.savedCard || !els.savedList) return;
    els.savedCard.hidden = state.saved.length === 0;
    if (els.savedCount) els.savedCount.textContent = String(state.saved.length);
    els.savedList.innerHTML = state.saved
      .map(
        (word) => `
        <li class="saved-item">
          <button class="saved-word" type="button" data-word="${esc(word)}">${esc(word)}</button>
          <button class="saved-remove" type="button" data-remove-saved="${esc(word)}" aria-label="Remove ${esc(word)} from saved words" title="Remove">
            <svg class="icon" aria-hidden="true"><use href="#i-x"/></svg>
          </button>
        </li>`,
      )
      .join("");
  }

  function refreshSaveButtons() {
    const saved = isSaved(state.word);
    $$('.round-btn[data-action="save"]').forEach((button) => {
      button.classList.toggle("is-saved", saved);
      button.setAttribute("aria-pressed", String(saved));
      button.setAttribute("aria-label", saved ? "Remove from saved words" : "Save word");
      button.setAttribute("title", saved ? "Remove from saved words" : "Save word");
    });
  }

  function toggleSaved(word) {
    if (!word) return;
    const saved = isSaved(word);
    state.saved = saved ? state.saved.filter((item) => item !== word) : [word, ...state.saved].slice(0, 60);
    writeLS(STORAGE.saved, state.saved);
    renderSaved();
    refreshSaveButtons();
    toast(saved ? `Removed “${word}” from saved words.` : `Saved “${word}”.`);
  }

  /* ---------------------------------------------------------
     Word of the day & discovery
     --------------------------------------------------------- */

  function wotdEntry() {
    const now = new Date();
    const localMidnight = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const day = Math.floor(localMidnight / 86400000);
    return {
      entry: CURATED[((day % CURATED.length) + CURATED.length) % CURATED.length],
      issue: Math.max(1, Math.floor((localMidnight - Date.UTC(2024, 0, 1)) / 86400000) + 1),
    };
  }

  function renderWotd() {
    if (!els.wotdBody) return;
    const { entry, issue } = wotdEntry();
    els.wotdBody.innerHTML = `
      <p class="wotd-label">${esc(entry.pos)} · No. ${issue}</p>
      <button class="wotd-word" type="button" data-word="${esc(entry.word)}">${esc(entry.word)}</button>
      <p class="wotd-ipa">${esc(entry.ipa)}</p>
      <p class="wotd-gloss">${esc(entry.gloss)}</p>
      <div class="wotd-foot">
        <button class="wotd-link" type="button" data-word="${esc(entry.word)}">Explore the entry →</button>
        <button class="wotd-speak" type="button" data-speak="${esc(entry.word)}" aria-label="Hear ${esc(entry.word)}" title="Hear it">
          <svg class="icon" aria-hidden="true"><use href="#i-speaker"/></svg>
        </button>
      </div>`;
  }

  function renderDiscovery(words) {
    if (!els.discoverGrid) return;
    els.discoverGrid.innerHTML = words
      .map(
        (entry) => `
        <button class="discover-card" type="button" data-word="${esc(entry.word)}">
          <span class="discover-pos">${esc(entry.pos)}</span>
          <svg class="icon discover-arrow" aria-hidden="true"><use href="#i-arrow"/></svg>
          <span class="discover-word">${esc(entry.word)}</span>
          <span class="discover-gloss">${esc(entry.gloss)}</span>
        </button>`,
      )
      .join("");
  }

  function pickDiscovery(count = 6) {
    const { entry } = wotdEntry();
    return shuffle(CURATED.filter((item) => item.word !== entry.word)).slice(0, count);
  }

  function shuffleDiscovery() {
    renderDiscovery(pickDiscovery(6));
  }

  function randomWord() {
    const pool = CURATED.filter((item) => item.word !== state.word);
    const choice = pool[Math.floor(Math.random() * pool.length)];
    if (choice) search(choice.word);
  }

  /* ---------------------------------------------------------
     Search input & suggestions
     --------------------------------------------------------- */

  function updateClearButton() {
    if (!els.clearBtn) return;
    els.clearBtn.hidden = els.input.value.trim().length === 0;
  }

  function closeSuggestions() {
    if (!els.suggestions) return;
    state.suggestRequest += 1;
    els.suggestions.hidden = true;
    els.searchAnchor?.classList.remove("has-suggestions");
    els.input.setAttribute("aria-expanded", "false");
    els.input.removeAttribute("aria-activedescendant");
    state.suggestIndex = -1;
  }

  function setActiveSuggestion(index) {
    const buttons = $$(".suggestion", els.suggestions);
    if (!buttons.length) return;
    const clamped = Math.max(0, Math.min(index, buttons.length - 1));
    state.suggestIndex = clamped;
    buttons.forEach((button, i) => {
      const active = i === clamped;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      if (active) {
        els.input.setAttribute("aria-activedescendant", button.id);
        button.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function renderSuggestions(words) {
    if (!els.suggestions) return;
    state.suggestions = words;
    state.suggestIndex = -1;
    if (!words.length) {
      closeSuggestions();
      return;
    }
    els.suggestions.innerHTML =
      '<div class="suggestions-head">Did you mean</div>' +
      words
        .map(
          (word, index) => `
          <button class="suggestion" type="button" role="option" id="suggestion-${index}" data-suggest-index="${index}" aria-selected="false">
            <span class="suggestion-word">${esc(word)}</span>
            <span class="suggestion-meta" aria-hidden="true"><svg class="icon"><use href="#i-arrow"/></svg></span>
          </button>`,
        )
        .join("");
    els.suggestions.hidden = false;
    els.searchAnchor?.classList.add("has-suggestions");
    els.input.setAttribute("aria-expanded", "true");
  }

  async function fetchSpellingSuggestions(query) {
    const url = `${SUG_API}?s=${encodeURIComponent(query)}&max=8`;
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Suggestions unavailable (${response.status})`);
    const data = await response.json();
    if (!Array.isArray(data)) return [];
    return uniqueStrings(data.map((item) => item && item.word)).slice(0, 8);
  }

  function scheduleSuggestions() {
    const query = els.input.value.trim();
    state.suggestQuery = query;
    updateClearButton();
    clearTimeout(state.suggestTimer);
    if (query.length < 2) {
      closeSuggestions();
      return;
    }
    state.suggestTimer = window.setTimeout(async () => {
      const request = ++state.suggestRequest;
      try {
        const words = await fetchSpellingSuggestions(query);
        if (request !== state.suggestRequest) return;
        if (els.input.value.trim() !== query) return;
        renderSuggestions(words.filter((word) => word.toLowerCase() !== query.toLowerCase()).slice(0, 7));
      } catch {
        if (request === state.suggestRequest) closeSuggestions();
      }
    }, 260);
  }

  function chooseSuggestion(index) {
    const word = state.suggestions[index];
    if (!word) return;
    els.input.value = word;
    updateClearButton();
    closeSuggestions();
    search(word);
  }

  /* ---------------------------------------------------------
     Live spelling check
     --------------------------------------------------------- */

  function hideSpellcheck() {
    if (!els.spellcheck) return;
    els.spellcheck.className = "spellcheck is-empty";
    els.spellcheck.replaceChildren();
    state.spellWord = "";
  }

  function renderSpellcheck(kind, word, suggestions = []) {
    if (!els.spellcheck) return;
    els.spellcheck.className = `spellcheck is-${kind}`;
    els.spellcheck.title =
      kind === "correct"
        ? "This word has a dictionary entry."
        : "No dictionary entry matched this spelling.";

    if (kind === "correct") {
      els.spellcheck.innerHTML = `
        <svg class="icon spellcheck-icon" aria-hidden="true"><use href="#i-check"/></svg>
        <span class="spellcheck-label">Correct spelling</span>`;
      return;
    }

    const chips = Array.isArray(suggestions)
      ? uniqueStrings(suggestions)
          .filter((item) => item.toLowerCase() !== word.toLowerCase())
          .slice(0, 4)
      : [];

    let more = "";
    if (suggestions !== null) {
      more = chips.length
        ? `<span class="spellcheck-hint">— did you mean</span> ${chips
            .map(
              (item) =>
                `<button class="spellcheck-suggestion" type="button" data-word="${esc(item)}">${esc(item)}</button>`,
            )
            .join(" ")}`
        : '<span class="spellcheck-hint">— check the letters, or try a simpler form.</span>';
    }

    els.spellcheck.innerHTML = `
      <svg class="icon spellcheck-icon" aria-hidden="true"><use href="#i-alert"/></svg>
      <span class="spellcheck-label">Incorrect spelling</span>
      ${more ? `<span class="spellcheck-more">${more}</span>` : ""}`;
  }

  function getLookupCache(word) {
    const hit = state.lookupCache.get(word);
    if (!hit) return null;
    if (Date.now() - hit.at > LOOKUP_CACHE_TTL) {
      state.lookupCache.delete(word);
      return null;
    }
    return hit;
  }

  function setLookupCache(word, entry) {
    if (!word) return;
    state.lookupCache.delete(word);
    state.lookupCache.set(word, { ...entry, at: Date.now() });
    while (state.lookupCache.size > MAX_LOOKUP_CACHE) {
      const oldest = state.lookupCache.keys().next().value;
      state.lookupCache.delete(oldest);
    }
  }

  /* ---------------------------------------------------------
     Dictionary lookup — primary API, then Wiktionary
     --------------------------------------------------------- */

  function isUsablePrimary(data) {
    return Array.isArray(data) && data.length > 0 && collectMeanings(data).length > 0;
  }

  function entryIsMisspelling(entries) {
    return (
      Array.isArray(entries) &&
      entries.length > 0 &&
      entries.every((entry) => entry && entry.misspelling === true)
    );
  }

  /* The APIs are case-sensitive in different ways. Try the typed form,
     then a title-cased form, so names such as "London" still resolve. */
  function candidateForms(term) {
    const base = String(term || "").trim();
    if (!base) return [];
    const forms = [base];
    const title = base.replace(/(^|\s)(\p{L})/gu, (match, sep, letter) => sep + letter.toUpperCase());
    if (title !== base) forms.push(title);
    const first = base.charAt(0).toUpperCase() + base.slice(1);
    if (first !== base && !forms.includes(first)) forms.push(first);
    return forms;
  }

  async function fetchPrimary(term, signal) {
    for (const candidate of candidateForms(term)) {
      const response = await fetch(`${DICT_API}${encodeURIComponent(candidate)}`, {
        signal,
        headers: { Accept: "application/json" },
      });
      if (response.status === 404) continue;
      if (!response.ok) throw new Error(`Dictionary responded with ${response.status}`);
      const data = await response.json();
      if (isUsablePrimary(data)) return data;
    }
    return null;
  }

  function wiktionaryText(html) {
    const raw = String(html || "")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ");
    if (!raw.trim()) return "";
    const doc = new DOMParser().parseFromString(raw, "text/html");
    return (doc.body.textContent || "")
      .replace(/\s+/g, " ")
      .replace(/\s+([,.;:!?)\]])/g, "$1")
      .replace(/([(\[])\s+/g, "$1")
      .trim();
  }

  /* Wiktionary answers can come back keyed by several languages at once
     (en, fr, ha, ...) with each block naming its own language. Collect every
     block instead of only the English bucket so real foreign words — Spanish,
     Hindi, Gujarati, ... — still resolve instead of falling through to "No
     entry". */
  function collectWiktionaryBlocks(payload) {
    const blocks = [];
    const visit = (value) => {
      if (!value) return;
      if (Array.isArray(value)) {
        for (const block of value) {
          if (block && typeof block === "object") blocks.push(block);
        }
        return;
      }
      if (typeof value === "object") {
        for (const child of Object.values(value)) visit(child);
      }
    };
    visit(payload);
    return blocks;
  }

  function langCodeForLanguage(name) {
    const key = String(name || "").trim().toLowerCase();
    const map = {
      english: "en",
      spanish: "es",
      french: "fr",
      german: "de",
      italian: "it",
      portuguese: "pt",
      hindi: "hi",
      gujarati: "gu",
      bengali: "bn",
      punjabi: "pa",
      tamil: "ta",
      telugu: "te",
      kannada: "kn",
      malayalam: "ml",
      marathi: "mr",
      urdu: "ur",
      arabic: "ar",
      persian: "fa",
      farsi: "fa",
      swahili: "sw",
      thai: "th",
      vietnamese: "vi",
      indonesian: "id",
      japanese: "ja",
      chinese: "zh",
      mandarin: "zh",
      korean: "ko",
      russian: "ru",
      greek: "el",
      turkish: "tr",
      hebrew: "he",
      chavacano: "es",
      ladino: "es",
    };
    return map[key] || "";
  }

  function languageCodeOf(entries) {
    const entry = Array.isArray(entries) ? entries[0] : null;
    const name = String((entry && entry.language) || "English");
    const direct = String((entry && entry.langCode) || "").trim().toLowerCase();
    const code = String(direct || langCodeForLanguage(name) || name || "en").toLowerCase();
    if (!code || code === "tl" || code === "translingual") return "en";
    return code;
  }

  function convertWiktionary(term, payload) {
    const blocks = collectWiktionaryBlocks(payload);

    const build = (sourceBlocks) => {
      const groups = new Map();
      let total = 0;
      let misspellings = 0;
      let correction = "";

      for (const block of sourceBlocks) {
        if (!block) continue;
        const pos = String(block.partOfSpeech || "unknown").toLowerCase() || "unknown";
        if (!groups.has(pos)) groups.set(pos, { partOfSpeech: pos, definitions: [] });
        const group = groups.get(pos);

        for (const item of block.definitions || []) {
          const definition = wiktionaryText(item && item.definition);
          if (!definition) continue;

          const exampleBlock = (item.parsedExamples || [])[0];
          const example =
            wiktionaryText(exampleBlock && typeof exampleBlock === "object" ? exampleBlock.example : exampleBlock) ||
            wiktionaryText((item.examples || [])[0]);

          group.definitions.push({ definition, example });
          total += 1;

          const misspelling = definition.match(/^(?:common )?misspelling of (.+?)\.?$/i);
          if (misspelling) {
            misspellings += 1;
            if (!correction) correction = misspelling[1].trim();
          }
        }
      }

      return {
        meanings: Array.from(groups.values()).filter((group) => group.definitions.length),
        total,
        misspellings,
        correction,
      };
    };

    const english = blocks.filter((block) => block && block.language === "English");
    let language = "English";
    let result = build(english);

    if (!result.meanings.length) {
      language = "Translingual";
      result = build(blocks.filter((block) => block && block.language === "Translingual"));
    }

    if (!result.meanings.length) {
      /* Real words in other languages — Spanish, Hindi, Gujarati, ... — live in
         the same Wiktionary. Keep them instead of falling through to "No
         entry" when English has nothing. */
      for (const block of blocks) {
        if (!block || !block.language) continue;
        if (block.language === "English" || block.language === "Translingual") continue;
        const candidate = build([block]);
        if (candidate.meanings.length) {
          language = block.language;
          result = candidate;
          break;
        }
      }
    }

    if (!result.meanings.length) return [];

    return [
      {
        word: term,
        source: "Wiktionary",
        language,
        langCode: langCodeForLanguage(language),
        misspelling: result.misspellings > 0 && result.misspellings * 2 >= result.total,
        correction: result.correction,
        meanings: result.meanings,
      },
    ];
  }

  async function fetchWiktionary(term, signal) {
    for (const candidate of candidateForms(term)) {
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const response = await fetch(`${WIKT_API}${encodeURIComponent(candidate)}`, {
          signal,
          headers: { Accept: "application/json" },
        });

        if (response.status === 429 && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 700));
          continue;
        }
        if (response.status === 404) break;
        if (!response.ok) throw new Error(`Wiktionary responded with ${response.status}`);

        const payload = await response.json();
        const data = convertWiktionary(candidate, payload);
        return data.length ? data : null;
      }
    }
    return null;
  }

  /* One shared lookup path for the search page and the live spell check.
     A primary hit wins; otherwise Wiktionary fills the gap. */
  async function lookupWord(term, signal) {
    const word = normalizeWord(term);
    if (!word) return { status: "missing" };

    const cached = getLookupCache(word);
    if (cached) return cached;

    let networkError = null;

    try {
      const data = await fetchPrimary(word, signal);
      if (data) {
        const record = { status: "ok", data, misspelling: false };
        setLookupCache(word, record);
        return record;
      }
    } catch (error) {
      if (error && error.name === "AbortError") throw error;
      networkError = error;
    }

    try {
      const data = await fetchWiktionary(word, signal);
      if (data) {
        const record = { status: "ok", data, misspelling: entryIsMisspelling(data), language: data[0]?.language, langCode: data[0]?.langCode };
        setLookupCache(word, record);
        return record;
      }
    } catch (error) {
      if (error && error.name === "AbortError") throw error;
      if (!networkError) networkError = error;
    }

    if (networkError) throw networkError;
    return { status: "missing" };
  }

  function splitPhrase(word) {
    return uniqueStrings(
      String(word || "")
        .split(/\s+/)
        .filter(Boolean),
    );
  }

  /* Look up every word of a phrase with a small concurrency limit, so a
     four-word search does not fire a burst at the APIs. */
  async function lookupTokens(tokens, signal, onResult) {
    const results = new Array(tokens.length);
    let cursor = 0;

    const workers = Array.from({ length: Math.min(4, tokens.length) }, async () => {
      while (cursor < tokens.length) {
        const index = cursor;
        cursor += 1;
        const token = tokens[index];

        let result;
        try {
          const record = await lookupWord(token, signal);
          if (record.status === "ok") {
            let suggestions = Array.isArray(record.suggestions) ? record.suggestions : null;
            if (record.misspelling) {
              if (!suggestions) suggestions = await fetchSpellingSuggestions(token).catch(() => []);
              suggestions = uniqueStrings([...correctionSuggestions(record), ...suggestions]).slice(0, 8);
              setLookupCache(normalizeWord(token), { ...record, suggestions });
            }
            result = { token, record, suggestions: suggestions || [] };
          } else {
            let suggestions = Array.isArray(record.suggestions) ? record.suggestions : null;
            if (!suggestions) {
              suggestions = await fetchSpellingSuggestions(token).catch(() => []);
              setLookupCache(normalizeWord(token), { status: "missing", suggestions });
            }
            result = { token, record, suggestions };
          }
        } catch (error) {
          if (error && error.name === "AbortError") throw error;
          result = { token, error };
        }

        results[index] = result;
        if (onResult) onResult(result, index);
      }
    });

    await Promise.all(workers);
    return results;
  }

  function firstInvalidToken(results) {
    return results.find(
      (result) =>
        !(result && result.record && result.record.status === "ok" && !result.record.misspelling),
    );
  }

  function correctionSuggestions(record) {
    const corrections = [];
    if (record && Array.isArray(record.data)) {
      for (const entry of record.data) {
        if (entry && typeof entry.correction === "string" && entry.correction.trim()) {
          corrections.push(entry.correction.trim());
        }
      }
    }
    return uniqueStrings(corrections);
  }

  function scheduleSpellcheck() {
    if (!els.spellcheck) return;
    const word = normalizeWord(els.input.value);

    clearTimeout(state.spellTimer);
    state.spellRequest += 1;
    const request = state.spellRequest;
    if (state.spellAbort) {
      state.spellAbort.abort();
      state.spellAbort = null;
    }

    if (!word || word.length > 64 || /\d/.test(word) || !/\p{L}/u.test(word)) {
      hideSpellcheck();
      return;
    }

    if (word === state.spellWord && !els.spellcheck.classList.contains("is-empty")) {
      return;
    }

    hideSpellcheck();
    state.spellWord = word;
    state.spellTimer = window.setTimeout(() => runSpellcheck(word, request), SPELLCHECK_DELAY);
  }

  async function runSpellcheck(word, request) {
    if (request !== state.spellRequest) return;
    if (normalizeWord(els.input.value) !== word) return;

    const tokens = splitPhrase(word);
    if (!tokens.length) return;

    const controller = new AbortController();
    state.spellAbort = controller;

    try {
      const results = await lookupTokens(tokens, controller.signal);

      if (request !== state.spellRequest || normalizeWord(els.input.value) !== word) return;
      if (results.some((result) => !result || result.error)) {
        hideSpellcheck();
        return;
      }

      const bad = firstInvalidToken(results);
      if (!bad) {
        renderSpellcheck("correct", word);
        if (state.suggestIndex < 0) closeSuggestions();
        return;
      }

      renderSpellcheck("incorrect", bad.token, Array.isArray(bad.suggestions) ? bad.suggestions : []);
    } catch (error) {
      if (error && error.name === "AbortError") return;
      if (request === state.spellRequest && normalizeWord(els.input.value) === word) {
        hideSpellcheck();
      }
    } finally {
      if (state.spellAbort === controller) state.spellAbort = null;
    }
  }

  /* ---------------------------------------------------------
     Search
     --------------------------------------------------------- */

  function updateDocumentTitle(word) {
    document.title = word ? `${word} — Hari Dictionary` : DEFAULT_TITLE;
  }

  function updateUrl(word, push) {
    try {
      const url = new URL(window.location.href);
      if (word) url.searchParams.set("w", word);
      else url.searchParams.delete("w");
      if (push) {
        const current = new URL(window.location.href);
        if (current.search !== url.search) {
          window.history.pushState({ word }, "", url);
        }
      }
    } catch {
      /* file:// or unusual environments — search still works. */
    }
  }

  function cancelTranslations() {
    if (state.panel) {
      state.panel.cancelled = true;
      state.panel.aborters.forEach((controller) => controller.abort());
      state.panel.aborters.clear();
    }
    state.panel = null;
    translationQueue.length = 0;
  }

  function maybeScrollToResult() {
    if (window.matchMedia("(max-width: 900px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      els.result.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    }
  }

  /* Keep the verdict line honest for entries that are themselves
     misspellings (Wiktionary records those, e.g. "dont"). */
  function revealSpellVerdict(word, record, requestId) {
    if (!els.spellcheck) return;
    state.spellWord = word;

    if (record.status !== "ok") {
      renderSpellcheck("incorrect", word, record.suggestions || null);
      return;
    }

    if (!record.misspelling) {
      renderSpellcheck("correct", word);
      if (state.suggestIndex < 0) closeSuggestions();
      return;
    }

    if (Array.isArray(record.suggestions)) {
      renderSpellcheck(
        "incorrect",
        word,
        uniqueStrings([...correctionSuggestions(record), ...record.suggestions]).slice(0, 8),
      );
      return;
    }

    renderSpellcheck("incorrect", word, null);
    fetchSpellingSuggestions(word)
      .then((suggestions) => {
        if (requestId !== state.searchId) return;
        if (normalizeWord(els.input.value) !== word) return;
        const merged = uniqueStrings([...correctionSuggestions(record), ...suggestions]).slice(0, 8);
        const hit = getLookupCache(word);
        if (hit && hit.status === "ok") setLookupCache(word, { ...hit, suggestions: merged });
        renderSpellcheck("incorrect", word, merged);
      })
      .catch(() => {});
  }

  async function search(raw, options = {}) {
    const { push = true, autoSpeak = true, scroll = true } = options;
    const word = normalizeWord(raw);

    if (!word) {
      els.form.classList.remove("shake");
      void els.form.offsetWidth;
      els.form.classList.add("shake");
      toast("Type a word to look up.");
      els.input.focus();
      return;
    }

    if (word.length > 64) {
      toast("That word is a little too long for the dictionary.");
      return;
    }

    state.searchId += 1;
    const requestId = state.searchId;
    state.word = word;
    state.data = null;

    if (state.dictionaryAbort) state.dictionaryAbort.abort();
    const controller = new AbortController();
    state.dictionaryAbort = controller;

    cancelTranslations();
    closeSuggestions();
    clearTimeout(state.suggestTimer);
    clearTimeout(state.spellTimer);
    state.spellRequest += 1;
    if (state.spellAbort) {
      state.spellAbort.abort();
      state.spellAbort = null;
    }

    els.input.value = word;
    updateClearButton();
    document.body.classList.add("has-result");
    updateDocumentTitle(word);
    if (push) updateUrl(word, true);
    if (state.spellWord !== word) hideSpellcheck();

    const tokens = splitPhrase(word);

    const hasNonLatin = /[^\x00-\x7F]/.test(word);
    if (hasNonLatin) {
      state.data = null;
      cancelTranslations();
      closeSuggestions();
      clearTimeout(state.suggestTimer);
      clearTimeout(state.spellTimer);
      if (state.spellAbort) {
        state.spellAbort.abort();
        state.spellAbort = null;
      }
      state.spellRequest += 1;
      hideSpellcheck();
      speak(word, scriptLanguageForWord(word));
      renderReadAloudResult(word);
      els.result.setAttribute("aria-busy", "false");
      pushRecent(word);
      announce(`Reading ${word} aloud in ${scriptLanguageForWord(word)}.`);
      if (scroll) maybeScrollToResult();
      return;
    }

    const cached = getLookupCache(word);
    if (cached) {
      if (cached.status === "missing") {
        state.spellWord = word;
        renderSpellcheck("incorrect", word, cached.suggestions || null);
        await renderNotFound(word, requestId, cached.suggestions || null);
      } else if (Array.isArray(cached.data) && cached.data.length) {
        if (requestId !== state.searchId) return;
        state.data = cached.data;
        state.speakLang = languageCodeOf(cached.data);
        const rendered = renderEntry(word, cached.data);
        if (!rendered) return;
        revealSpellVerdict(word, cached, requestId);
        pushRecent(word);
        els.result.setAttribute("aria-busy", "false");
        announce(`Showing the dictionary entry for ${word}.`);
        if (autoSpeak && state.autoVoice) speak(word, state.speakLang);
      }
      if (scroll) maybeScrollToResult();
      return;
    }

    renderLoading(word);
    if (scroll) maybeScrollToResult();

    try {
      const record = await lookupWord(word, controller.signal);
      if (requestId !== state.searchId) return;

      if (record.status === "ok") {
        state.data = record.data;
        state.speakLang = languageCodeOf(record.data);
        const rendered = renderEntry(word, record.data);
        if (!rendered) return;

        revealSpellVerdict(word, record, requestId);
        pushRecent(word);
        els.result.setAttribute("aria-busy", "false");
        announce(`Showing the dictionary entry for ${word}.`);
        if (autoSpeak && state.autoVoice) speak(word, state.speakLang);
        return;
      }

      /* A phrase such as "hi hello" rarely has its own entry. Rather than
         showing an error, show every word in the phrase separately. */
      if (tokens.length > 1) {
        await renderPhraseResult(word, requestId, tokens, controller.signal);
        if (requestId !== state.searchId) return;
        pushRecent(word);
        return;
      }

      let suggestions = null;
      const hit = getLookupCache(word);
      if (hit && hit.status === "missing" && Array.isArray(hit.suggestions)) {
        suggestions = hit.suggestions;
      } else {
        suggestions = await fetchSpellingSuggestions(word).catch(() => []);
        if (requestId !== state.searchId) return;
        setLookupCache(word, { status: "missing", suggestions });
      }

      state.spellWord = word;
      renderSpellcheck("incorrect", word, suggestions);
      await renderNotFound(word, requestId, suggestions);
    } catch (error) {
      if (error && error.name === "AbortError") return;
      if (requestId !== state.searchId) return;
      hideSpellcheck();
      renderError(word, error);
    }
  }

  function announce(message) {
    if (!els.resultStatus) return;
    els.resultStatus.textContent = "";
    els.resultStatus.textContent = message;
  }

  function renderLoading(word) {
    els.result.setAttribute("aria-busy", "true");
    announce(`Looking up ${word}.`);
    els.result.innerHTML = `
      <div class="entry-loading">
        <div class="sk sk-kicker"></div>
        <div class="sk sk-title"></div>
        <div class="sk sk-meta"></div>
        <div class="sk sk-line"></div>
        <div class="sk sk-line w-90"></div>
        <div class="sk sk-line w-70"></div>
        <p class="loading-label">Turning the pages for “${esc(word)}”…</p>
      </div>`;
  }

  async function renderNotFound(word, requestId, suggestions = null) {
    els.result.innerHTML = `
      <div class="notice">
        <span class="notice-icon" aria-hidden="true">
          <svg class="icon"><use href="#i-alert"/></svg>
        </span>
        <h2>No entry for “${esc(word)}”</h2>
        <p>It may be a proper noun, a very new word, or a small spelling slip. Try a different spelling — or wander to one of these instead.</p>
        <div class="notice-suggestions" id="notFoundSuggestions">
          <span class="label">Try</span>
          <span class="side-empty">Looking for close matches…</span>
        </div>
        <div class="notice-actions">
          <button class="solid-btn" type="button" data-action="retry-search">
            <svg class="icon" aria-hidden="true"><use href="#i-refresh"/></svg>
            Try again
          </button>
          <button class="outline-btn" type="button" data-action="random-word">Surprise me</button>
        </div>
      </div>`;
    els.result.setAttribute("aria-busy", "false");
    announce(`No dictionary entry was found for ${word}.`);

    let words;
    if (Array.isArray(suggestions)) {
      words = suggestions;
    } else {
      try {
        words = await fetchSpellingSuggestions(word);
      } catch {
        words = [];
      }
      if (requestId !== state.searchId) return;
      if (Array.isArray(words)) setLookupCache(word, { status: "missing", suggestions: words });
    }
    if (requestId !== state.searchId) return;

    const box = $("#notFoundSuggestions");
    if (!box) return;

    const usable = words.filter((item) => item.toLowerCase() !== word.toLowerCase()).slice(0, 6);
    const fallback = shuffle(CURATED.map((item) => item.word)).filter((item) => item !== word).slice(0, 4);
    const chips = usable.length ? usable : fallback;

    if (!chips.length) {
      box.innerHTML = '<span class="label">Tip</span><span class="side-empty">Check the spelling, or try a simpler form of the word.</span>';
      return;
    }

    box.innerHTML =
      '<span class="label">Try</span>' +
      chips
        .map(
          (item) =>
            `<button class="suggestion-chip" type="button" data-word="${esc(item)}">${esc(item)}</button>`,
        )
        .join("");
  }

  function renderError(word, error) {
    els.result.innerHTML = `
      <div class="notice">
        <span class="notice-icon" aria-hidden="true">
          <svg class="icon"><use href="#i-alert"/></svg>
        </span>
        <h2>The dictionary is out of reach.</h2>
        <p>We couldn't load “${esc(word)}” just now. Check your connection and give it another try${error && error.message ? ` — <span class="sr-only">${esc(error.message)}</span>` : ""}.</p>
        <div class="notice-actions">
          <button class="solid-btn" type="button" data-action="retry-search">
            <svg class="icon" aria-hidden="true"><use href="#i-refresh"/></svg>
            Try again
          </button>
          <button class="outline-btn" type="button" data-action="random-word">Surprise me</button>
        </div>
      </div>`;
    els.result.setAttribute("aria-busy", "false");
    announce(`The dictionary entry for ${word} could not be loaded.`);
  }

  /* ---------------------------------------------------------
     Phrase results (for multi-word searches)
     --------------------------------------------------------- */

  function phrasePlaceholder(token, index) {
    return `
      <article class="phrase-card is-loading" id="phrase-part-${index}">
        <div class="phrase-card-head">
          <span class="phrase-word">${esc(token)}</span>
          <span class="phrase-pos">looking up…</span>
        </div>
        <div class="sk sk-line w-90"></div>
        <div class="sk sk-line w-70"></div>
      </article>`;
  }

  function phraseCardMarkup(result, index) {
    const token = result.token;
    const id = `phrase-part-${index}`;

    if (result.record && result.record.status === "ok") {
      const meanings = collectMeanings(result.record.data);
      const first = meanings[0];
      const posList = meanings
        .slice(0, 3)
        .map((meaning) => meaning.partOfSpeech)
        .join(" · ");
      const definition = first && first.definitions[0] ? first.definitions[0].definition : "";
      const example = first && first.definitions[0] ? first.definitions[0].example : "";
      const flag = result.record.misspelling ? '<span class="phrase-flag">misspelling</span>' : "";

      return `
        <article class="phrase-card" id="${id}">
          <div class="phrase-card-head">
            <button class="phrase-word" type="button" data-word="${esc(token)}" title="Open the full entry for ${esc(token)}">${esc(token)}</button>
            <span class="phrase-pos">${esc(posList || "entry")}${flag}</span>
          </div>
          <p class="phrase-def">${esc(definition)}</p>
          ${example ? `<p class="phrase-example">“${esc(example)}”</p>` : ""}
          <button class="phrase-open" type="button" data-word="${esc(token)}">
            Open full entry
            <svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg>
          </button>
        </article>`;
    }

    if (result.error) {
      return `
        <article class="phrase-card is-missing" id="${id}">
          <div class="phrase-card-head">
            <span class="phrase-word">${esc(token)}</span>
            <span class="phrase-pos">unavailable</span>
          </div>
          <p class="phrase-def">This word could not be checked just now.</p>
          <button class="phrase-open" type="button" data-action="retry-search">
            Try again
            <svg class="icon" aria-hidden="true"><use href="#i-refresh"/></svg>
          </button>
        </article>`;
    }

    const chips = (Array.isArray(result.suggestions) ? result.suggestions : [])
      .filter((item) => item.toLowerCase() !== token.toLowerCase())
      .slice(0, 3);

    return `
      <article class="phrase-card is-missing" id="${id}">
        <div class="phrase-card-head">
          <span class="phrase-word">${esc(token)}</span>
          <span class="phrase-pos">no entry</span>
        </div>
        <p class="phrase-def">No dictionary entry for this word on its own.</p>
        ${
          chips.length
            ? `<div class="phrase-suggestions">
                 <span class="phrase-suggestions-label">Try</span>
                 ${chips
                   .map(
                     (item) =>
                       `<button class="suggestion-chip" type="button" data-word="${esc(item)}">${esc(item)}</button>`,
                   )
                   .join("")}
               </div>`
            : ""
        }
      </article>`;
  }

  function applyPhraseVerdict(word, results) {
    state.spellWord = word;
    const bad = firstInvalidToken(results);

    if (!bad) {
      renderSpellcheck("correct", word);
      return;
    }
    if (bad.error && !Array.isArray(bad.suggestions)) {
      hideSpellcheck();
      return;
    }

    renderSpellcheck("incorrect", bad.token, Array.isArray(bad.suggestions) ? bad.suggestions : []);
  }

  async function renderPhraseResult(word, requestId, tokens, signal) {
    els.result.setAttribute("aria-busy", "true");
    announce(`No single entry was found for ${word}. Looking up each word.`);

    els.result.innerHTML = `
      <div class="phrase">
        <header class="entry-head phrase-head">
          <div class="entry-title">
            <p class="entry-kicker">Phrase <span>·</span> ${tokens.length} ${plural(tokens.length, "word")}</p>
            <h2 class="headword">${esc(word)}</h2>
            <p class="phrase-sub">No single dictionary entry covers this phrase, so here is each word on its own.</p>
          </div>
          <div class="entry-actions">
            <button class="listen-pill" type="button" data-action="speak" title="Hear this phrase">
              <svg class="icon" aria-hidden="true"><use href="#i-speaker"/></svg>
              Listen
            </button>
          </div>
        </header>
        <div class="phrase-list">
          ${tokens.map((token, index) => phrasePlaceholder(token, index)).join("")}
        </div>
        <p class="phrase-note">Open any word for its full entry, pronunciation and translations in 30 languages.</p>
      </div>`;

    const results = await lookupTokens(tokens, signal, (result, index) => {
      if (requestId !== state.searchId) return;
      const slot = document.getElementById(`phrase-part-${index}`);
      if (slot) slot.outerHTML = phraseCardMarkup(result, index);
    });

    if (requestId !== state.searchId) return;

    applyPhraseVerdict(word, results);
    els.result.setAttribute("aria-busy", "false");
    announce(`Showing separate entries for the words in ${word}.`);
  }

  /* ---------------------------------------------------------
     Dictionary entry rendering
     --------------------------------------------------------- */

  function pickPhonetic(entries) {
    for (const entry of entries) {
      if (typeof entry.phonetic === "string" && entry.phonetic.trim()) {
        return entry.phonetic.trim();
      }
      for (const phonetic of entry.phonetics || []) {
        if (typeof phonetic.text === "string" && phonetic.text.trim()) {
          return phonetic.text.trim();
        }
      }
    }
    return "";
  }

  function formatIpa(text) {
    const value = String(text || "").trim();
    if (!value) return "";
    if (value.startsWith("/") || value.startsWith("[")) return value;
    return `/${value}/`;
  }

  function collectMeanings(entries) {
    const groups = new Map();

    for (const entry of entries) {
      for (const meaning of entry.meanings || []) {
        const pos = String(meaning.partOfSpeech || "unknown").toLowerCase();
        if (!groups.has(pos)) {
          groups.set(pos, {
            partOfSpeech: pos,
            definitions: [],
            keys: new Set(),
            synonyms: [],
            antonyms: [],
          });
        }
        const group = groups.get(pos);

        for (const definition of meaning.definitions || []) {
          const text = String(definition.definition || "").trim();
          if (!text) continue;
          const key = text.toLowerCase();
          if (group.keys.has(key)) continue;
          group.keys.add(key);
          group.definitions.push({
            definition: text,
            example: String(definition.example || "").trim(),
          });
          group.synonyms.push(...(definition.synonyms || []));
          group.antonyms.push(...(definition.antonyms || []));
        }

        group.synonyms.push(...(meaning.synonyms || []));
        group.antonyms.push(...(meaning.antonyms || []));
      }
    }

    return Array.from(groups.values()).map((group) => ({
      ...group,
      synonyms: uniqueStrings(group.synonyms).slice(0, 12),
      antonyms: uniqueStrings(group.antonyms).slice(0, 8),
    }));
  }

  function chipsMarkup(words) {
    return words
      .map(
        (word) =>
          `<button class="chip" type="button" data-word="${esc(word)}">${esc(word)}</button>`,
      )
      .join("");
  }

  function renderDefinitions(group) {
    const visible = group.definitions.slice(0, 5);
    const extra = group.definitions.slice(5);
    const total = group.definitions.length;

    const items = [...visible, ...extra];
    const html = items
      .map((definition, index) => {
        const isExtra = index >= 5;
        return `
          <li class="def-item" ${isExtra ? "data-extra-def hidden" : ""}>
            <span class="def-num">${index + 1}</span>
            <div class="def-body">
              <p class="def-text">${esc(definition.definition)}</p>
              ${definition.example ? `<p class="example">“${esc(definition.example)}”</p>` : ""}
            </div>
          </li>`;
      })
      .join("");

    const more =
      extra.length > 0
        ? `<button class="more-defs" type="button" data-more-defs data-more-count="${extra.length}" aria-expanded="false">
             Show ${extra.length} more ${plural(extra.length, "definition")} ${chevronIcon()}
           </button>`
        : "";

    return `<ol class="def-list">${html}</ol>${more}`;
  }

  function renderMeaning(group) {
    const tagRows = [];
    if (group.synonyms.length) {
      tagRows.push(`
        <div class="tag-row">
          <span class="tag-row-label">Synonyms</span>
          ${chipsMarkup(group.synonyms)}
        </div>`);
    }
    if (group.antonyms.length) {
      tagRows.push(`
        <div class="tag-row">
          <span class="tag-row-label">Antonyms</span>
          ${chipsMarkup(group.antonyms)}
        </div>`);
    }

    return `
      <section class="pos-block">
        <h3 class="pos-title">
          <span class="pos-name">${esc(group.partOfSpeech)}</span>
          <span class="pos-count">${group.definitions.length} ${plural(group.definitions.length, "sense")}</span>
        </h3>
        ${renderDefinitions(group)}
        ${tagRows.join("")}
      </section>`;
  }

  function renderOrigin(entries) {
    const origin = entries.map((entry) => entry.origin).find((value) => typeof value === "string" && value.trim());
    if (!origin) return "";
    return `
      <aside class="origin">
        <span class="origin-label">Origin</span>
        <p>${esc(origin.trim())}</p>
      </aside>`;
  }

  function renderReadAloudResult(word) {
    els.result.innerHTML = `
      <article class="entry" data-entry-word="${esc(word)}">
        <header class="entry-head">
          <div class="entry-title">
            <p class="entry-kicker">Non-Latin script</p>
            <h2 class="headword">${esc(word)}</h2>
            <p class="phrase-sub">This word is written in an Indian script — we are reading it aloud instead.</p>
          </div>
          <div class="entry-actions">
            <button class="round-btn" type="button" data-action="speak" aria-label="Hear this word">
              <svg class="icon" aria-hidden="true"><use href="#i-speaker"/></svg>
            </button>
          </div>
        </header>
        <div class="meanings">
          <section class="pos-block">
            <h3 class="pos-title">
              <span class="pos-name">Pronunciation</span>
            </h3>
            <p class="def-text">Speaking in ${scriptLanguageForWord(word)}.</p>
          </section>
        </div>
      </article>`;

    els.result.setAttribute("aria-busy", "false");
    announce(`Reading ${word} aloud in ${scriptLanguageForWord(word)}.`);
  }

  function renderEntry(word, entries) {
    const meanings = collectMeanings(entries);
    if (!meanings.length) {
      renderError(word, new Error("No definitions were listed for this word"));
      return false;
    }

    const phonetic = formatIpa(pickPhonetic(entries));
    const saved = isSaved(word);
    const partCount = meanings.length;
    const origin = renderOrigin(entries);
    const source = entries.map((entry) => entry && entry.source).find(Boolean);
    const language = entries.map((entry) => entry && entry.language).find(Boolean) || "English";

    els.result.innerHTML = `
      <article class="entry" data-entry-word="${esc(word)}">
        <header class="entry-head">
          <div class="entry-title">
            <p class="entry-kicker">${esc(language)} <span>·</span> ${partCount} ${plural(partCount, "part")} of speech${source ? ` <span>·</span> via ${esc(source)}` : ""}</p>
            <h2 class="headword">${esc(word)}</h2>
            <div class="pron-row">
              ${phonetic ? `<span class="ipa" title="International Phonetic Alphabet">${esc(phonetic)}</span>` : ""}
              <button class="listen-pill" type="button" data-action="speak" title="Hear this word">
                <svg class="icon" aria-hidden="true"><use href="#i-speaker"/></svg>
                Listen
              </button>
            </div>
          </div>
          <div class="entry-actions">
            <button class="round-btn${saved ? " is-saved" : ""}" type="button" data-action="save" aria-pressed="${saved}" aria-label="${saved ? "Remove from saved words" : "Save word"}" title="${saved ? "Remove from saved words" : "Save word"}">
              <svg class="icon" aria-hidden="true"><use href="#i-bookmark"/></svg>
            </button>
            <button class="round-btn" type="button" data-action="share" aria-label="Copy link to this word" title="Copy link">
              <svg class="icon" aria-hidden="true"><use href="#i-link"/></svg>
            </button>
          </div>
        </header>

        <div class="meanings">
          ${meanings.map(renderMeaning).join("")}
          ${origin}
        </div>

        ${renderLangPanel(word)}
      </article>`;

    els.result.setAttribute("aria-busy", "false");
    initializeTranslations(word, $(".lang-panel", els.result));
    return true;
  }

  /* ---------------------------------------------------------
     Multilingual panel
     --------------------------------------------------------- */

  function getOverride(word, code) {
    const overrides = TRANSLATION_OVERRIDES[word];
    return overrides && typeof overrides[code] === "string" ? overrides[code] : "";
  }

  function getCachedTranslation(word, code) {
    const bucket = state.translations[word];
    return bucket && typeof bucket[code] === "string" ? bucket[code] : "";
  }

  function getKnownTranslation(word, code) {
    return getOverride(word, code) || getCachedTranslation(word, code);
  }

  function langCellMarkup(lang, index, known, curated) {
    const featured = index < DEFAULT_VISIBLE_LANGS;
    const extra = !featured;
    const dir = lang.rtl ? ' dir="rtl"' : "";
    const value = known
      ? `<p class="lang-value is-ready" data-lang-value${dir}>${esc(known)}</p>`
      : `<p class="lang-value is-loading" data-lang-value>
           <span class="skeleton" aria-hidden="true"></span>
           <span class="skeleton short" aria-hidden="true"></span>
           <span class="sr-only">Loading ${esc(lang.name)} translation</span>
         </p>`;

    return `
      <div class="lang-cell${index < 2 ? " is-featured" : ""}${curated ? " is-curated" : ""}" data-lang-cell="${lang.code}" lang="${lang.code}"${extra ? " hidden data-extra-lang" : ""}>
        <div class="lang-cell-head">
          <span class="lang-name">${esc(lang.name)} <span class="lang-native" lang="${lang.code}"${lang.rtl ? ' dir="rtl"' : ""}>${esc(lang.native)}</span></span>
          ${curated ? '<span class="curated-tag" title="Hand-checked translation">curated</span>' : ""}
        </div>
        ${value}
        ${known ? `<button class="lang-speaker" type="button" data-lang-speaker="${lang.code}" aria-label="Hear the ${esc(lang.name)} translation"><svg class="icon" aria-hidden="true"><use href="#i-speaker"/></svg></button>` : ""}
        <button class="lang-retry" type="button" data-retry-lang="${lang.code}" hidden>Retry</button>
      </div>`;
  }

  function renderLangPanel(word) {
    const override = TRANSLATION_OVERRIDES[word] || {};
    const cells = LANGS.map((lang, index) =>
      langCellMarkup(lang, index, getKnownTranslation(word, lang.code), Boolean(override[lang.code])),
    ).join("");

    const readyCount = LANGS.filter((lang) => getKnownTranslation(word, lang.code)).length;
    const progress =
      readyCount === LANGS.length
        ? "All 30 ready"
        : readyCount > 0
          ? `${readyCount} of ${LANGS.length} ready`
          : "Translating…";

    return `
      <section class="lang-panel" data-lang-word="${esc(word)}" aria-label="Meaning of ${esc(word)} in 30 languages">
        <header class="lang-head">
          <div class="lang-heading">
            <span class="lang-globe" aria-hidden="true"><svg class="icon"><use href="#i-globe"/></svg></span>
            <div>
              <h3 class="lang-title">Meaning in 30 languages</h3>
              <p class="lang-sub">The same word, around the world. Machine-translated, with <strong>Gujarati</strong> and <strong>Hindi</strong> hand-checked for selected words.</p>
            </div>
          </div>
          <span class="lang-progress" data-lang-progress>${progress}</span>
        </header>
        <div class="lang-grid">${cells}</div>
        <footer class="lang-foot">
          <button class="lang-toggle" type="button" data-lang-toggle aria-expanded="false">
            Show all 30 languages ${chevronIcon()}
          </button>
          <span class="lang-note">Machine translations may miss nuance.</span>
          <button class="lang-retry-failed" type="button" data-retry-failed hidden>Retry failed</button>
        </footer>
      </section>`;
  }

  function initializeTranslations(word, panel) {
    if (!panel) return;

    const ps = {
      word,
      panel,
      status: new Map(),
      aborters: new Set(),
      cancelled: false,
    };
    state.panel = ps;

    const pending = [];
    for (const lang of LANGS) {
      if (getKnownTranslation(word, lang.code)) {
        ps.status.set(lang.code, "ready");
      } else {
        ps.status.set(lang.code, "queued");
        pending.push(lang);
      }
    }

    updateLangProgress(ps);
    for (const lang of pending) queueLang(ps, lang);
  }

  function queueLang(ps, lang) {
    ps.status.set(lang.code, "queued");
    translationQueue.push(async () => {
      if (ps.cancelled || state.panel !== ps) return;
      ps.status.set(lang.code, "loading");
      const controller = new AbortController();
      ps.aborters.add(controller);

      try {
        const text = await fetchTranslation(ps.word, lang.code, controller.signal);
        if (ps.cancelled) return;
        cacheTranslation(ps.word, lang.code, text);
        if (state.panel !== ps) return;
        ps.status.set(lang.code, "ready");
        fillLangCell(ps, lang, text);
        updateLangProgress(ps);
      } catch (error) {
        if (ps.cancelled || (error && error.name === "AbortError")) return;
        if (state.panel !== ps) return;
        ps.status.set(lang.code, "error");
        fillLangError(ps, lang);
        updateLangProgress(ps);
      } finally {
        ps.aborters.delete(controller);
      }
    });
    pumpTranslations();
  }

  function pumpTranslations() {
    while (translationActive < TRANSLATION_CONCURRENCY && translationQueue.length) {
      const task = translationQueue.shift();
      translationActive += 1;
      Promise.resolve()
        .then(task)
        .catch(() => {})
        .finally(() => {
          translationActive -= 1;
          pumpTranslations();
        });
    }
  }

  async function fetchTranslation(word, code, signal) {
    const params = new URLSearchParams({
      client: "dict-chrome-ex",
      sl: "en",
      tl: code,
      q: word,
    });
    const response = await fetch(`${TRANS_API}?${params.toString()}`, {
      signal,
      headers: { Accept: "application/json" },
    });
    if (!response.ok) throw new Error(`Translation request failed (${response.status})`);
    const data = await response.json();
    const text = extractTranslation(data).trim().replace(/\s+/g, " ");
    if (!text) throw new Error("Empty translation");
    return text;
  }

  function extractTranslation(value) {
    if (typeof value === "string") return value;
    if (Array.isArray(value)) {
      return value
        .map(extractTranslation)
        .filter(Boolean)
        .join(" ");
    }
    return "";
  }

  function cacheTranslation(word, code, text) {
    if (!state.translations[word]) state.translations[word] = {};
    state.translations[word][code] = text;

    clearTimeout(state.cacheTimer);
    state.cacheTimer = window.setTimeout(() => {
      const keys = Object.keys(state.translations);
      if (keys.length > MAX_TRANSLATION_CACHE) {
        keys.slice(0, keys.length - MAX_TRANSLATION_CACHE).forEach((key) => {
          delete state.translations[key];
        });
      }
      writeLS(STORAGE.translations, state.translations);
    }, 450);
  }

  function langCellFor(ps, code) {
    if (!ps || !ps.panel) return null;
    return ps.panel.querySelector(`[data-lang-cell="${code}"]`);
  }

  function fillLangCell(ps, lang, text) {
    const cell = langCellFor(ps, lang.code);
    if (!cell) return;
    cell.classList.add("is-ready");
    cell.classList.remove("is-error");
    const value = $("[data-lang-value]", cell);
    if (!value) return;
    value.className = "lang-value is-ready";
    value.textContent = text;
    if (lang.rtl) value.setAttribute("dir", "rtl");
    else value.removeAttribute("dir");
    const retry = $(".lang-retry", cell);
    if (retry) retry.hidden = true;
  }

  function fillLangError(ps, lang) {
    const cell = langCellFor(ps, lang.code);
    if (!cell) return;
    cell.classList.add("is-error");
    cell.classList.remove("is-ready");
    const value = $("[data-lang-value]", cell);
    if (value) {
      value.className = "lang-value";
      value.removeAttribute("dir");
      value.innerHTML = '<span class="lang-error">Couldn’t load</span>';
    }
    const retry = $(".lang-retry", cell);
    if (retry) retry.hidden = false;
  }

  function resetLangCell(ps, lang) {
    const cell = langCellFor(ps, lang.code);
    if (!cell) return;
    cell.classList.remove("is-error", "is-ready");
    const value = $("[data-lang-value]", cell);
    if (value) {
      value.className = "lang-value is-loading";
      value.removeAttribute("dir");
      value.innerHTML = `
        <span class="skeleton" aria-hidden="true"></span>
        <span class="skeleton short" aria-hidden="true"></span>
        <span class="sr-only">Loading ${esc(lang.name)} translation</span>`;
    }
    const retry = $(".lang-retry", cell);
    if (retry) retry.hidden = true;
  }

  function updateLangProgress(ps) {
    if (!ps || !ps.panel) return;
    let ready = 0;
    let failed = 0;
    for (const lang of LANGS) {
      const status = ps.status.get(lang.code);
      if (status === "ready") ready += 1;
      else if (status === "error") failed += 1;
    }

    const badge = $("[data-lang-progress]", ps.panel);
    if (badge) {
      badge.classList.toggle("is-done", ready === LANGS.length);
      if (ready === LANGS.length) badge.textContent = "All 30 ready";
      else if (failed) badge.textContent = `${ready} of ${LANGS.length} ready · ${failed} failed`;
      else if (ready) badge.textContent = `${ready} of ${LANGS.length} ready`;
      else badge.textContent = "Translating…";
    }

    const retryAll = $("[data-retry-failed]", ps.panel);
    if (retryAll) {
      retryAll.hidden = failed === 0;
      if (failed) retryAll.textContent = `Retry ${failed} failed`;
    }
  }

  function retryLang(code, button) {
    const ps = state.panel;
    const lang = LANG_BY_CODE.get(code);
    if (!ps || !lang || ps.cancelled) return;
    if (ps.status.get(code) === "queued" || ps.status.get(code) === "loading") return;
    ps.status.set(code, "queued");
    resetLangCell(ps, lang);
    updateLangProgress(ps);
    queueLang(ps, lang);
    if (button) button.hidden = true;
  }

  function retryFailedTranslations() {
    const ps = state.panel;
    if (!ps) return;
    const failed = LANGS.filter((lang) => ps.status.get(lang.code) === "error");
    if (!failed.length) return;
    for (const lang of failed) {
      ps.status.set(lang.code, "queued");
      resetLangCell(ps, lang);
      queueLang(ps, lang);
    }
    updateLangProgress(ps);
  }

  function toggleLangPanel(button) {
    const panel = button.closest(".lang-panel");
    if (!panel) return;
    const expanded = button.getAttribute("aria-expanded") === "true";
    $$("[data-extra-lang]", panel).forEach((cell) => {
      cell.hidden = expanded;
    });
    button.setAttribute("aria-expanded", String(!expanded));
    button.innerHTML = expanded
      ? `Show all 30 languages ${chevronIcon()}`
      : `Show fewer languages ${chevronIcon()}`;
  }

  function toggleMoreDefinitions(button) {
    const block = button.closest(".pos-block");
    if (!block) return;
    const extras = $$("[data-extra-def]", block);
    const expanded = button.getAttribute("aria-expanded") === "true";
    extras.forEach((item) => {
      item.hidden = expanded;
    });
    button.setAttribute("aria-expanded", String(!expanded));
    const count = Number(button.getAttribute("data-more-count")) || extras.length;
    button.innerHTML = expanded
      ? `Show ${count} more ${plural(count, "definition")} ${chevronIcon()}`
      : `Show fewer ${chevronIcon()}`;
  }

  /* ---------------------------------------------------------
     Share
     --------------------------------------------------------- */

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        /* fall through */
      }
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      textarea.remove();
      return ok;
    } catch {
      return false;
    }
  }

  async function shareWord() {
    if (!state.word) return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("w", state.word);
      url.hash = "";
      const ok = await copyText(url.toString());
      toast(ok ? "Link copied to clipboard." : "Couldn't copy the link.");
    } catch {
      toast("Couldn't build a share link.");
    }
  }

  /* ---------------------------------------------------------
     Reset (for back navigation without ?w)
     --------------------------------------------------------- */

  function resetView() {
    state.searchId += 1;
    if (state.dictionaryAbort) {
      state.dictionaryAbort.abort();
      state.dictionaryAbort = null;
    }
    cancelTranslations();
    clearTimeout(state.spellTimer);
    state.spellRequest += 1;
    if (state.spellAbort) {
      state.spellAbort.abort();
      state.spellAbort = null;
    }
    hideSpellcheck();
    state.word = "";
    state.data = null;
    els.result.innerHTML = "";
    els.result.setAttribute("aria-busy", "false");
    announce("");
    document.body.classList.remove("has-result");
    document.title = DEFAULT_TITLE;
    els.input.value = "";
    updateClearButton();
    closeSuggestions();
  }

  /* ---------------------------------------------------------
     Events
     --------------------------------------------------------- */

  function bindEvents() {
    els.form.addEventListener("submit", (event) => {
      event.preventDefault();
      search(els.input.value);
    });

    els.input.addEventListener("input", () => {
      scheduleSuggestions();
      scheduleSpellcheck();
    });

    els.input.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        if (els.suggestions.hidden) return;
        event.preventDefault();
        setActiveSuggestion(state.suggestIndex < 0 ? 0 : state.suggestIndex + 1);
        return;
      }
      if (event.key === "ArrowUp") {
        if (els.suggestions.hidden) return;
        event.preventDefault();
        setActiveSuggestion(state.suggestIndex <= 0 ? $$(".suggestion", els.suggestions).length - 1 : state.suggestIndex - 1);
        return;
      }
      if (event.key === "Escape") {
        if (!els.suggestions.hidden) {
          event.preventDefault();
          closeSuggestions();
        }
        return;
      }
      if (event.key === "Enter" && state.suggestIndex >= 0 && !els.suggestions.hidden) {
        event.preventDefault();
        chooseSuggestion(state.suggestIndex);
      }
    });

    if (els.clearBtn) {
      els.clearBtn.addEventListener("click", () => {
        els.input.value = "";
        updateClearButton();
        closeSuggestions();
        clearTimeout(state.spellTimer);
        state.spellRequest += 1;
        if (state.spellAbort) {
          state.spellAbort.abort();
          state.spellAbort = null;
        }
        hideSpellcheck();
        els.input.focus();
      });
    }

    if (els.autoVoiceBtn) els.autoVoiceBtn.addEventListener("click", toggleAutoVoice);
    if (els.themeBtn) els.themeBtn.addEventListener("click", toggleTheme);
    if (els.randomBtn) els.randomBtn.addEventListener("click", randomWord);
    if (els.shuffleDiscover) els.shuffleDiscover.addEventListener("click", shuffleDiscovery);

    if (els.clearRecent) {
      els.clearRecent.addEventListener("click", () => {
        state.recent = [];
        writeLS(STORAGE.recent, state.recent);
        renderRecent();
        toast("Recent words cleared.");
      });
    }

    document.addEventListener("click", (event) => {
      const target = event.target;

      const suggestion = target.closest("[data-suggest-index]");
      if (suggestion) {
        event.preventDefault();
        chooseSuggestion(Number(suggestion.getAttribute("data-suggest-index")));
        return;
      }

      if (!target.closest(".search-anchor")) closeSuggestions();

      const retryButton = target.closest("[data-retry-lang]");
      if (retryButton) {
        event.preventDefault();
        retryLang(retryButton.getAttribute("data-retry-lang"), retryButton);
        return;
      }

      const retryFailed = target.closest("[data-retry-failed]");
      if (retryFailed) {
        event.preventDefault();
        retryFailedTranslations();
        return;
      }

      const langToggle = target.closest("[data-lang-toggle]");
      if (langToggle) {
        event.preventDefault();
        toggleLangPanel(langToggle);
        return;
      }

      const moreDefs = target.closest("[data-more-defs]");
      if (moreDefs) {
        event.preventDefault();
        toggleMoreDefinitions(moreDefs);
        return;
      }

      const removeSaved = target.closest("[data-remove-saved]");
      if (removeSaved) {
        event.preventDefault();
        toggleSaved(removeSaved.getAttribute("data-remove-saved"));
        return;
      }

      const langSpeaker = target.closest("[data-lang-speaker]");
      if (langSpeaker) {
        event.preventDefault();
        const code = langSpeaker.getAttribute("data-lang-speaker");
        const cell = langSpeaker.closest(".lang-cell");
        const valueEl = cell ? cell.querySelector("[data-lang-value]") : null;
        speak(valueEl ? valueEl.textContent : "", code);
        return;
      }

      const speakButton = target.closest("[data-speak]");
      if (speakButton) {
        event.preventDefault();
        speak(speakButton.getAttribute("data-speak"));
        return;
      }

      const wordButton = target.closest("[data-word]");
      if (wordButton) {
        event.preventDefault();
        search(wordButton.getAttribute("data-word"));
        return;
      }

      const actionButton = target.closest("[data-action]");
      if (actionButton) {
        const action = actionButton.getAttribute("data-action");
        if (action === "speak") {
          event.preventDefault();
          speak(state.word, state.speakLang);
          return;
        }
        if (action === "save") {
          event.preventDefault();
          toggleSaved(state.word);
          return;
        }
        if (action === "share") {
          event.preventDefault();
          shareWord();
          return;
        }
        if (action === "retry-search") {
          event.preventDefault();
          search(state.word || els.input.value);
          return;
        }
        if (action === "random-word") {
          event.preventDefault();
          randomWord();
        }
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (event.key === "/" && !typing) {
        event.preventDefault();
        els.input.focus();
        els.input.select();
      }
    });

    window.addEventListener("popstate", () => {
      const word = normalizeWord(new URLSearchParams(window.location.search).get("w"));
      if (word) search(word, { push: false, autoSpeak: false, scroll: false });
      else resetView();
    });

    if (synth) {
      synth.addEventListener?.("voiceschanged", () => {
        /* Prime the voice list. */
        synth.getVoices();
      });
    }

    const colorQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const onSchemeChange = (event) => {
      if (!state.themeStored) applyTheme(event.matches ? "dark" : "light");
    };
    if (typeof colorQuery.addEventListener === "function") {
      colorQuery.addEventListener("change", onSchemeChange);
    }
  }

  /* ---------------------------------------------------------
     Boot
     --------------------------------------------------------- */

  function init() {
    migrateStorage();
    state.themeStored = Boolean(storedTheme());
    applyTheme(storedTheme() || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    state.autoVoice = readLS(STORAGE.autoVoice, true) !== false;
    renderAutoVoice();

    const saved = readLS(STORAGE.saved, []);
    state.saved = Array.isArray(saved) ? uniqueStrings(saved).slice(0, 60) : [];
    const recent = readLS(STORAGE.recent, []);
    state.recent = Array.isArray(recent) ? uniqueStrings(recent).slice(0, 12) : [];
    const translations = readLS(STORAGE.translations, {});
    state.translations = translations && typeof translations === "object" && !Array.isArray(translations) ? translations : {};

    renderRecent();
    renderSaved();
    renderWotd();
    renderDiscovery(pickDiscovery(6));
    updateClearButton();
    setupVoiceSearch();
    bindEvents();

    const initialWord = normalizeWord(new URLSearchParams(window.location.search).get("w"));
    if (initialWord) {
      search(initialWord, { push: false, autoSpeak: false, scroll: false });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
