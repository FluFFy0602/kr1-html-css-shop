// Date picker in the site style for <input type="date" class="order-form__input">.
// Follows the WAI-ARIA "Date Picker Dialog" pattern: a text field in the Russian
// format дд.мм.гггг plus a calendar button that opens a dialog with a date grid.
//
// The native date input stays in the form (visually hidden) and keeps the value in
// ISO format (yyyy-mm-dd): FormData, reset and validation (min) work as before.
// Loaded with defer after main.js (main.js sets the min date).
(function () {
  'use strict';

  const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MONTHS_GENITIVE = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const WEEKDAYS = [['Пн', 'понедельник'], ['Вт', 'вторник'], ['Ср', 'среда'], ['Чт', 'четверг'], ['Пт', 'пятница'], ['Сб', 'суббота'], ['Вс', 'воскресенье']];

  const pad = (n) => String(n).padStart(2, '0');
  const toISO = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const toRu = (date) => `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
  const sameDay = (a, b) => !!a && !!b && toISO(a) === toISO(b);

  function fromISO(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
    return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null;
  }

  // "02.12.2026" → Date; impossible dates such as 31.02 are rejected
  function fromRu(value) {
    const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
    if (!match) return null;
    const date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
    return date.getDate() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 ? date : null;
  }

  // Digits only, dots are inserted automatically: 02122026 → 02.12.2026
  function maskRu(value) {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join('.');
  }

  function longLabel(date) {
    const weekday = WEEKDAYS[(date.getDay() + 6) % 7][1];
    return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]} ${date.getFullYear()}, ${weekday}`;
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function iconNode(name) {
    const el = node('span', `ico ico-${name}`);
    el.setAttribute('aria-hidden', 'true');
    return el;
  }

  function enhance(native) {
    const id = native.id;
    const label = document.querySelector(`label[for="${id}"]`);

    const wrapper = node('div', 'datepicker');
    const field = node('div', 'datepicker__field');

    const text = node('input', 'order-form__input datepicker__input');
    text.type = 'text';
    text.dataset.field = id; // main.js validates the native input behind this proxy
    text.inputMode = 'numeric';
    text.autocomplete = 'off';
    text.placeholder = 'дд.мм.гггг';
    text.maxLength = 10;
    if (label) {
      if (!label.id) label.id = `${id}-label`;
      text.setAttribute('aria-labelledby', label.id);
    }

    const toggle = node('button', 'datepicker__toggle');
    toggle.type = 'button';
    toggle.setAttribute('aria-label', 'Выбрать дату в календаре');
    toggle.setAttribute('aria-haspopup', 'dialog');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.append(iconNode('calendar'));

    const popup = node('div', 'datepicker__popup');
    popup.id = `${id}-calendar`;
    popup.setAttribute('role', 'dialog');
    popup.setAttribute('aria-modal', 'false');
    popup.hidden = true;
    toggle.setAttribute('aria-controls', popup.id);

    const head = node('div', 'datepicker__head');
    const prev = node('button', 'datepicker__nav');
    prev.type = 'button';
    prev.setAttribute('aria-label', 'Предыдущий месяц');
    prev.append(iconNode('chevron-left'));
    const title = node('h2', 'datepicker__title');
    title.id = `${id}-calendar-title`;
    title.setAttribute('aria-live', 'polite');
    const next = node('button', 'datepicker__nav');
    next.type = 'button';
    next.setAttribute('aria-label', 'Следующий месяц');
    next.append(iconNode('chevron-right'));
    head.append(prev, title, next);
    popup.setAttribute('aria-labelledby', title.id);

    const grid = node('table', 'datepicker__grid');
    grid.setAttribute('role', 'grid');
    grid.setAttribute('aria-labelledby', title.id);
    const headRow = node('tr');
    WEEKDAYS.forEach(([short, full], index) => {
      const th = node('th', index > 4 ? 'datepicker__weekday datepicker__weekday--weekend' : 'datepicker__weekday', short);
      th.scope = 'col';
      th.abbr = full;
      headRow.append(th);
    });
    const thead = node('thead');
    thead.append(headRow);
    const tbody = node('tbody');
    grid.append(thead, tbody);

    const foot = node('div', 'datepicker__foot');
    const todayButton = node('button', 'datepicker__action', 'Сегодня');
    todayButton.type = 'button';
    const clearButton = node('button', 'datepicker__action', 'Очистить');
    clearButton.type = 'button';
    foot.append(todayButton, clearButton);

    popup.append(head, grid, foot);
    field.append(text, toggle);

    native.classList.add('datepicker__native');
    native.tabIndex = -1;
    native.setAttribute('aria-hidden', 'true');
    native.before(wrapper);
    wrapper.append(native, field, popup);

    let view = new Date(); // first day of the shown month
    let focused = null; // the day that has tabindex=0 in the grid

    const minDate = () => fromISO(native.min);
    const isBeforeMin = (date) => {
      const min = minDate();
      return !!min && toISO(date) < toISO(min);
    };

    function setNative(date) {
      const value = date ? toISO(date) : '';
      if (native.value === value) return;
      native.value = value;
      native.dispatchEvent(new Event('input', { bubbles: true }));
      native.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Native → text field: value and validation state
    function sync() {
      const date = fromISO(native.value);
      if (date) text.value = toRu(date);
      else if (!native.validity.customError) text.value = '';
      ['aria-invalid', 'aria-describedby'].forEach((name) => {
        if (native.hasAttribute(name)) text.setAttribute(name, native.getAttribute(name));
        else text.removeAttribute(name);
      });
    }

    function renderGrid() {
      title.textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
      const selected = fromISO(native.value);
      const today = new Date();
      const start = new Date(view.getFullYear(), view.getMonth(), 1);
      start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // back to Monday
      const min = minDate();
      prev.disabled = !!min && new Date(view.getFullYear(), view.getMonth(), 0) < min;

      tbody.replaceChildren();
      for (let week = 0; week < 6; week += 1) {
        const row = node('tr');
        for (let day = 0; day < 7; day += 1) {
          const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + week * 7 + day);
          const cell = node('td');
          const button = node('button', 'datepicker__day', String(date.getDate()));
          button.type = 'button';
          button.tabIndex = sameDay(date, focused) ? 0 : -1;
          button.dataset.date = toISO(date);
          button.setAttribute('aria-label', longLabel(date));
          if (date.getMonth() !== view.getMonth()) button.classList.add('is-outside');
          if (day > 4) button.classList.add('is-weekend');
          if (sameDay(date, today)) {
            button.classList.add('is-today');
            button.setAttribute('aria-current', 'date');
          }
          if (sameDay(date, selected)) {
            button.classList.add('is-selected');
            cell.setAttribute('aria-selected', 'true');
          }
          if (isBeforeMin(date)) {
            button.setAttribute('aria-disabled', 'true');
          }
          cell.append(button);
          row.append(cell);
        }
        tbody.append(row);
      }
    }

    // Re-rendering removes the focused day button; this flag stops focusout from closing the calendar
    let rerendering = false;

    function focusDay(date) {
      focused = date;
      if (date.getMonth() !== view.getMonth() || date.getFullYear() !== view.getFullYear()) {
        view = new Date(date.getFullYear(), date.getMonth(), 1);
      }
      rerendering = true;
      renderGrid();
      tbody.querySelector(`[data-date="${toISO(date)}"]`)?.focus();
      rerendering = false;
    }

    function open() {
      if (!popup.hidden) return;
      const selected = fromISO(native.value);
      const min = minDate();
      let start = selected || new Date();
      if (min && toISO(start) < toISO(min)) start = min;
      // Render first so the popup has its real height when choosing the direction
      focused = start;
      view = new Date(start.getFullYear(), start.getMonth(), 1);
      renderGrid();
      popup.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      wrapper.classList.add('is-open');

      // Open upwards when there is no room below; inside a <dialog> its own box is the limit
      const box = field.getBoundingClientRect();
      const frame = wrapper.closest('dialog')?.getBoundingClientRect() || { top: 0, bottom: window.innerHeight };
      const below = frame.bottom - box.bottom;
      wrapper.classList.toggle('datepicker--up', below < popup.offsetHeight + 16 && box.top - frame.top > below);

      focusDay(start);
    }

    function close(restoreFocus = true) {
      if (popup.hidden) return;
      popup.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      wrapper.classList.remove('is-open', 'datepicker--up');
      if (restoreFocus) toggle.focus();
    }

    function choose(date) {
      if (isBeforeMin(date)) return;
      native.setCustomValidity('');
      setNative(date);
      sync();
      close(false);
      text.focus();
    }

    function shiftMonths(date, months) {
      const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
      const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      target.setDate(Math.min(date.getDate(), lastDay));
      return target;
    }

    // ---- Text field: mask and parsing ----
    text.addEventListener('input', () => {
      const atEnd = text.selectionStart === text.value.length;
      const masked = maskRu(text.value);
      if (masked !== text.value && atEnd) text.value = masked;
    });

    text.addEventListener('change', () => {
      const value = text.value.trim();
      if (!value) {
        native.setCustomValidity('');
        setNative(null);
      } else {
        const date = fromRu(maskRu(value));
        if (date) {
          native.setCustomValidity('');
          setNative(date);
        } else {
          // Keep what the user typed, drop the old value and report the format error on submit
          native.setCustomValidity('Введите дату в формате дд.мм.гггг, например 15.12.2026.');
          native.value = '';
          native.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      sync();
    });

    text.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' && event.altKey) {
        event.preventDefault();
        open();
      }
    });

    // ---- Calendar ----
    toggle.addEventListener('click', () => (popup.hidden ? open() : close()));
    prev.addEventListener('click', () => {
      view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
      focused = shiftMonths(focused, -1);
      renderGrid();
    });
    next.addEventListener('click', () => {
      view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      focused = shiftMonths(focused, 1);
      renderGrid();
    });
    todayButton.addEventListener('click', () => choose(new Date()));
    clearButton.addEventListener('click', () => {
      native.setCustomValidity('');
      setNative(null);
      sync();
      close(false);
      text.focus();
    });

    tbody.addEventListener('click', (event) => {
      const button = event.target.closest('.datepicker__day');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      choose(fromISO(button.dataset.date));
    });

    tbody.addEventListener('keydown', (event) => {
      const button = event.target.closest('.datepicker__day');
      if (!button) return;
      const current = fromISO(button.dataset.date);
      const weekday = (current.getDay() + 6) % 7;
      const moves = {
        ArrowLeft: () => new Date(current.getFullYear(), current.getMonth(), current.getDate() - 1),
        ArrowRight: () => new Date(current.getFullYear(), current.getMonth(), current.getDate() + 1),
        ArrowUp: () => new Date(current.getFullYear(), current.getMonth(), current.getDate() - 7),
        ArrowDown: () => new Date(current.getFullYear(), current.getMonth(), current.getDate() + 7),
        Home: () => new Date(current.getFullYear(), current.getMonth(), current.getDate() - weekday),
        End: () => new Date(current.getFullYear(), current.getMonth(), current.getDate() + 6 - weekday),
        PageUp: () => shiftMonths(current, event.shiftKey ? -12 : -1),
        PageDown: () => shiftMonths(current, event.shiftKey ? 12 : 1),
      };
      if (moves[event.key]) {
        event.preventDefault();
        focusDay(moves[event.key]());
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        choose(current);
      }
    });

    // Esc closes the calendar but not the surrounding <dialog>
    popup.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    });

    wrapper.addEventListener('focusout', (event) => {
      if (!rerendering && !popup.hidden && !wrapper.contains(event.relatedTarget)) close(false);
    });
    document.addEventListener('pointerdown', (event) => {
      if (!wrapper.contains(event.target)) close(false);
    });

    // Validation and labels focus the native input: move focus to the text field
    native.addEventListener('focus', () => text.focus());
    label?.addEventListener('click', (event) => {
      event.preventDefault();
      text.focus();
    });

    native.form?.addEventListener('reset', () => setTimeout(() => {
      native.setCustomValidity('');
      sync();
    }, 0));
    new MutationObserver(sync).observe(native, { attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby'] });

    sync();
  }

  document.querySelectorAll('input[type="date"].order-form__input').forEach(enhance);
})();
