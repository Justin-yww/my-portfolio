/*
|=============================================================================|
              JavaScript for Personal Portfolio Website
              Lightweight, performance-focused interactions
|=============================================================================|
*/

document.addEventListener("DOMContentLoaded", function () {
  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), textarea, input, select, iframe, [tabindex]:not([tabindex="-1"])';

  function getFocusable(container) {
    return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (el) => !el.hasAttribute("disabled") && el.getClientRects().length > 0
    );
  }

  function trapFocus(e, container) {
    if (e.key !== "Tab") return;
    const focusable = getFocusable(container);
    if (!focusable.length) {
      e.preventDefault();
      container.focus?.();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    } else if (!container.contains(document.activeElement)) {
      e.preventDefault();
      first.focus();
    }
  }

  // Mobile menu toggle
  const menuToggle = document.querySelector(".menu-toggle");
  const navLinks = document.querySelector(".nav-links");

  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", function () {
      const isOpen = navLinks.classList.toggle("open");
      menuToggle.classList.toggle("active", isOpen);
      menuToggle.setAttribute("aria-expanded", isOpen);
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close menu" : "Open menu"
      );
      document.body.classList.toggle("menu-open", isOpen);
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", function () {
        navLinks.classList.remove("open");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open menu");
        document.body.classList.remove("menu-open");
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && navLinks.classList.contains("open")) {
        navLinks.classList.remove("open");
        menuToggle.classList.remove("active");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open menu");
        document.body.classList.remove("menu-open");
        menuToggle.focus();
      }
    });
  }

  // Intersection Observer for fade-in animations
  const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  // Hero experience marquee — fill viewport, then duplicate for a seamless loop
  const experienceTrack = document.querySelector(".hero-experience-track");
  const experienceGroup = experienceTrack?.querySelector(
    ".hero-experience-group"
  );

  if (experienceTrack && experienceGroup && !prefersReducedMotion) {
    const baseLogos = Array.from(experienceGroup.children).map((node) =>
      node.cloneNode(true)
    );

    function cloneLogo(node) {
      const clone = node.cloneNode(true);
      clone.setAttribute("aria-hidden", "true");
      clone.setAttribute("tabindex", "-1");
      clone.removeAttribute("aria-label");
      clone.querySelectorAll("img").forEach((img) => {
        img.setAttribute("alt", "");
        img.setAttribute("aria-hidden", "true");
      });
      return clone;
    }

    function buildMarquee() {
      experienceTrack
        .querySelectorAll(".hero-experience-group")
        .forEach((group, index) => {
          if (index > 0) group.remove();
        });

      experienceGroup.replaceChildren(
        ...baseLogos.map((node) => node.cloneNode(true))
      );

      let guard = 0;
      while (experienceGroup.scrollWidth < window.innerWidth && guard < 12) {
        baseLogos.forEach((logo) => {
          experienceGroup.appendChild(cloneLogo(logo));
        });
        guard += 1;
      }

      // Extra set so the seam never exposes empty space on wide screens
      baseLogos.forEach((logo) => {
        experienceGroup.appendChild(cloneLogo(logo));
      });

      const duplicate = experienceGroup.cloneNode(true);
      duplicate.setAttribute("aria-hidden", "true");
      duplicate.querySelectorAll("a").forEach((anchor) => {
        anchor.setAttribute("tabindex", "-1");
        anchor.removeAttribute("aria-label");
      });
      duplicate.querySelectorAll("img").forEach((img) => {
        img.setAttribute("alt", "");
        img.setAttribute("aria-hidden", "true");
      });
      experienceTrack.appendChild(duplicate);

      const duration = Math.max(20, experienceGroup.scrollWidth / 50);
      experienceTrack.style.animationDuration = `${duration}s`;
    }

    function whenImagesReady(callback) {
      const imgs = Array.from(experienceGroup.querySelectorAll("img"));
      if (!imgs.length) {
        callback();
        return;
      }
      let remaining = imgs.length;
      const done = () => {
        remaining -= 1;
        if (remaining <= 0) callback();
      };
      imgs.forEach((img) => {
        if (img.complete) done();
        else {
          img.addEventListener("load", done, { once: true });
          img.addEventListener("error", done, { once: true });
        }
      });
    }

    whenImagesReady(buildMarquee);

    let resizeTimer;
    let lastMarqueeWidth = window.innerWidth;
    window.addEventListener("resize", () => {
      if (window.innerWidth === lastMarqueeWidth) return;
      lastMarqueeWidth = window.innerWidth;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(buildMarquee, 150);
    });
  }

  if (!prefersReducedMotion) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter((entry) => entry.isIntersecting)
          .forEach((entry, i) => {
            const el = entry.target;
            if (el.closest(".stagger-children")) {
              el.style.transitionDelay = `${i * 80}ms`;
              el.addEventListener(
                "transitionend",
                () => {
                  el.style.transitionDelay = "";
                },
                { once: true }
              );
            }
            el.classList.add("visible");
            observer.unobserve(el);
          });
      },
      {
        threshold: 0.1,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    document.querySelectorAll(".fade-in").forEach((el) => {
      observer.observe(el);
    });
  } else {
    document.querySelectorAll(".fade-in").forEach((el) => {
      el.classList.add("visible");
    });
  }

  // ----- Projects page category filters -----
  const projectFilterButtons = document.querySelectorAll(".project-filter");
  const projectCards = document.querySelectorAll(
    ".projects-page .project-card"
  );

  if (projectFilterButtons.length && projectCards.length) {
    projectFilterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;

        projectFilterButtons.forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle("is-active", isActive);
          b.setAttribute("aria-pressed", isActive ? "true" : "false");
        });

        projectCards.forEach((card) => {
          const match =
            filter === "all" || card.dataset.category === filter;
          card.hidden = !match;
        });
      });
    });
  }

  // ----- Interactive snap gallery -----
  const track = document.querySelector(".gallery-track");
  const filterButtons = document.querySelectorAll(".gallery-filter");
  const modal = document.getElementById("imageModal");

  function getVisibleCards() {
    if (!track) return [];
    return Array.from(track.querySelectorAll(".gallery-card")).filter(
      (card) => !card.classList.contains("is-hidden")
    );
  }

  function getCardStep() {
    if (!track) return 340;
    const card = track.querySelector(".gallery-card:not(.is-hidden)");
    if (!card) return 340;
    const styles = window.getComputedStyle(track);
    const gap = parseFloat(styles.columnGap || styles.gap) || 20;
    return card.getBoundingClientRect().width + gap;
  }

  // Filters
  if (filterButtons.length && track) {
    const emptyEl = document.querySelector(".gallery-empty");
    const carouselEl = document.querySelector(".gallery-carousel");

    function updateEmptyState() {
      const hasVisible = getVisibleCards().length > 0;
      if (emptyEl) {
        emptyEl.hidden = hasVisible;
      }
      if (carouselEl) {
        carouselEl.classList.toggle("is-empty", !hasVisible);
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;

        filterButtons.forEach((b) => {
          b.classList.toggle("is-active", b === btn);
          b.setAttribute("aria-pressed", b === btn ? "true" : "false");
        });

        track.querySelectorAll(".gallery-card").forEach((card) => {
          const match =
            filter === "all" || card.dataset.category === filter;
          card.classList.toggle("is-hidden", !match);
        });

        track.scrollTo({
          left: 0,
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
        updateEmptyState();
      });
    });
  }

  // Desktop drag-to-scroll
  if (track) {
    let isPointerDown = false;
    let startX = 0;
    let scrollLeft = 0;
    let moved = false;
    let suppressClick = false;

    track.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "touch") return;
      isPointerDown = true;
      moved = false;
      startX = e.clientX;
      scrollLeft = track.scrollLeft;
      track.classList.add("is-dragging");
      track.setPointerCapture(e.pointerId);
    });

    track.addEventListener("pointermove", (e) => {
      if (!isPointerDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) moved = true;
      track.scrollLeft = scrollLeft - dx;
    });

    function endDrag(e) {
      if (!isPointerDown) return;
      isPointerDown = false;
      track.classList.remove("is-dragging");
      if (moved) {
        suppressClick = true;
        setTimeout(() => {
          suppressClick = false;
        }, 0);
      }
      try {
        track.releasePointerCapture(e.pointerId);
      } catch (_) {
        /* ignore */
      }
    }

    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);

    // Chevrons
    const prevBtn = document.querySelector(".gallery-chevron--prev");
    const nextBtn = document.querySelector(".gallery-chevron--next");

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        track.scrollBy({
          left: -getCardStep(),
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        track.scrollBy({
          left: getCardStep(),
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
      });
    }

    // ----- Lightbox -----
    if (modal) {
      const modalImg = document.getElementById("modalImage");
      const titleEl = document.getElementById("lightboxTitle");
      const descEl = document.getElementById("lightboxDescription");
      const counterEl = document.getElementById("lightboxCounter");
      const closeBtn = modal.querySelector(".lightbox-close, .close");
      const prevNav = modal.querySelector(".lightbox-prev");
      const nextNav = modal.querySelector(".lightbox-next");

      let currentIndex = 0;
      let lastFocus = null;
      let touchStartX = 0;

      function openLightbox(index) {
        const cards = getVisibleCards();
        if (!cards.length) return;
        currentIndex = ((index % cards.length) + cards.length) % cards.length;
        const card = cards[currentIndex];
        const img = card.querySelector("img");

        lastFocus = document.activeElement;
        modal.hidden = false;
        modal.style.display = "block";
        modal.offsetHeight;
        modal.classList.add("active");
        document.body.style.overflow = "hidden";

        modalImg.src =
          img.dataset.fullsrc || img.currentSrc || img.src;
        modalImg.alt = img.alt || card.dataset.title || "";
        titleEl.textContent = card.dataset.title || img.alt || "";
        descEl.textContent = card.dataset.description || "";
        counterEl.textContent = `${currentIndex + 1} / ${cards.length}`;

        const neighborIndexes = [
          (currentIndex - 1 + cards.length) % cards.length,
          (currentIndex + 1) % cards.length,
        ];
        neighborIndexes.forEach((neighborIndex) => {
          const neighborImg = cards[neighborIndex].querySelector("img");
          const src =
            neighborImg?.dataset.fullsrc ||
            neighborImg?.currentSrc ||
            neighborImg?.src;
          if (!src) return;
          const preload = new Image();
          preload.src = src;
        });

        (closeBtn || modal).focus?.();
      }

      function closeLightbox() {
        modal.classList.remove("active");
        document.body.style.overflow = "";
        setTimeout(() => {
          modal.style.display = "none";
          modal.hidden = true;
          modalImg.removeAttribute("src");
        }, 300);
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      }

      function showNext(delta) {
        const cards = getVisibleCards();
        if (!cards.length) return;
        openLightbox(currentIndex + delta);
      }

      track.querySelectorAll(".gallery-card").forEach((card) => {
        card.setAttribute("tabindex", "0");
        card.setAttribute("role", "button");

        const activate = () => {
          if (suppressClick) return;
          const cards = getVisibleCards();
          const index = cards.indexOf(card);
          if (index >= 0) openLightbox(index);
        };

        card.addEventListener("click", activate);
        card.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            activate();
          }
        });
      });

      if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
      if (prevNav) prevNav.addEventListener("click", () => showNext(-1));
      if (nextNav) nextNav.addEventListener("click", () => showNext(1));

      modal.addEventListener("click", (e) => {
        if (e.target === modal) closeLightbox();
      });

      document.addEventListener("keydown", (e) => {
        if (!modal.classList.contains("active")) return;
        if (e.key === "Escape") closeLightbox();
        if (e.key === "ArrowLeft") showNext(-1);
        if (e.key === "ArrowRight") showNext(1);
        trapFocus(e, modal);
      });

      // Touch swipe in lightbox
      modal.addEventListener(
        "touchstart",
        (e) => {
          touchStartX = e.changedTouches[0].screenX;
        },
        { passive: true }
      );

      modal.addEventListener(
        "touchend",
        (e) => {
          if (!modal.classList.contains("active")) return;
          const dx = e.changedTouches[0].screenX - touchStartX;
          if (Math.abs(dx) < 50) return;
          showNext(dx < 0 ? 1 : -1);
        },
        { passive: true }
      );

      // Deep-link: open lightbox for gallery.html#card-id
      function openFromHash() {
        const id = location.hash.slice(1);
        if (!id) return;

        const target = document.getElementById(id);
        if (!target || !target.classList.contains("gallery-card")) return;

        const allFilter = document.querySelector(
          '.gallery-filter[data-filter="all"]'
        );
        if (allFilter && !allFilter.classList.contains("is-active")) {
          allFilter.click();
        }

        target.classList.remove("is-hidden");
        target.scrollIntoView({
          behavior: prefersReducedMotion ? "auto" : "smooth",
          inline: "center",
          block: "nearest",
        });

        const cards = getVisibleCards();
        const index = cards.indexOf(target);
        if (index >= 0) {
          requestAnimationFrame(() => openLightbox(index));
        }
      }

      openFromHash();
      window.addEventListener("hashchange", openFromHash);
    }
  }

  // ----- PDF preview modal -----
  const pdfModal = document.getElementById("pdfModal");
  const pdfTriggers = document.querySelectorAll(".js-pdf-preview");

  if (pdfModal && pdfTriggers.length) {
    const pdfFrame = document.getElementById("pdfFrame");
    const pdfTitle = document.getElementById("pdfModalTitle");
    const pdfOpenTab = document.getElementById("pdfOpenTab");
    const pdfCloseBtn = pdfModal.querySelector(".pdf-modal-close");
    let pdfLastFocus = null;

    function openPdfModal(url, title) {
      pdfLastFocus = document.activeElement;
      if (pdfTitle) pdfTitle.textContent = title || "PDF preview";
      if (pdfOpenTab) pdfOpenTab.href = url;
      if (pdfFrame) {
        pdfFrame.src = url;
        pdfFrame.title = title || "PDF preview";
      }

      pdfModal.hidden = false;
      pdfModal.style.display = "flex";
      pdfModal.offsetHeight;
      pdfModal.classList.add("active");
      document.body.style.overflow = "hidden";
      (pdfCloseBtn || pdfModal).focus?.();
    }

    function closePdfModal() {
      pdfModal.classList.remove("active");
      document.body.style.overflow = "";
      setTimeout(() => {
        pdfModal.style.display = "none";
        pdfModal.hidden = true;
        if (pdfFrame) pdfFrame.removeAttribute("src");
      }, 300);
      if (pdfLastFocus && pdfLastFocus.focus) pdfLastFocus.focus();
    }

    const inlinePdfQuery = window.matchMedia(
      "(min-width: 769px) and (hover: hover) and (pointer: fine)"
    );

    pdfTriggers.forEach((link) => {
      link.addEventListener("click", (e) => {
        if (!inlinePdfQuery.matches) return;
        e.preventDefault();
        const url = link.getAttribute("href");
        if (!url) return;
        openPdfModal(url, link.dataset.pdfTitle || link.textContent.trim());
      });
    });

    if (pdfCloseBtn) pdfCloseBtn.addEventListener("click", closePdfModal);

    pdfModal.addEventListener("click", (e) => {
      if (e.target === pdfModal) closePdfModal();
    });

    document.addEventListener("keydown", (e) => {
      if (!pdfModal.classList.contains("active")) return;
      if (e.key === "Escape") closePdfModal();
      trapFocus(e, pdfModal);
    });
  }

  const timeline = document.querySelector(".journey-layout .timeline");
  if (timeline) {
    const rail = timeline.querySelector(".timeline-rail");
    const progress = timeline.querySelector(".timeline-progress");
    const items = Array.from(timeline.querySelectorAll(".timeline-item"));
    const dots = items
      .map((item) => item.querySelector(".timeline-dot"))
      .filter(Boolean);

    // Milestone dot figure in the intro: one row of 12 month dots per year,
    // earliest year at the top. Milestone months are highlighted darker.
    const growthSvg = document.querySelector(".journey-growth-dots");
    const growthCount = document.querySelector(".journey-growth-count");
    const MONTHS = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ];
    const yearRows = [];
    const itemSlots = [];
    if (growthCount) {
      const years = items.filter((item) =>
        item.querySelector(".timeline-year")?.textContent.trim()
      ).length;
      growthCount.textContent = String(years || items.length);
    }
    if (growthSvg && items.length) {
      const SVG_NS = "http://www.w3.org/2000/svg";
      const pitch = 12;
      const monthsPerYear = 12;
      items.forEach((item) => {
        const year = item.querySelector(".timeline-year")?.textContent.trim();
        if (year || !yearRows.length) {
          const row = yearRows.length;
          const circles = [];
          for (let month = 0; month < monthsPerYear; month += 1) {
            const circle = document.createElementNS(SVG_NS, "circle");
            circle.setAttribute("cx", String(month * pitch + pitch / 2));
            circle.setAttribute("cy", String(row * pitch + pitch / 2));
            circle.setAttribute("r", "4");
            growthSvg.appendChild(circle);
            circles.push(circle);
          }
          yearRows.push(circles);
        }
        const kicker = (
          item.querySelector(".timeline-kicker")?.textContent || ""
        ).toLowerCase();
        const month = MONTHS.findIndex((name) => kicker.includes(name));
        const row = yearRows.length - 1;
        itemSlots.push({ row, month });
        if (month >= 0) yearRows[row][month].classList.add("has-milestone");
      });
      const width = monthsPerYear * pitch;
      const height = yearRows.length * pitch;
      growthSvg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      // Render at the viewBox's own size so each dot stays 8px.
      growthSvg.style.width = `${width}px`;
      growthSvg.style.height = `${height}px`;
    }

    function syncGrowthDots(activeFlags) {
      yearRows.forEach((circles, row) => {
        const yearActive = itemSlots.some(
          (slot, index) => slot.row === row && activeFlags[index]
        );
        circles.forEach((circle) => circle.classList.toggle("is-on", yearActive));
      });
      itemSlots.forEach((slot, index) => {
        if (slot.month < 0) return;
        yearRows[slot.row][slot.month].classList.toggle(
          "is-milestone",
          Boolean(activeFlags[index])
        );
      });
    }

    function placeRail() {
      if (!rail || dots.length < 2) return;
      const timelineRect = timeline.getBoundingClientRect();
      const first = dots[0].getBoundingClientRect();
      const last = dots[dots.length - 1].getBoundingClientRect();
      const firstMid = first.top + first.height / 2;
      const lastMid = last.top + last.height / 2;
      rail.style.left = `${first.left + first.width / 2 - timelineRect.left}px`;
      rail.style.top = `${firstMid - timelineRect.top}px`;
      rail.style.height = `${Math.max(0, lastMid - firstMid)}px`;
    }

    function updateTimeline() {
      placeRail();
      if (!dots.length) return;
      const trigger = window.scrollY + window.innerHeight * 0.42;
      const first = dots[0].getBoundingClientRect();
      const last = dots[dots.length - 1].getBoundingClientRect();
      const railTop = first.top + first.height / 2 + window.scrollY;
      const railBottom = last.top + last.height / 2 + window.scrollY;
      const span = Math.max(1, railBottom - railTop);
      const filled = Math.min(Math.max(trigger - railTop, 0), span);

      if (progress && !prefersReducedMotion) {
        progress.style.height = `${(filled / span) * 100}%`;
      }

      const activeFlags = items.map((item, index) => {
        const dot = dots[index];
        if (!dot) return false;
        const mid =
          dot.getBoundingClientRect().top + dot.offsetHeight / 2 + window.scrollY;
        const active = mid <= trigger + 1;
        item.classList.toggle("is-active", active);
        return active;
      });
      syncGrowthDots(activeFlags);
    }

    if (prefersReducedMotion) {
      items.forEach((item) => item.classList.add("is-active"));
      yearRows.forEach((circles) => {
        circles.forEach((circle) => {
          circle.classList.add("is-on");
          if (circle.classList.contains("has-milestone")) {
            circle.classList.add("is-milestone");
          }
        });
      });
      if (progress) progress.style.height = "100%";
      placeRail();
      window.addEventListener("resize", placeRail);
    } else {
      let ticking = false;
      const onScroll = () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          updateTimeline();
          ticking = false;
        });
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      updateTimeline();
    }
  }
});
