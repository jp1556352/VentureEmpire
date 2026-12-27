/* ==========================================================================
   VentureEmpire Game Hub — "Pick Your Complexity"
   Handles complexity filtering, results feedback and placeholder game launches.
   Vanilla JS, no dependencies. Cards live in hub.html and are discovered by
   their data attributes, so adding a game only needs another <article>.
   ========================================================================== */

(() => {
  "use strict";

  /* Copy shown above the grid for each filter. Edit freely. */
  const FILTER_META = {
    all: {
      title: "All games",
      description: "From a 60-second pricing round to a multi-session empire. Pick a lane or dive straight into the flagship."
    },
    casual: {
      title: "Quick & Casual",
      description: "One quick, focused round. Perfect for a spare minute \u2014 no setup and no menus."
    },
    light: {
      title: "Light Management",
      description: "A single shop and a handful of days. Simple decisions with a visible payoff."
    },
    medium: {
      title: "Mid-Tier Strategy",
      description: "A route-planning challenge where stock space, costs and orders all compete for attention."
    },
    deep: {
      title: "Deep Simulation",
      description: "The flagship VentureEmpire simulation \u2014 weekly decisions, long-term strategy and multiplayer."
    }
  };

  /* ----------------------------- DOM references ---------------------------- */

  const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
  const filterCounts = Array.from(document.querySelectorAll("[data-filter-count]"));
  const jumpLinks = Array.from(document.querySelectorAll("[data-filter-jump]"));
  const cards = Array.from(document.querySelectorAll("[data-game]"));
  const launchButtons = Array.from(document.querySelectorAll("[data-launch]"));

  const catalog = document.getElementById("games");
  const filterScroll = document.querySelector(".filter-scroll");
  const gameGrid = document.getElementById("gameGrid");
  const resultsTitle = document.getElementById("resultsTitle");
  const resultsDescription = document.getElementById("resultsDescription");
  const resultsCount = document.getElementById("resultsCount");

  const launchBanner = document.getElementById("launchBanner");
  const launchBannerKicker = document.getElementById("launchBannerKicker");
  const launchBannerGame = document.getElementById("launchBannerGame");
  const launchBannerText = document.getElementById("launchBannerText");
  const launchBannerClose = document.getElementById("launchBannerClose");

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let activeFilter = "all";
  let lastLaunchTrigger = null;

  /* ------------------------------- Filtering ------------------------------- */

  function countFor(filter) {
    return cards.filter((card) => filter === "all" || card.dataset.complexity === filter).length;
  }

  function syncFilterCounts() {
    filterCounts.forEach((counter) => {
      counter.textContent = String(countFor(counter.dataset.filterCount));
    });
  }

  function renderVisibleCount(visibleCount) {
    const strong = document.createElement("strong");
    strong.textContent = String(visibleCount);
    resultsCount.replaceChildren(
      document.createTextNode("Showing "),
      strong,
      document.createTextNode(` of ${cards.length} games`)
    );
  }

  function syncUrl(filter) {
    try {
      const url = new URL(window.location.href);
      if (filter === "all") {
        url.searchParams.delete("complexity");
      } else {
        url.searchParams.set("complexity", filter);
      }
      window.history.replaceState(null, "", url.toString());
    } catch (error) {
      /* History updates can be blocked in sandboxed previews — filtering still works. */
    }
  }

  /* Keeps fade hints on the horizontally scrollable filter row in sync. */
  function updateFilterScrollState() {
    if (!filterScroll) return;
    const maxScroll = filterScroll.scrollWidth - filterScroll.clientWidth;
    filterScroll.classList.toggle("can-scroll-left", filterScroll.scrollLeft > 2);
    filterScroll.classList.toggle("can-scroll-right", maxScroll - filterScroll.scrollLeft > 2);
  }

  /* Brings an active filter into view on narrow screens (for deep links and jump buttons). */
  function revealFilterButton(button, behavior = "smooth") {
    if (!filterScroll || !button) return;
    const maxScroll = filterScroll.scrollWidth - filterScroll.clientWidth;
    if (maxScroll <= 0) return;

    const scrollRect = filterScroll.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const isFullyVisible = buttonRect.left >= scrollRect.left + 4 && buttonRect.right <= scrollRect.right - 4;
    if (isFullyVisible) return;

    const target = filterScroll.scrollLeft
      + (buttonRect.left - scrollRect.left)
      - (scrollRect.width - buttonRect.width) / 2;
    filterScroll.scrollTo({
      left: Math.max(0, Math.min(maxScroll, target)),
      behavior: reduceMotion.matches ? "auto" : behavior
    });
  }

  function applyFilter(filter, { animate = true, updateUrl = true } = {}) {
    const nextFilter = Object.prototype.hasOwnProperty.call(FILTER_META, filter) ? filter : "all";
    activeFilter = nextFilter;

    let activeButton = null;
    filterButtons.forEach((button) => {
      const isActive = button.dataset.filter === nextFilter;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
      if (isActive) activeButton = button;
    });

    revealFilterButton(activeButton, animate ? "smooth" : "auto");

    let visibleCount = 0;

    cards.forEach((card) => {
      const isVisible = nextFilter === "all" || card.dataset.complexity === nextFilter;

      card.classList.remove("is-entering");
      card.hidden = !isVisible;

      if (isVisible) {
        if (animate) {
          card.style.setProperty("--enter-delay", `${Math.min(visibleCount * 50, 150)}ms`);
          // Force a reflow so the entrance animation restarts when a filter is toggled.
          void card.offsetWidth;
          card.classList.add("is-entering");
        } else {
          card.style.removeProperty("--enter-delay");
        }
        visibleCount += 1;
      }
    });

    const meta = FILTER_META[nextFilter];
    resultsTitle.textContent = meta.title;
    resultsDescription.textContent = meta.description;
    renderVisibleCount(visibleCount);

    if (gameGrid) {
      gameGrid.dataset.filter = nextFilter;
    }

    // If a placeholder launch notice is open for a card that is now filtered out, close it.
    const selectedCard = cards.find((card) => card.classList.contains("is-selected"));
    if (selectedCard && selectedCard.hidden) {
      dismissLaunchBanner({ restoreFocus: false });
    }

    if (updateUrl) {
      syncUrl(nextFilter);
    }
  }

  function scrollToCatalog() {
    if (!catalog) return;
    catalog.scrollIntoView({
      behavior: reduceMotion.matches ? "auto" : "smooth",
      block: "start"
    });
  }

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      applyFilter(button.dataset.filter);
    });
  });

  jumpLinks.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      applyFilter(link.dataset.filterJump);
      scrollToCatalog();
    });
  });

  if (filterScroll) {
    filterScroll.addEventListener("scroll", updateFilterScrollState, { passive: true });
    window.addEventListener("resize", updateFilterScrollState);
    if ("ResizeObserver" in window) {
      new ResizeObserver(updateFilterScrollState).observe(filterScroll);
    }
  }

  /* -------------------------- Placeholder launches ------------------------- */
  /*
   * None of the three quick games have routes yet. Clicking their launch button:
   *   1. shows a dismissible status banner naming the selected game,
   *   2. marks that card as selected,
   *   3. dispatches a `hub:game-selected` event on document for easy wiring.
   *
   * To connect a real game later, replace the banner call below with navigation,
   * or listen for the event:
   *   document.addEventListener("hub:game-selected", (event) => { ... });
   */

  function handlePlaceholderLaunch(gameId, trigger) {
    const card = cards.find((candidate) => candidate.dataset.game === gameId);
    if (!card) return;

    const title = card.querySelector(".card-title")?.textContent.trim() || gameId;
    const complexity = card.querySelector(".complexity-badge")?.textContent.trim() || "Game";

    cards.forEach((candidate) => {
      candidate.classList.toggle("is-selected", candidate === card);
    });

    launchBannerKicker.textContent = `Placeholder launch \u00b7 ${complexity}`;
    launchBannerGame.textContent = title;
    launchBannerText.textContent = `This button is ready to be wired to the ${title} route or game view.`;
    launchBanner.dataset.game = gameId;
    document.documentElement.dataset.selectedGame = gameId;

    showLaunchBanner();

    document.dispatchEvent(new CustomEvent("hub:game-selected", {
      detail: { id: gameId, title, complexity, card, trigger }
    }));
  }

  function showLaunchBanner() {
    launchBanner.hidden = false;
    launchBanner.classList.remove("is-entering");
    void launchBanner.offsetWidth;
    launchBanner.classList.add("is-entering");
  }

  function dismissLaunchBanner({ restoreFocus = true } = {}) {
    if (!launchBanner || launchBanner.hidden) return;

    const shouldRestoreFocus = restoreFocus && document.activeElement === launchBannerClose;

    launchBanner.hidden = true;
    launchBanner.classList.remove("is-entering");
    delete launchBanner.dataset.game;
    delete document.documentElement.dataset.selectedGame;

    cards.forEach((card) => card.classList.remove("is-selected"));

    if (shouldRestoreFocus && lastLaunchTrigger && document.contains(lastLaunchTrigger)) {
      lastLaunchTrigger.focus();
    }
  }

  launchButtons.forEach((button) => {
    button.addEventListener("click", () => {
      lastLaunchTrigger = button;
      handlePlaceholderLaunch(button.dataset.launch, button);
    });
  });

  if (launchBannerClose) {
    launchBannerClose.addEventListener("click", () => dismissLaunchBanner());
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && launchBanner && !launchBanner.hidden) {
      dismissLaunchBanner();
    }
  });

  /* --------------------------------- Init --------------------------------- */

  syncFilterCounts();

  const requestedFilter = new URLSearchParams(window.location.search).get("complexity");
  applyFilter(requestedFilter || "all", { animate: false, updateUrl: false });
  updateFilterScrollState();

  /* Small public API for future routing or inline wiring. */
  window.VentureHub = Object.freeze({
    applyFilter,
    dismissLaunchBanner: () => dismissLaunchBanner({ restoreFocus: false }),
    getActiveFilter: () => activeFilter
  });
})();
