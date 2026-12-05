(function () {
  'use strict';

  var toastTimer = null;
  var toastEl = document.getElementById('toast');

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
    }, 2400);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg || '已复制到剪贴板');
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
      return;
    }
    fallbackCopy(text, successMsg);
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg || '已复制到剪贴板');
    } catch (e) {
      showToast('复制失败，请手动长按复制');
    }
    document.body.removeChild(ta);
  }

  /* ---------- Navigation & ScrollSpy ---------- */
  var nav = document.getElementById('nav');
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  var backTop = document.getElementById('backTop');
  var progress = document.getElementById('progress');
  var timelineLine = document.getElementById('timelineLine');
  var sections = [].slice.call(document.querySelectorAll('section[id]'));
  var navMap = {};

  if (links) {
    [].slice.call(links.querySelectorAll('a')).forEach(function (a) {
      var href = a.getAttribute('href') || '';
      if (href.charAt(0) === '#') {
        navMap[href.slice(1)] = a;
      }
    });
  }

  function closeMobileNav() {
    if (!nav || !toggle) return;
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var isOpen = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  if (links) {
    links.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') closeMobileNav();
    });
  }

  window.addEventListener('resize', function () {
    if (window.innerWidth > 1120) closeMobileNav();
  });

  document.addEventListener('click', function (e) {
    if (nav && nav.classList.contains('open') && !nav.contains(e.target)) {
      closeMobileNav();
    }
  });

  /* ---------- Reveal & Reliable Counter ---------- */
  var revealTargets = [].slice.call(
    document.querySelectorAll('.reveal, .reveal-left, .reveal-right, .tl-item, .step')
  );
  var statNodes = [].slice.call(document.querySelectorAll('[data-count]'));
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function runCountUp(el) {
    if (!el || el.dataset.done === '1') return;
    var target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    el.dataset.done = '1';
    var suffix = el.dataset.suffix || '';
    var suffixHtml = suffix ? '<b>' + suffix + '</b>' : '';

    if (reducedMotion) {
      el.innerHTML = target.toLocaleString('en-US') + suffixHtml;
      return;
    }

    var start = performance.now();
    var dur = 850;

    function tick(now) {
      var p = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = Math.round(target * eased).toLocaleString('en-US');
      el.innerHTML = val + suffixHtml;
      if (p < 1) {
        requestAnimationFrame(tick);
      } else {
        el.innerHTML = target.toLocaleString('en-US') + suffixHtml;
      }
    }
    requestAnimationFrame(tick);
  }

  function revealInViewport() {
    var vh = window.innerHeight || 900;
    revealTargets.forEach(function (el) {
      if (el.classList.contains('in')) return;
      var rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        el.classList.add('in');
      }
    });
    statNodes.forEach(function (el) {
      if (el.dataset.done === '1') return;
      var rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        runCountUp(el);
      }
    });
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('in');
            if (en.target.hasAttribute('data-count')) {
              runCountUp(en.target);
            }
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -12px 0px' }
    );
    revealTargets.forEach(function (el) { io.observe(el); });
    statNodes.forEach(function (el) { io.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
    statNodes.forEach(runCountUp);
  }

  var ticking = false;
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) {
      progress.style.width = (docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0) + '%';
    }
    if (nav) nav.classList.toggle('scrolled', y > 36);
    if (backTop) backTop.classList.toggle('show', y > 620);

    var cur = '';
    var spyLine = y + window.innerHeight * 0.36;
    sections.forEach(function (sec) {
      if (spyLine >= sec.offsetTop) {
        cur = sec.id;
      }
    });
    if (docH > 0 && y >= docH - 60 && sections.length) {
      cur = sections[sections.length - 1].id;
    }
    Object.keys(navMap).forEach(function (id) {
      var mapped = id === 'quality' && cur === 'partner' ? true : id === cur;
      navMap[id].classList.toggle('active', mapped);
    });

    if (timelineLine && timelineLine.parentElement) {
      var rect = timelineLine.parentElement.getBoundingClientRect();
      var ratio = (window.innerHeight * 0.62 - rect.top) / Math.max(1, rect.height);
      ratio = Math.max(0, Math.min(1, ratio));
      timelineLine.style.height = (ratio * 100).toFixed(1) + '%';
    }

    revealInViewport();
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    function () {
      if (!ticking) {
        requestAnimationFrame(onScroll);
        ticking = true;
      }
    },
    { passive: true }
  );
  onScroll();

  if (backTop) {
    backTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------- 04 Interactive 5-Layer Cutaway ---------- */
  var layerTabs = [].slice.call(document.querySelectorAll('.layer-tab'));
  var svgLayers = [].slice.call(document.querySelectorAll('.svg-layer'));
  var cutawayTitle = document.getElementById('cutawayActiveTitle');
  var cutawayTag = document.getElementById('cutawayActiveTag');

  function selectLayer(layerId) {
    layerTabs.forEach(function (tab) {
      var match = tab.dataset.layer === layerId;
      tab.classList.toggle('active', match);
      tab.setAttribute('aria-selected', String(match));
      if (match) {
        if (cutawayTitle) {
          var noEl = tab.querySelector('.layer-tab-no');
          var t = tab.querySelector('.layer-tab-title');
          var rawTitle = t ? t.textContent.trim() : '';
          var noTxt = noEl ? noEl.textContent.trim() : '';
          cutawayTitle.textContent = noTxt && rawTitle.indexOf(noTxt) === 0
            ? noTxt + ' ' + rawTitle.slice(noTxt.length).trim()
            : rawTitle;
        }
        if (cutawayTag) {
          var tg = tab.querySelector('.layer-tab-tag');
          cutawayTag.textContent = tg ? tg.textContent.trim() : '';
        }
      }
    });
    svgLayers.forEach(function (g) {
      g.classList.toggle('active', g.dataset.layer === layerId);
    });
  }

  layerTabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      selectLayer(tab.dataset.layer);
    });
  });

  svgLayers.forEach(function (g) {
    g.addEventListener('click', function () {
      selectLayer(g.dataset.layer);
    });
  });

  /* ---------- 05 Product Series Filter & Quick Configure ---------- */
  var filterBtns = [].slice.call(document.querySelectorAll('.filter-btn'));
  var productCards = [].slice.call(document.querySelectorAll('.product'));

  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      filterBtns.forEach(function (b) { b.classList.toggle('active', b === btn); });
      productCards.forEach(function (card) {
        var cats = (card.dataset.cats || '').split(',');
        var show = f === 'all' || cats.indexOf(f) > -1;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  /* ---------- 06 Configurator ---------- */
  var customState = {
    size: '1.5 × 2.0 m',
    material: '独立袋装弹簧',
    feel: '软硬适中',
    thickness: '22–25 cm',
    scene: '民宿客房'
  };

  var feelNotes = {
    '偏软包裹': '释压柔和、肩臀贴合感强，适合侧卧及偏好被包裹感的睡眠习惯。',
    '软硬适中': '软硬均衡、受众面广，兼顾腰背承托与表层舒缓，适配多数人群。',
    '偏硬支撑': '直接承托腰脊曲线，减少腰部下陷，适合中老年与习惯硬床人群。'
  };

  var materialNotes = {
    '独立袋装弹簧': '高压缩比独立袋装弹簧点对点承托，透气性强且伴侣翻身互不干扰。',
    '弹簧 + 天然乳胶': '袋装弹簧搭配天然乳胶舒适层，回弹迅速、天然抑菌防螨，适合浅眠与易敏人群。',
    '弹簧 + 记忆棉': '袋装弹簧叠加慢回弹记忆棉，贴合肩胯压力点（怕热者建议选透气针织面料）。',
    '偏硬护脊棕榈混合': '强化支撑结构搭配加固围边，不易塌陷，适合偏硬睡感与长辈卧室。'
  };

  var seriesRec = {
    '家用主卧': 'SERIES 01 · 家用舒适垫',
    '民宿客房': 'SERIES 02 · 民宿工程垫',
    '酒店工程': 'SERIES 03 · 酒店商用垫',
    '家具店陈列': 'SERIES 02 / 03 · 门店配套款',
    '私人定制': 'SERIES 05 · 个性化定制款'
  };

  var sceneTips = {
    '家用主卧': '建议展厅实躺 10–15 分钟，仰卧测腰部贴合、侧卧看脊柱成直线。',
    '民宿客房': '重点强化 360° 围边防坐塌与静音表现，批量尺寸与软硬保持一致。',
    '酒店工程': '支持按房型/星级分段配比软硬度，材料可追溯，便于后续复购补货。',
    '家具店陈列': '源头直供减少中间环节，可按门店展厅床架配套定制专属规格。',
    '私人定制': '支持异形圆角、非标长宽与局部软硬微调，先打样或到店试睡确认。'
  };

  var optionGroups = [].slice.call(document.querySelectorAll('.opts'));

  function setGroupValue(groupName, value) {
    var groupEl = document.querySelector('.opts[data-group="' + groupName + '"]');
    if (!groupEl) return;
    var buttons = [].slice.call(groupEl.querySelectorAll('.opt'));
    buttons.forEach(function (btn) {
      var val = btn.dataset.val || btn.textContent.trim();
      var active = val === value;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    customState[groupName] = value;
  }

  function renderPlan() {
    var titleEl = document.getElementById('resultTitle');
    var descEl = document.getElementById('resultDesc');
    var seriesEl = document.getElementById('rSeries');
    var thickEl = document.getElementById('rThick');
    var layersEl = document.getElementById('rLayers');
    var tipEl = document.getElementById('rTip');
    var tagsEl = document.getElementById('resultTags');

    if (titleEl) {
      titleEl.textContent = customState.size + ' · ' + customState.material;
    }
    if (descEl) {
      if (customState.material === '偏硬护脊棕榈混合' && customState.feel === '偏软包裹') {
        descEl.textContent =
          '偏硬护脊棕榈混合芯体以扎实防塌陷支撑为主；若希望表层兼具柔和包裹感，建议上层叠加 2–3cm 天然乳胶或舒适棉层做「外柔内刚」复合定制。';
      } else {
        descEl.textContent =
          (feelNotes[customState.feel] || '') +
          (materialNotes[customState.material] || '');
      }
    }
    if (seriesEl) {
      var rec = seriesRec[customState.scene] || 'SERIES 01 · 定制系列';
      if (customState.material === '偏硬护脊棕榈混合') rec = 'SERIES 04 · 护脊偏硬垫';
      if (customState.size === '异形非标定制') rec = 'SERIES 05 · 异形定制垫';
      seriesEl.textContent = rec;
    }
    if (thickEl) {
      thickEl.textContent = customState.thickness + '（可按床架与床头高度微调）';
    }
    if (layersEl) {
      var layerMap = {
        '独立袋装弹簧': '透气针织绗缝层 + 高弹缓冲棉 + 高压压缩独立袋装弹簧 + 加固围边',
        '弹簧 + 天然乳胶': '亲肤针织层 + 天然乳胶层 + 高弹海绵缓冲 + 独立袋装弹簧 + 加固围边',
        '弹簧 + 记忆棉': '透气针织层 + 慢回弹记忆棉 + 稳固过渡棉 + 独立袋装弹簧 + 加固围边',
        '偏硬护脊棕榈混合': '耐磨亲肤面料 + 硬质护脊棕榈/高密支撑层 + 强化弹簧/复合芯 + 加固围边'
      };
      layersEl.textContent = layerMap[customState.material] || '';
    }
    if (tipEl) {
      tipEl.textContent = sceneTips[customState.scene] || '';
    }
    if (tagsEl) {
      tagsEl.innerHTML = '';
      [customState.feel, customState.thickness, customState.scene, '核心部件自产'].forEach(function (t) {
        var sp = document.createElement('span');
        sp.textContent = t;
        tagsEl.appendChild(sp);
      });
    }
  }

  function buildPlanSummaryText() {
    var seriesText = (document.getElementById('rSeries') || {}).textContent || '';
    var layersText = (document.getElementById('rLayers') || {}).textContent || '';
    return [
      '【大杰床垫厂 · 定制需求配置单】',
      '• 尺寸规格：' + customState.size,
      '• 核心材质：' + customState.material,
      '• 睡感偏好：' + customState.feel,
      '• 建议厚度：' + customState.thickness,
      '• 使用场景：' + customState.scene,
      '• 推荐系列：' + seriesText,
      '• 结构建议：' + layersText,
      '— 咨询熊施为厂长：187 7488 5813（湖南衡阳源头工厂直供）'
    ].join('\n');
  }

  optionGroups.forEach(function (group) {
    group.addEventListener('click', function (e) {
      var btn = e.target.closest('.opt');
      if (!btn) return;
      var val = btn.dataset.val || btn.textContent.trim();
      setGroupValue(group.dataset.group, val);
      renderPlan();
    });
  });

  [].slice.call(document.querySelectorAll('.p-action')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.dataset.size) setGroupValue('size', btn.dataset.size);
      if (btn.dataset.material) setGroupValue('material', btn.dataset.material);
      if (btn.dataset.feel) setGroupValue('feel', btn.dataset.feel);
      if (btn.dataset.thickness) setGroupValue('thickness', btn.dataset.thickness);
      if (btn.dataset.scene) setGroupValue('scene', btn.dataset.scene);
      renderPlan();
      var customEl = document.getElementById('custom');
      if (customEl) customEl.scrollIntoView({ behavior: 'smooth' });
      showToast('已为您带入「' + (btn.dataset.name || '所选系列') + '」推荐配置');
    });
  });

  renderPlan();

  var copyPlanBtn = document.getElementById('copyPlanBtn');
  if (copyPlanBtn) {
    copyPlanBtn.addEventListener('click', function () {
      copyText(buildPlanSummaryText(), '定制配置单已复制，可直接发给熊厂长微信');
    });
  }

  /* ---------- FAQ Accordion ---------- */
  [].slice.call(document.querySelectorAll('.faq-q')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.closest('.faq-item');
      if (!item) return;
      var willOpen = !item.classList.contains('open');
      item.classList.toggle('open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  });

  /* ---------- Copy Actions & Modals ---------- */
  [].slice.call(document.querySelectorAll('[data-copy]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      copyText(btn.dataset.copy, btn.dataset.copyMsg || '已复制');
    });
  });

  var shareModal = document.getElementById('shareModal');
  var consultModal = document.getElementById('consultModal');
  var consultSummaryEl = document.getElementById('consultSummary');

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeAllModals() {
    [shareModal, consultModal].forEach(function (m) {
      if (m) m.classList.remove('open');
    });
    document.body.style.overflow = '';
  }

  [].slice.call(document.querySelectorAll('[data-open-share]')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      openModal(shareModal);
    });
  });

  var consultBtn = document.getElementById('consultPlanBtn');
  if (consultBtn) {
    consultBtn.addEventListener('click', function () {
      if (consultSummaryEl) consultSummaryEl.textContent = buildPlanSummaryText();
      openModal(consultModal);
    });
  }

  var copyModalPlanBtn = document.getElementById('copyModalPlanBtn');
  if (copyModalPlanBtn) {
    copyModalPlanBtn.addEventListener('click', function () {
      copyText(buildPlanSummaryText(), '已复制定制需求单，可发微信或电话沟通');
    });
  }

  [].slice.call(document.querySelectorAll('.partner-cta')).forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (btn.dataset.scene) {
        setGroupValue('scene', btn.dataset.scene);
        renderPlan();
      }
      if (consultSummaryEl) {
        consultSummaryEl.textContent = buildPlanSummaryText();
      }
      openModal(consultModal);
    });
  });

  [].slice.call(document.querySelectorAll('[data-close-modal]')).forEach(function (btn) {
    btn.addEventListener('click', closeAllModals);
  });

  [shareModal, consultModal].forEach(function (modal) {
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeAllModals();
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeMobileNav();
      closeAllModals();
    }
  });
})();
