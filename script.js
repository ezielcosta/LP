// script.js — interactivity for menu, search suggestions, tabs and cookie banner

(function () {
  // Menu toggle
  const toggle = document.getElementById('navbar-toggle');
  const headerNav = document.querySelector('.header-nav');
  toggle && toggle.addEventListener('click', function () {
    const opened = document.body.classList.toggle('nav-opened');
    toggle.setAttribute('aria-expanded', opened);
    if (headerNav) headerNav.style.display = opened ? 'block' : '';
  });

  // Simple autocomplete suggestions
  const suggestionsEl = document.getElementById('suggestions');
  const input = document.getElementById('search-input');
  const samplePlaces = [
    'Centro', 'Jardim América', 'Vila Nova', 'Condomínio Jardim das Flores', 'Bairro Alto', 'Praia Grande', 'Alphaville'
  ];
  let currentSuggestion = -1;

  function showSuggestions(filtered) {
    suggestionsEl.innerHTML = '';
    if (!filtered.length) { suggestionsEl.style.display = 'none'; suggestionsEl.setAttribute('aria-hidden','true'); return; }
    filtered.forEach((s, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('role', 'option');
      const id = 'suggestion-' + idx;
      btn.id = id;
      btn.setAttribute('aria-selected', 'false');
      btn.textContent = s;
      btn.addEventListener('click', function () { input.value = s; suggestionsEl.style.display = 'none'; suggestionsEl.setAttribute('aria-hidden','true'); input.removeAttribute('aria-activedescendant'); input.focus(); });
      suggestionsEl.appendChild(btn);
    });
    suggestionsEl.style.display = 'block';
    suggestionsEl.setAttribute('aria-hidden','false');
    currentSuggestion = -1;
  }

  input && input.addEventListener('input', function (e) {
    const v = (e.target.value || '').trim().toLowerCase();
    if (!v) return showSuggestions([]);
    const filtered = samplePlaces.filter(p => p.toLowerCase().includes(v));
    showSuggestions(filtered);
  });

  // Keyboard navigation for suggestions
  input && input.addEventListener('keydown', function (e) {
    const items = suggestionsEl ? Array.from(suggestionsEl.querySelectorAll('button')) : [];
    if (!items.length) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      currentSuggestion = Math.min(currentSuggestion + 1, items.length - 1);
      items.forEach((it, idx) => { it.classList.toggle('suggestion-active', idx === currentSuggestion); it.setAttribute('aria-selected', String(idx === currentSuggestion)); });
      const active = items[currentSuggestion];
      input.setAttribute('aria-activedescendant', active.id);
      active.scrollIntoView({block: 'nearest'});
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      currentSuggestion = Math.max(currentSuggestion - 1, 0);
      items.forEach((it, idx) => { it.classList.toggle('suggestion-active', idx === currentSuggestion); it.setAttribute('aria-selected', String(idx === currentSuggestion)); });
      const activeUp = items[currentSuggestion];
      input.setAttribute('aria-activedescendant', activeUp.id);
      activeUp.scrollIntoView({block: 'nearest'});
    } else if (e.key === 'Enter') {
      if (currentSuggestion >= 0) {
        e.preventDefault();
        items[currentSuggestion].click();
      }
    } else if (e.key === 'Escape') {
      suggestionsEl.style.display = 'none';
      suggestionsEl.setAttribute('aria-hidden','true');
      input.removeAttribute('aria-activedescendant');
    }
  });

  document.addEventListener('click', function (e) {
    if (!suggestionsEl) return;
    if (!suggestionsEl.contains(e.target) && e.target !== input) {
      suggestionsEl.style.display = 'none';
    }
  });

  // Chips quick search
  document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', function () {
    const val = this.textContent.replace('Código:','').trim();
    if (input) input.value = val;
    document.getElementById('btn-encontrar').focus();
  }));

  // Tabs (click + keyboard accessibility)
  const tabs = Array.from(document.querySelectorAll('.tab'));
  const panels = Array.from(document.querySelectorAll('.tab-panel'));
  function activateTab(tab) {
    tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected','false'); t.setAttribute('tabindex','-1'); });
    panels.forEach(p => { p.classList.remove('active'); p.setAttribute('aria-hidden','true'); p.setAttribute('tabindex','-1'); });
    tab.classList.add('active');
    tab.setAttribute('aria-selected','true');
    tab.setAttribute('tabindex','0');
    const panel = document.getElementById(tab.dataset.target);
    if (panel) { panel.classList.add('active'); panel.setAttribute('aria-hidden','false'); panel.setAttribute('tabindex','0'); }
  }
  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', function () { activateTab(this); });
    tab.addEventListener('keydown', function (e) {
      let newIndex;
      if (e.key === 'ArrowRight') newIndex = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') newIndex = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') newIndex = 0;
      else if (e.key === 'End') newIndex = tabs.length - 1;
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activateTab(this); return; }
      if (newIndex !== undefined) {
        e.preventDefault();
        tabs[newIndex].focus();
      }
    });
  });
  // ensure initial ARIA/tabindex states reflect the active tab
  if (tabs.length) {
    const initial = tabs.find(t => t.classList.contains('active')) || tabs[0];
    activateTab(initial);
  }

  // Modal: wire "Ver detalhes" buttons to open modal with card data
  const modal = document.getElementById('property-modal');
  const modalImage = document.getElementById('modal-image');
  const modalTitle = document.getElementById('modal-title');
  const modalLocation = document.getElementById('modal-location');
  const modalPrice = document.getElementById('modal-price');
  const modalDesc = document.getElementById('modal-desc');
  const modalCTA = document.getElementById('modal-cta');
  const modalAnnouncer = document.getElementById('modal-announcer');
  const mainContent = document.querySelector('main');
  let previousActive = null;
  let trapHandler = null;

  function openModalFromCard(card) {
    if (!modal || !card) return;
    const img = card.querySelector('img');
    const title = card.querySelector('h3');
    const loc = card.querySelector('.muted');
    const price = card.querySelector('.price');
    modalImage.src = img ? img.src : '';
    modalImage.alt = img ? img.alt : '';
    modalTitle.textContent = title ? title.textContent : '';
    modalLocation.textContent = loc ? loc.textContent : '';
    modalPrice.textContent = price ? price.textContent : '';
    modalDesc.textContent = card.dataset.desc || 'Descrição breve do imóvel.';
    // if card provides a contact link, wire modal CTA
    if (card.dataset && card.dataset.link) {
      modalCTA.href = card.dataset.link;
      modalCTA.setAttribute('target', '_blank');
    } else {
      modalCTA.removeAttribute('href');
      modalCTA.removeAttribute('target');
    }
    // announce and trap focus
    if (modalAnnouncer) modalAnnouncer.textContent = 'Abrindo detalhes: ' + (title ? title.textContent : 'imóvel');
    previousActive = document.activeElement;
    if (mainContent) mainContent.setAttribute('aria-hidden', 'true');
    modal.setAttribute('aria-hidden', 'false');
    modal.setAttribute('aria-modal', 'true');
    document.body.classList.add('modal-open');
    const focusable = modal.querySelectorAll('a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])');
    const focusables = Array.from(focusable).filter(el => el.offsetParent !== null);
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const closeBtn = modal.querySelector('.modal-close');
    (closeBtn || first) && (closeBtn || first).focus();
    // trap tab inside modal
    trapHandler = function (e) {
      if (e.key !== 'Tab') return;
      if (focusables.length === 0) { e.preventDefault(); return; }
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', trapHandler);
  }

  function closeModal() {
    if (!modal) return;
    modal.setAttribute('aria-hidden', 'true');
    modal.removeAttribute('aria-modal');
    document.body.classList.remove('modal-open');
    if (mainContent) mainContent.removeAttribute('aria-hidden');
    if (trapHandler) document.removeEventListener('keydown', trapHandler);
    trapHandler = null;
    if (modalAnnouncer) modalAnnouncer.textContent = 'Fechando diálogo';
    // restore focus
    try { previousActive && previousActive.focus(); } catch (err) {}
  }

  document.querySelectorAll('.card .card-cta a, .card .card-cta button').forEach(btn => {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      const card = this.closest('.card');
      openModalFromCard(card);
    });
  });

  // Close handlers
  modal && modal.addEventListener('click', function (e) {
    if (e.target && e.target.dataset && e.target.dataset.close) closeModal();
  });
  const modalClose = modal && modal.querySelector('.modal-close');
  modalClose && modalClose.addEventListener('click', closeModal);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  // Filters button (placeholder for modal / panel)
  const btnFiltros = document.getElementById('btn-filtros');
  btnFiltros && btnFiltros.addEventListener('click', function () {
    alert('Abrir filtros avançados — (implemente o painel de filtros aqui)');
  });

  // Form submit — prevent default and simulate search
  const form = document.getElementById('search-form');
  form && form.addEventListener('submit', function (e) {
    e.preventDefault();
    // scroll to results
    const imoveis = document.getElementById('imoveis');
    imoveis && imoveis.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Cookie banner
  const cookieBanner = document.getElementById('cookie-banner');
  const cookieAccept = document.getElementById('cookie-accept');
  const cookieDecline = document.getElementById('cookie-decline');
  const COOKIE_KEY = 'deise_cookie_accepted_v1';

  function hideCookie() { cookieBanner && (cookieBanner.style.display = 'none'); }
  function showCookie() { cookieBanner && (cookieBanner.style.display = 'flex'); }

  if (!localStorage.getItem(COOKIE_KEY)) {
    showCookie();
  } else {
    hideCookie();
  }

  cookieAccept && cookieAccept.addEventListener('click', function () {
    localStorage.setItem(COOKIE_KEY, 'true');
    hideCookie();
  });
  cookieDecline && cookieDecline.addEventListener('click', function () {
    localStorage.setItem(COOKIE_KEY, 'false');
    hideCookie();
  });

})();
