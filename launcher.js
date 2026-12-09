/* ============================================================
   HariPandya Apps — launcher behaviour
   Renders the app library from apps-data.js, adds search,
   category filters, theme persistence and small UI details.
   ============================================================ */

(function () {
  "use strict";

  var root = document.documentElement;
  var appSource =
    typeof APPS !== "undefined"
      ? APPS
      : Array.isArray(window.APPS)
        ? window.APPS
        : [];
  var apps = Array.isArray(appSource) ? appSource.slice() : [];
  var grid = document.getElementById("app-grid");
  var filters = document.getElementById("filters");
  var summary = document.getElementById("apps-summary");
  var empty = document.getElementById("empty-state");
  var emptyReset = document.getElementById("empty-reset");
  var search = document.getElementById("app-search");
  var themeToggle = document.getElementById("theme-toggle");
  var header = document.getElementById("site-header");
  var statApps = document.getElementById("stat-apps");
  var statCategories = document.getElementById("stat-categories");
  var year = document.getElementById("year");

  var state = {
    query: "",
    category: "All",
  };

  var categoryList = ["All"];
  apps.forEach(function (app) {
    if (app.category && categoryList.indexOf(app.category) === -1) {
      categoryList.push(app.category);
    }
  });

  var filterButtons = [];

  var arrowIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
  var openIcon =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function countFor(category) {
    if (category === "All") return apps.length;
    return apps.filter(function (app) {
      return app.category === category;
    }).length;
  }

  function buildFilters() {
    if (!filters) return;

    categoryList.forEach(function (category) {
      var total = countFor(category);
      var button = document.createElement("button");
      button.type = "button";
      button.className = "filter";
      button.dataset.category = category;
      button.setAttribute("aria-pressed", "false");
      button.setAttribute(
        "aria-label",
        (category === "All" ? "All apps" : category) +
          " — " +
          total +
          (total === 1 ? " app" : " apps")
      );

      var label = document.createElement("span");
      label.textContent = category;

      var count = document.createElement("span");
      count.className = "filter-count";
      count.textContent = String(total);

      button.appendChild(label);
      button.appendChild(count);
      button.addEventListener("click", function () {
        state.category = category;
        syncFilters();
        render();
      });

      filters.appendChild(button);
      filterButtons.push(button);
    });
  }

  function syncFilters() {
    filterButtons.forEach(function (button) {
      button.setAttribute(
        "aria-pressed",
        button.dataset.category === state.category ? "true" : "false"
      );
    });
  }

  function matches(app) {
    if (state.category !== "All" && app.category !== state.category) {
      return false;
    }
    if (!state.query) return true;

    var haystack = [app.title, app.desc, app.category]
      .concat(app.tags || [])
      .join(" ")
      .toLowerCase();

    return haystack.indexOf(state.query.toLowerCase()) !== -1;
  }

  function createCard(app, index) {
    var card = document.createElement("a");
    card.className = "app-card";
    card.href = app.url;
    card.style.setProperty("--app-color", app.color || "#8b5cf6");
    card.style.setProperty("--i", String(index));
    card.setAttribute("aria-label", app.title + " — " + app.desc);

    var top = document.createElement("div");
    top.className = "app-top";

    var icon = document.createElement("div");
    icon.className = "app-icon";
    icon.setAttribute("aria-hidden", "true");
    var glyph = document.createElement("span");
    glyph.textContent = app.icon || "📦";
    icon.appendChild(glyph);

    var arrow = document.createElement("span");
    arrow.className = "app-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.innerHTML = arrowIcon;
    top.appendChild(icon);
    top.appendChild(arrow);

    var body = document.createElement("div");
    body.className = "app-body";

    var title = document.createElement("h3");
    title.className = "app-title";
    title.textContent = app.title;

    var desc = document.createElement("p");
    desc.className = "app-desc";
    desc.textContent = app.desc;

    body.appendChild(title);
    body.appendChild(desc);

    var bottom = document.createElement("div");
    bottom.className = "app-bottom";

    var category = document.createElement("span");
    category.className = "app-category";
    category.textContent = app.category || "App";

    var open = document.createElement("span");
    open.className = "app-open";
    open.innerHTML = "Open " + openIcon;

    bottom.appendChild(category);
    bottom.appendChild(open);

    card.appendChild(top);
    card.appendChild(body);
    card.appendChild(bottom);

    return card;
  }

  function render() {
    if (!grid) return;

    var visible = apps.filter(matches);
    var fragment = document.createDocumentFragment();

    visible.forEach(function (app, index) {
      fragment.appendChild(createCard(app, index));
    });

    grid.replaceChildren(fragment);
    grid.hidden = visible.length === 0;
    if (empty) empty.hidden = visible.length !== 0;

    if (summary) {
      var isFiltered = state.query !== "" || state.category !== "All";
      if (!isFiltered) {
        summary.textContent =
          apps.length +
          " apps across " +
          Math.max(categoryList.length - 1, 0) +
          " categories";
      } else if (visible.length === 1) {
        summary.textContent = "1 app found";
      } else {
        summary.textContent = visible.length + " apps found";
      }
    }
  }

  function resetResults() {
    state.query = "";
    state.category = "All";
    if (search) search.value = "";
    syncFilters();
    render();
  }

  /* ---------- theme ---------- */

  function setTheme(theme, persist) {
    var next = theme === "light" ? "light" : "dark";
    root.dataset.theme = next;

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", next === "light" ? "#f7f6fb" : "#07070c");
    }

    if (themeToggle) {
      var isLight = next === "light";
      themeToggle.setAttribute("aria-pressed", String(isLight));
      themeToggle.setAttribute(
        "aria-label",
        isLight ? "Switch to dark theme" : "Switch to light theme"
      );
      themeToggle.setAttribute(
        "title",
        isLight ? "Switch to dark theme" : "Switch to light theme"
      );
    }

    if (persist) {
      try {
        localStorage.setItem("hp-apps-theme", next);
      } catch (error) {
        /* storage can be unavailable in private mode */
      }
    }
  }

  if (themeToggle) {
    setTheme(root.dataset.theme === "light" ? "light" : "dark", false);
    themeToggle.addEventListener("click", function () {
      setTheme(root.dataset.theme === "dark" ? "light" : "dark", true);
    });
  }

  /* ---------- header + footer ---------- */

  function syncHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 6);
  }

  syncHeader();
  window.addEventListener("scroll", syncHeader, { passive: true });

  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- search + keyboard ---------- */

  function isTyping(element) {
    if (!element) return false;
    var tag = element.tagName;
    return (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      element.isContentEditable
    );
  }

  if (search) {
    search.addEventListener("input", function () {
      state.query = search.value.trim();
      render();
    });

    search.addEventListener("search", function () {
      state.query = search.value.trim();
      render();
    });

    var compactSearch = window.matchMedia("(max-width: 520px)");
    var syncPlaceholder = function () {
      search.setAttribute(
        "placeholder",
        compactSearch.matches
          ? "Search apps…"
          : "Search apps — dictionary, game, tools…"
      );
    };

    syncPlaceholder();
    if (compactSearch.addEventListener) {
      compactSearch.addEventListener("change", syncPlaceholder);
    } else if (compactSearch.addListener) {
      compactSearch.addListener(syncPlaceholder);
    }
  }

  document.addEventListener("keydown", function (event) {
    if (
      event.key === "/" &&
      !isTyping(event.target) &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      event.preventDefault();
      if (search) {
        search.focus();
        search.select();
      }
      return;
    }

    if (event.key === "Escape") {
      var searchFocused = document.activeElement === search;
      var hasActiveFilter = state.query || state.category !== "All";

      if (searchFocused || (!isTyping(event.target) && hasActiveFilter)) {
        resetResults();
        if (searchFocused) search.blur();
      }
    }
  });

  if (emptyReset) {
    emptyReset.addEventListener("click", resetResults);
  }

  /* ---------- pointer spotlight ---------- */

  if (grid && window.matchMedia("(hover: hover)").matches) {
    grid.addEventListener("pointermove", function (event) {
      var card = event.target.closest(".app-card");
      if (!card) return;

      var rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", event.clientX - rect.left + "px");
      card.style.setProperty("--my", event.clientY - rect.top + "px");
    });
  }

  /* ---------- boot ---------- */

  if (statApps) statApps.textContent = String(apps.length);
  if (statCategories) {
    statCategories.textContent = String(Math.max(categoryList.length - 1, 0));
  }

  buildFilters();
  syncFilters();
  render();
})();
