/* 基础交互：滚动动画 / 导航高亮 / 平滑滚动 / 数字计数 / 移动端菜单 */

const SELECTORS = {
  navShell: ".nav-shell",
  navToggle: ".nav-toggle",
  navLinks: "#navLinks",
  scrollLinks: "[data-scroll]",
  reveal: ".reveal",
  sections: "section[id]",
  counts: ".count[data-count]",
  toTop: ".to-top",
  classTrack: ".class-track",
  classItems: ".class-item",
  classPrev: ".class-carousel .prev",
  classNext: ".class-carousel .next",
};

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function prefersReducedMotion() {
  return window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;
}

function getNavHeight() {
  const nav = document.querySelector(SELECTORS.navShell);
  return nav ? nav.getBoundingClientRect().height : 0;
}

function closeMobileNav() {
  const navShell = document.querySelector(SELECTORS.navShell);
  const btn = document.querySelector(SELECTORS.navToggle);
  if (!navShell || !btn) return;
  navShell.classList.remove("open");
  btn.setAttribute("aria-expanded", "false");
}

function openMobileNav() {
  const navShell = document.querySelector(SELECTORS.navShell);
  const btn = document.querySelector(SELECTORS.navToggle);
  if (!navShell || !btn) return;
  navShell.classList.add("open");
  btn.setAttribute("aria-expanded", "true");
}

function toggleMobileNav() {
  const navShell = document.querySelector(SELECTORS.navShell);
  if (!navShell) return;
  if (navShell.classList.contains("open")) closeMobileNav();
  else openMobileNav();
}

function smoothScrollToHash(hash) {
  const el = document.querySelector(hash);
  if (!el) return;

  const top = window.scrollY + el.getBoundingClientRect().top - (getNavHeight() + 12);
  window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
}

function bindSmoothScroll() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.(SELECTORS.scrollLinks);
    if (!a) return;

    const href = a.getAttribute("href") || "";
    if (!href.startsWith("#")) return;

    e.preventDefault();
    closeMobileNav();
    history.pushState(null, "", href);
    smoothScrollToHash(href);
  });

  window.addEventListener("load", () => {
    if (location.hash) smoothScrollToHash(location.hash);
  });
}

function bindNavScrollStyle() {
  const navShell = document.querySelector(SELECTORS.navShell);
  const toTop = document.querySelector(SELECTORS.toTop);
  if (!navShell) return;

  const onScroll = () => {
    const y = window.scrollY || 0;
    navShell.classList.toggle("scrolled", y > 10);
    if (toTop) {
      toTop.hidden = y < 700;
    }
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function bindScrollDynamics() {
  if (prefersReducedMotion()) return;

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = window.scrollY || 0;
      document.documentElement.style.setProperty("--scrollY", `${y}px`);
      ticking = false;
    });
  };

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

function bindMobileNav() {
  const btn = document.querySelector(SELECTORS.navToggle);
  if (!btn) return;

  btn.addEventListener("click", toggleMobileNav);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeMobileNav();
  });

  document.addEventListener("click", (e) => {
    const navShell = document.querySelector(SELECTORS.navShell);
    const navLinks = document.querySelector(SELECTORS.navLinks);
    if (!navShell || !navLinks) return;
    if (!navShell.classList.contains("open")) return;
    if (navShell.contains(e.target)) return;
    closeMobileNav();
  });
}

function bindToTop() {
  const toTop = document.querySelector(SELECTORS.toTop);
  if (!toTop) return;
  toTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });
}

function initRevealAnimations() {
  const items = Array.from(document.querySelectorAll(SELECTORS.reveal));
  if (!items.length) return;

  if (prefersReducedMotion()) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      });
    },
    { root: null, threshold: 0.12 }
  );

  items.forEach((el) => io.observe(el));
}

function animateCount(el, to, { duration = 1100, suffix = "" } = {}) {
  const start = performance.now();
  const from = 0;

  const tick = (t) => {
    const p = clamp((t - start) / duration, 0, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Math.round(from + (to - from) * eased);
    el.textContent = `${val}${suffix}`;
    if (p < 1) requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}

function initCountUp() {
  const els = Array.from(document.querySelectorAll(SELECTORS.counts));
  if (!els.length) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const to = Number(el.getAttribute("data-count") || "0");
        const suffix = el.getAttribute("data-suffix") || "";
        if (!Number.isFinite(to)) return;
        if (el.dataset.animated === "true") return;
        el.dataset.animated = "true";

        if (prefersReducedMotion()) {
          el.textContent = `${to}${suffix}`;
        } else {
          animateCount(el, to, { suffix });
        }

        io.unobserve(el);
      });
    },
    { root: null, threshold: 0.6 }
  );

  els.forEach((el) => io.observe(el));
}

function initActiveNav() {
  const links = Array.from(document.querySelectorAll(".nav-link[href^='#']"));
  const sections = Array.from(document.querySelectorAll(SELECTORS.sections));
  if (!links.length || !sections.length) return;

  const byHash = new Map(links.map((a) => [a.getAttribute("href"), a]));

  const setActive = (hash) => {
    links.forEach((a) => a.classList.remove("active"));
    const a = byHash.get(hash);
    if (a) a.classList.add("active");
  };

  const io = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      setActive(`#${visible.target.id}`);
    },
    {
      root: null,
      threshold: [0.2, 0.35, 0.5, 0.65],
      rootMargin: `-${Math.round(getNavHeight() + 10)}px 0px -55% 0px`,
    }
  );

  sections.forEach((s) => io.observe(s));
}

function initWechatCTA() {
  const btn = document.querySelector("#wechatBtn");
  if (!btn) return;

  const wechatId = "wyz90812";

  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(wechatId);
      btn.textContent = "已复制微信号：wyz90812";
      setTimeout(() => {
        btn.textContent = "立即添加微信咨询";
      }, 1600);
    } catch {
      const tmp = document.createElement("input");
      tmp.value = wechatId;
      document.body.appendChild(tmp);
      tmp.select();
      document.execCommand("copy");
      tmp.remove();
    }

    window.open("weixin://", "_blank");
  });
}

function initClassCarousel() {
  const track = document.querySelector(SELECTORS.classTrack);
  const items = Array.from(document.querySelectorAll(SELECTORS.classItems));
  const prev = document.querySelector(SELECTORS.classPrev);
  const next = document.querySelector(SELECTORS.classNext);
  if (!track || items.length <= 1 || !prev || !next) return;

  let index = 0;

  const update = () => {
    const width = track.clientWidth;
    track.scrollTo({ left: width * index, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    prev.disabled = index === 0;
    next.disabled = index === items.length - 1;
  };

  prev.addEventListener("click", () => {
    index = clamp(index - 1, 0, items.length - 1);
    update();
  });

  next.addEventListener("click", () => {
    index = clamp(index + 1, 0, items.length - 1);
    update();
  });

  window.addEventListener("resize", () => {
    update();
  });

  update();
}

bindSmoothScroll();
bindNavScrollStyle();
bindScrollDynamics();
bindMobileNav();
bindToTop();
initRevealAnimations();
initCountUp();
initActiveNav();
initWechatCTA();
initClassCarousel();

