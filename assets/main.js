/* HOLLOW FM · 空洞电台 — 共享交互 */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- 启动画面（仅首次访问且未开启减弱动效时播放） ---------- */
  var boot = $('#boot');
  if (boot) {
    var skipBoot = reduce || document.documentElement.classList.contains('boot-skip');
    if (skipBoot) {
      boot.classList.add('is-done');
    } else {
      var fill = $('.boot__fill', boot), pct = $('.boot__pct', boot), v = 0;
      var tick = setInterval(function () {
        v = Math.min(100, v + Math.random() * 26 + 9);
        fill.style.width = v + '%';
        if (pct) pct.textContent = String(Math.floor(v)).padStart(3, '0');
        if (v >= 100) {
          clearInterval(tick);
          setTimeout(function () {
            boot.classList.add('is-done');
            try { sessionStorage.setItem('hollowfm_booted', '1'); } catch (e) {}
          }, 190);
        }
      }, 110);
    }
  }

  /* ---------- 主题切换（明亮 / 深色）----------
     head 里的内联脚本已在首次绘制前设好 data-theme；这里接管按钮、持久化与系统偏好变化 */
  var themeKey = 'hollowfm-theme';
  var themeBtn = $('#themeToggle');
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var mqLight = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  var readStoredTheme = function () {
    try {
      var v = localStorage.getItem(themeKey);
      return (v === 'light' || v === 'dark') ? v : null;
    } catch (e) { return null; }
  };
  var isLightTheme = function () {
    return document.documentElement.getAttribute('data-theme') === 'light';
  };
  var applyTheme = function (mode, persist) {
    var light = mode === 'light';
    if (light) document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    if (persist) {
      try { localStorage.setItem(themeKey, light ? 'light' : 'dark'); } catch (e) {}
    }
    if (themeMeta) themeMeta.setAttribute('content', light ? '#EDE8D8' : '#0E0E12');
    if (themeBtn) {
      var next = light ? themeBtn.getAttribute('data-label-to-dark') : themeBtn.getAttribute('data-label-to-light');
      if (next) {
        themeBtn.setAttribute('aria-label', next);
        themeBtn.setAttribute('title', next);
      }
    }
  };
  applyTheme(isLightTheme() ? 'light' : 'dark', false);
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      applyTheme(isLightTheme() ? 'dark' : 'light', true);
    });
  }
  if (mqLight) {
    var onSystemTheme = function (ev) {
      if (readStoredTheme()) return; /* 用户手动选过就以手动为准 */
      applyTheme(ev.matches ? 'light' : 'dark', false);
    };
    if (mqLight.addEventListener) mqLight.addEventListener('change', onSystemTheme);
    else if (mqLight.addListener) mqLight.addListener(onSystemTheme);
  }

  /* ---------- 移动端导航 ---------- */
  var navBtn = $('#navToggle'), navMob = $('#navMobile');
  if (navBtn && navMob) {
    var setNav = function (open) {
      navBtn.setAttribute('aria-expanded', String(open));
      navBtn.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
      navMob.classList.toggle('is-open', open);
    };
    navBtn.addEventListener('click', function () {
      setNav(navBtn.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && navBtn.getAttribute('aria-expanded') === 'true') setNav(false);
    });
    document.addEventListener('click', function (ev) {
      if (navBtn.getAttribute('aria-expanded') !== 'true') return;
      if (!navMob.contains(ev.target) && !navBtn.contains(ev.target)) setNav(false);
    });
    var navMq = window.matchMedia('(max-width: 860px)');
    var onNavMq = function () { if (!navMq.matches) setNav(false); };
    if (navMq.addEventListener) navMq.addEventListener('change', onNavMq);
    else if (navMq.addListener) navMq.addListener(onNavMq);
  }

  /* ---------- 标题入场 ---------- */
  var hero = $('.hero');
  if (hero) requestAnimationFrame(function () { hero.classList.add('is-lit'); });

  /* ---------- 滚动揭示 ---------- */
  var revealables = $$('[data-reveal]');
  function lit(el) { if (!el.classList.contains('is-in')) el.classList.add('is-in'); }
  if ('IntersectionObserver' in window && !reduce && revealables.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { lit(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '120px 0px -4% 0px', threshold: 0.01 });
    revealables.forEach(function (el) { io.observe(el); });

    /* 兜底：快速滚动时，已进入视口的元素必须立刻可见 */
    var pending = revealables.slice(), raf = 0;
    var sweep = function () {
      raf = 0;
      var vh = window.innerHeight * 1.2;
      pending = pending.filter(function (el) {
        if (el.classList.contains('is-in')) return false;
        if (el.getBoundingClientRect().top < vh) { lit(el); return false; }
        return true;
      });
      if (!pending.length) {
        window.removeEventListener('scroll', onRevealScroll);
        window.removeEventListener('resize', onRevealScroll);
      }
    };
    var onRevealScroll = function () { if (!raf) raf = requestAnimationFrame(sweep); };
    window.addEventListener('scroll', onRevealScroll, { passive: true });
    window.addEventListener('resize', onRevealScroll, { passive: true });
    setTimeout(sweep, 1400);
  } else {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- 数据条 / 仪表填充 ---------- */
  function fillAll(root) {
    $$('[data-fill]', root || document).forEach(function (el) {
      var w = el.getAttribute('data-fill');
      el.style.width = w.indexOf('%') > -1 ? w : w + '%';
    });
  }
  if ('IntersectionObserver' in window && !reduce) {
    var bars = $$('[data-fill]').map(function (el) { return el; });
    if (bars.length) {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            var el = e.target;
            el.style.width = (el.getAttribute('data-fill').indexOf('%') > -1)
              ? el.getAttribute('data-fill') : el.getAttribute('data-fill') + '%';
            io2.unobserve(el);
          }
        });
      }, { threshold: 0.3 });
      bars.forEach(function (b) { io2.observe(b); });
    }
  } else { fillAll(); }

  /* ---------- 阅读进度 ---------- */
  var prog = $('#progress'), article = $('.article');
  if (prog && article) {
    var onProgressScroll = function () {
      var r = article.getBoundingClientRect();
      var total = r.height - window.innerHeight;
      var p = total > 0 ? (-r.top / total) : 0;
      prog.style.width = Math.max(0, Math.min(1, p)) * 100 + '%';
    };
    window.addEventListener('scroll', onProgressScroll, { passive: true });
    window.addEventListener('resize', onProgressScroll, { passive: true });
    onProgressScroll();
  }

  /* ---------- 目录高亮 ---------- */
  var tocLinks = $$('.toc a[href^="#"]');
  if (tocLinks.length) {
    var heads = tocLinks.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    }).filter(Boolean);
    var io3 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tocLinks.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-80px 0px -66% 0px', threshold: 0 });
    heads.forEach(function (h) { io3.observe(h); });
  }

  /* ---------- 归档年份导航 ---------- */
  var archLinks = $$('.arch__nav a[href^="#"]');
  if (archLinks.length) {
    var years = archLinks.map(function (a) {
      return document.getElementById(a.getAttribute('href').slice(1));
    }).filter(Boolean);
    var io4 = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        archLinks.forEach(function (a) {
          a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id);
        });
      });
    }, { rootMargin: '-72px 0px -70% 0px' });
    years.forEach(function (y) { io4.observe(y); });

    archLinks.forEach(function (a) {
      a.addEventListener('click', function (ev) {
        ev.preventDefault();
        var t = document.getElementById(a.getAttribute('href').slice(1));
        if (t) window.scrollTo({ top: t.offsetTop - 84, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  }

  /* ---------- 标签筛选（首页 + 标签页） ---------- */
  var filters = $$('[data-filter]');
  if (filters.length) {
    var targets = $$('[data-tags]');
    var counter = $('#filterCount');
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tag = btn.getAttribute('data-filter');
        filters.forEach(function (b) {
          var sameGroup = b.closest('[data-filtergroup]') === btn.closest('[data-filtergroup]');
          if (sameGroup) b.classList.toggle('is-active', b === btn || (tag === 'all' && b === btn));
        });
        var shown = 0;
        targets.forEach(function (card) {
          var list = card.getAttribute('data-tags').split(' ');
          var ok = tag === 'all' || list.indexOf(tag) > -1;
          card.style.display = ok ? '' : 'none';
          if (ok) { shown++; card.classList.remove('is-in'); requestAnimationFrame(function () { card.classList.add('is-in'); }); }
        });
        if (counter) counter.textContent = String(shown).padStart(2, '0');
      });
    });
  }

  /* ---------- 标签墙：点击切换到该标签下的条目 ---------- */
  var wall = $$('[data-tagname]');
  if (wall.length) {
    var shown = $$('[data-tags]');
    var titleEl = $('#tagTitle'), countEl = $('#tagTotal'), headEl = $('#tagCount');
    wall.forEach(function (t) {
      t.addEventListener('click', function () {
        wall.forEach(function (o) { o.classList.toggle('is-active', o === t); });
        var name = t.getAttribute('data-tagname');
        var n = 0;
        shown.forEach(function (card) {
          var ok = !name || card.getAttribute('data-tags').split(' ').indexOf(name) > -1;
          card.style.display = ok ? '' : 'none';
          if (ok) n++;
        });
        if (titleEl) titleEl.textContent = name || '全部';
        if (countEl) countEl.textContent = n;
        if (headEl) headEl.textContent = n;
      });
    });
  }

  /* ---------- 复制全文 ---------- */
  var copyBtn = $('#copyPost');
  if (copyBtn) {
    var copyLabel = copyBtn.textContent;
    var copyTimer = 0;
    var flashCopied = function () {
      copyBtn.textContent = '已复制';
      copyBtn.classList.add('is-copied');
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.textContent = copyLabel;
        copyBtn.classList.remove('is-copied');
      }, 1800);
    };
    copyBtn.addEventListener('click', function () {
      var target = $('.article__body') || $('.article');
      var text = target ? target.innerText.replace(/\n{3,}/g, '\n\n').trim() : '';
      if (!text) return;
      var fallbackCopy = function () {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) {}
        ta.remove();
        if (ok) flashCopied();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(flashCopied, fallbackCopy);
      } else {
        fallbackCopy();
      }
    });
  }

  /* ---------- 年份角标 ---------- */
  $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
