// Custom dropdown for <select class="order-form__select"> in the site style.
// Follows the WAI-ARIA "select-only combobox" pattern: the combobox keeps focus,
// options are highlighted via aria-activedescendant.
//
// The native <select> stays in the form (visually hidden): it holds the value, takes part
// in FormData, reset and validation, and receives "change" events as before.
// Option extras: data-label (short title), data-meta (right-hand text), data-image (thumbnail).
// Loaded with defer after the page scripts that fill the selects (order.js).
(function () {
  'use strict';

  let uid = 0;

  function enhance(select) {
    uid += 1;
    const id = select.id || `select-${uid}`;
    const label = select.id ? document.querySelector(`label[for="${select.id}"]`) : null;
    if (label && !label.id) label.id = `${id}-label`;

    const wrapper = document.createElement('div');
    wrapper.className = 'select';
    if (select.closest('.catalog-toolbar')) wrapper.classList.add('select--inline');

    const combo = document.createElement('div');
    combo.className = 'select__combo order-form__select';
    combo.id = `${id}-combo`;
    combo.tabIndex = 0;
    combo.setAttribute('role', 'combobox');
    combo.setAttribute('aria-haspopup', 'listbox');
    combo.setAttribute('aria-expanded', 'false');
    combo.setAttribute('aria-controls', `${id}-listbox`);
    if (label) combo.setAttribute('aria-labelledby', label.id);
    if (select.required) combo.setAttribute('aria-required', 'true');

    const valueBox = document.createElement('span');
    valueBox.className = 'select__value';
    combo.append(valueBox);

    const listbox = document.createElement('ul');
    listbox.className = 'select__listbox';
    listbox.id = `${id}-listbox`;
    listbox.tabIndex = -1;
    listbox.setAttribute('role', 'listbox');
    if (label) listbox.setAttribute('aria-labelledby', label.id);
    listbox.hidden = true;

    select.classList.add('select__native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');
    select.before(wrapper);
    wrapper.append(select, combo, listbox);

    let options = [];
    let active = -1;
    let typed = '';
    let typedTimer = 0;

    function optionContent(option, target) {
      if (option.dataset.image) {
        const img = document.createElement('img');
        img.className = 'select__thumb';
        img.src = option.dataset.image;
        img.alt = '';
        img.width = 48;
        img.height = 30;
        img.loading = 'lazy';
        target.append(img);
      }
      const text = document.createElement('span');
      text.className = 'select__text';
      text.textContent = option.dataset.label || option.textContent;
      target.append(text);
      if (option.dataset.meta) {
        const meta = document.createElement('span');
        meta.className = 'select__meta';
        meta.textContent = option.dataset.meta;
        target.append(meta);
      }
    }

    function build() {
      listbox.replaceChildren();
      options = [];
      let index = 0;

      const addOption = (option, parent) => {
        const li = document.createElement('li');
        li.className = 'select__option';
        li.id = `${id}-option-${index}`;
        li.setAttribute('role', 'option');
        li.dataset.index = String(index);
        if (option.disabled) li.setAttribute('aria-disabled', 'true');
        if (!option.value) li.classList.add('select__option--placeholder');
        const check = document.createElement('span');
        check.className = 'ico ico-check select__check';
        check.setAttribute('aria-hidden', 'true');
        li.append(check);
        optionContent(option, li);
        parent.append(li);
        options.push({ option, li });
        index += 1;
      };

      Array.from(select.children).forEach((child, groupIndex) => {
        if (child.tagName === 'OPTGROUP') {
          const group = document.createElement('li');
          group.className = 'select__group';
          group.setAttribute('role', 'group');
          const groupLabel = document.createElement('span');
          groupLabel.className = 'select__group-label';
          groupLabel.id = `${id}-group-${groupIndex}`;
          groupLabel.textContent = child.label;
          group.setAttribute('aria-labelledby', groupLabel.id);
          const inner = document.createElement('ul');
          inner.setAttribute('role', 'none');
          group.append(groupLabel, inner);
          Array.from(child.children).forEach((option) => addOption(option, inner));
          listbox.append(group);
        } else if (child.tagName === 'OPTION') {
          addOption(child, listbox);
        }
      });
      sync();
    }

    // Reflect the native select state (value, invalid, disabled) on the custom control
    function sync() {
      const current = select.selectedIndex;
      options.forEach(({ li }, index) => li.setAttribute('aria-selected', String(index === current)));
      valueBox.replaceChildren();
      const selected = options[current];
      if (selected) optionContent(selected.option, valueBox);
      wrapper.classList.toggle('select--placeholder', !select.value);
      ['aria-invalid', 'aria-describedby'].forEach((name) => {
        if (select.hasAttribute(name)) combo.setAttribute(name, select.getAttribute(name));
        else combo.removeAttribute(name);
      });
      combo.setAttribute('aria-disabled', String(select.disabled));
    }

    function isEnabled(index) {
      return options[index] && !options[index].option.disabled;
    }

    function setActive(index, scroll = true) {
      if (active >= 0 && options[active]) options[active].li.classList.remove('is-active');
      active = index;
      if (active < 0 || !options[active]) {
        combo.removeAttribute('aria-activedescendant');
        return;
      }
      const { li } = options[active];
      li.classList.add('is-active');
      combo.setAttribute('aria-activedescendant', li.id);
      if (scroll) li.scrollIntoView({ block: 'nearest' });
    }

    function step(from, delta) {
      let index = from;
      for (let i = 0; i < options.length; i += 1) {
        index += delta;
        if (index < 0 || index >= options.length) return from;
        if (isEnabled(index)) return index;
      }
      return from;
    }

    function open() {
      if (!listbox.hidden || select.disabled) return;
      listbox.hidden = false;
      combo.setAttribute('aria-expanded', 'true');
      wrapper.classList.add('is-open');
      // Open upwards when there is no room below; inside a <dialog> its own box is the limit
      const box = combo.getBoundingClientRect();
      const frame = combo.closest('dialog')?.getBoundingClientRect() || { top: 0, bottom: window.innerHeight };
      const below = frame.bottom - box.bottom - 12;
      const above = box.top - frame.top - 12;
      const needed = Math.min(listbox.scrollHeight, 320);
      const up = below < needed && above > below;
      wrapper.classList.toggle('select--up', up);
      listbox.style.maxHeight = `${Math.max(160, Math.min(320, up ? above : below))}px`;
      setActive(isEnabled(select.selectedIndex) ? select.selectedIndex : step(-1, 1));
    }

    function close() {
      if (listbox.hidden) return;
      listbox.hidden = true;
      combo.setAttribute('aria-expanded', 'false');
      wrapper.classList.remove('is-open', 'select--up');
      setActive(-1);
    }

    function choose(index) {
      if (!isEnabled(index)) return;
      const changed = select.selectedIndex !== index;
      select.selectedIndex = index;
      sync();
      if (changed) {
        select.dispatchEvent(new Event('input', { bubbles: true }));
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    // Type-ahead: typing letters jumps to the first matching option, as in a native select
    function typeAhead(char) {
      clearTimeout(typedTimer);
      typed += char.toLowerCase();
      typedTimer = setTimeout(() => { typed = ''; }, 600);
      const start = listbox.hidden ? select.selectedIndex : active;
      const order = options.map((_, i) => (start + 1 + i) % options.length);
      const match = order.find((i) => isEnabled(i) && options[i].li.textContent.trim().toLowerCase().startsWith(typed));
      if (match === undefined) return;
      if (listbox.hidden) choose(match);
      else setActive(match);
    }

    combo.addEventListener('click', () => (listbox.hidden ? open() : close()));

    combo.addEventListener('keydown', (event) => {
      const isOpen = !listbox.hidden;
      switch (event.key) {
        case 'ArrowDown':
        case 'ArrowUp': {
          event.preventDefault();
          if (!isOpen) { open(); return; }
          if (event.altKey) { choose(active); close(); return; }
          setActive(step(active, event.key === 'ArrowDown' ? 1 : -1));
          return;
        }
        case 'Home':
        case 'End':
          if (!isOpen) open();
          event.preventDefault();
          setActive(event.key === 'Home' ? step(-1, 1) : step(options.length, -1));
          return;
        case 'PageDown':
        case 'PageUp':
          if (!isOpen) return;
          event.preventDefault();
          for (let i = 0; i < 10; i += 1) setActive(step(active, event.key === 'PageDown' ? 1 : -1), false);
          setActive(active);
          return;
        case 'Enter':
        case ' ':
          if (event.key === ' ' && typed) { typeAhead(' '); event.preventDefault(); return; }
          event.preventDefault();
          if (isOpen) { choose(active); close(); } else { open(); }
          return;
        case 'Escape':
          if (isOpen) {
            event.preventDefault();
            event.stopPropagation(); // do not close the surrounding <dialog>
            close();
          }
          return;
        case 'Tab':
          if (isOpen) { choose(active); close(); }
          return;
        default:
          if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            event.preventDefault();
            event.stopPropagation(); // letters must not trigger the site hotkeys
            typeAhead(event.key);
          }
      }
    });

    combo.addEventListener('blur', (event) => {
      if (!wrapper.contains(event.relatedTarget)) close();
    });

    // mousedown keeps focus on the combobox; click picks the option
    listbox.addEventListener('mousedown', (event) => event.preventDefault());
    listbox.addEventListener('click', (event) => {
      const li = event.target.closest('.select__option');
      if (!li || li.getAttribute('aria-disabled') === 'true') return;
      choose(Number(li.dataset.index));
      close();
      combo.focus();
    });
    listbox.addEventListener('mousemove', (event) => {
      const li = event.target.closest('.select__option');
      if (li && li.getAttribute('aria-disabled') !== 'true' && Number(li.dataset.index) !== active) {
        setActive(Number(li.dataset.index), false);
      }
    });

    document.addEventListener('pointerdown', (event) => {
      if (!wrapper.contains(event.target)) close();
    });

    // Validation and labels focus the native select: move focus to the visible control
    select.addEventListener('focus', () => combo.focus());
    label?.addEventListener('click', (event) => {
      event.preventDefault();
      combo.focus();
    });

    // Keep in sync with changes made by other scripts and by form reset
    select.addEventListener('change', sync);
    select.form?.addEventListener('reset', () => setTimeout(sync, 0));
    new MutationObserver(build).observe(select, { childList: true, subtree: true });
    new MutationObserver(sync).observe(select, { attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby', 'disabled'] });

    build();
  }

  document.querySelectorAll('select.order-form__select').forEach(enhance);
})();
