/* «Уютная Сказка» — интерактив лендинга */
(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const esc = (str) => String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  /* ---------- Шапка и мобильное меню ---------- */

  const header = $('#header');
  const burger = $('#burger');
  const nav = $('#nav');
  const sticky = $('#sticky-cta');
  let menuOpen = false;

  const setMenu = (open) => {
    menuOpen = open;
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('is-open', open);
    header.classList.toggle('menu-open', open);
    document.body.classList.toggle('menu-open', open);
  };

  if (burger) {
    burger.addEventListener('click', () => setMenu(!menuOpen));
  }

  $$('a', nav).forEach((link) => {
    link.addEventListener('click', () => {
      if (menuOpen) setMenu(false);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuOpen) setMenu(false);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024 && menuOpen) setMenu(false);
  });

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 40);
    if (sticky) {
      const booking = $('#booking');
      const bookingRect = booking ? booking.getBoundingClientRect() : null;
      const bookingInView = bookingRect && bookingRect.top < window.innerHeight - 80 && bookingRect.bottom > 0;
      sticky.classList.toggle('is-visible', y > 680 && !bookingInView);
    }
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Работа с датами ---------- */

  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromISO = (s) => {
    if (!s) return null;
    const [y, m, d] = s.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const addDays = (d, n) => {
    const copy = new Date(d);
    copy.setDate(copy.getDate() + n);
    return copy;
  };
  const nightsBetween = (a, b) => {
    const from = fromISO(a);
    const to = fromISO(b);
    if (!from || !to) return 0;
    return Math.round((to - from) / 86400000);
  };
  const money = (n) => new Intl.NumberFormat('ru-RU').format(n) + ' ₽';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayISO = iso(today);

  $$('input[type="date"]').forEach((input) => {
    input.min = todayISO;
  });

  const daysToFriday = (5 - today.getDay() + 7) % 7;

  const updateHint = (form) => {
    const hint = $('[data-nights-hint]', form);
    if (!hint) return;

    const checkin = form.elements.checkin ? form.elements.checkin.value : '';
    const checkout = form.elements.checkout ? form.elements.checkout.value : '';
    const nights = nightsBetween(checkin, checkout);
    const priceSelect = $('[data-price-select]', form);

    hint.classList.remove('is-offer');

    if (nights > 0) {
      const price = priceSelect ? Number(priceSelect.selectedOptions[0]?.dataset.price || 0) : 0;

      if (price > 0) {
        const total = price * nights;
        const discounted = Math.round(total * 0.9);
        hint.textContent = `${nights} ${nights === 1 ? 'ночь' : nights < 5 ? 'ночи' : 'ночей'} · ${money(total)}. Минус 10% — ${money(discounted)}.`;
        hint.classList.add('is-offer');
      } else {
        hint.textContent = `${nights} ${nights === 1 ? 'ночь' : nights < 5 ? 'ночи' : 'ночей'}. Минус 10% зафиксируем при бронировании сегодня.`;
        hint.classList.add('is-offer');
      }
    } else {
      hint.textContent = priceSelect
        ? 'Выберите даты — посчитаем ночи и стоимость.'
        : 'Выберите даты — посчитаем количество ночей.';
    }
  };

  $$('.js-book-form').forEach((form) => {
    const checkin = form.elements.checkin;
    const checkout = form.elements.checkout;

    if (checkin && checkout) {
      checkout.min = iso(addDays(today, 1));
      checkin.addEventListener('change', () => {
        if (checkin.value) {
          const nextDay = addDays(fromISO(checkin.value), 1);
          checkout.min = iso(nextDay);
          if (!checkout.value || checkout.value <= checkin.value) {
            checkout.value = iso(nextDay);
          }
        }
        updateHint(form);
      });
      checkout.addEventListener('change', updateHint);
      updateHint(form);
    }

    const priceSelect = $('[data-price-select]', form);
    if (priceSelect) priceSelect.addEventListener('change', () => updateHint(form));

    $$('[data-weekend]', form).forEach((btn) => {
      btn.addEventListener('click', () => {
        const friday = addDays(today, daysToFriday);
        checkin.value = iso(friday);
        checkout.min = iso(addDays(friday, 1));
        checkout.value = iso(addDays(friday, 2));
        updateHint(form);
      });
    });

    $$('[data-week]', form).forEach((btn) => {
      btn.addEventListener('click', () => {
        checkin.value = todayISO;
        checkout.min = iso(addDays(today, 1));
        checkout.value = iso(addDays(today, 7));
        updateHint(form);
      });
    });

    $$('[data-clear-dates]', form).forEach((btn) => {
      btn.addEventListener('click', () => {
        checkin.value = '';
        checkout.value = '';
        updateHint(form);
      });
    });
  });

  /* ---------- Маска телефона ---------- */

  const maskPhone = (input) => {
    input.addEventListener('focus', () => {
      if (!input.value) input.value = '+7 (';
    });
    input.addEventListener('input', () => {
      let digits = input.value.replace(/\D/g, '');
      if (digits.startsWith('8')) digits = '7' + digits.slice(1);
      if (digits && !digits.startsWith('7')) digits = '7' + digits;
      digits = digits.slice(0, 11);

      let out = '+7';
      if (digits.length > 1) out += ' (' + digits.slice(1, 4);
      if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
      if (digits.length >= 7) out += '-' + digits.slice(7, 9);
      if (digits.length >= 9) out += '-' + digits.slice(9, 11);
      input.value = out;
    });
    input.addEventListener('blur', () => {
      if (input.value.replace(/\D/g, '') === '7') input.value = '';
    });
  };

  $$('input[type="tel"]').forEach(maskPhone);

  /* ---------- Валидация и отправка форм ---------- */

  const setError = (field, message, form) => {
    field.closest('.field')?.classList.add('has-error');
    const status = $('.form-status', form);
    if (status) status.textContent = message;
    field.focus({ preventScroll: false });
  };

  const clearErrors = (form) => {
    $$('.field.has-error', form).forEach((f) => f.classList.remove('has-error'));
    const status = $('.form-status', form);
    if (status) status.textContent = '';
  };

  const showSuccess = (form, name) => {
    const firstName = name.trim().split(/\s+/)[0];
    form.innerHTML = `
      <div class="form-success">
        <span class="form-success__icon"><svg><use href="#i-check"/></svg></span>
        <h3>Спасибо${firstName ? ', ' + esc(firstName) : ''}!</h3>
        <p>Заявка ушла администратору. Перезвоним в течение 15 минут — с 9:00 до 21:00, чтобы подтвердить даты и ответить на вопросы.</p>
        <p>Если удобнее, позвоните сами: <a href="tel:+73432004560">+7 (343) 200-45-60</a>.</p>
      </div>`;
    form.style.minHeight = '320px';
    form.style.display = 'flex';
    form.style.alignItems = 'center';
    form.style.justifyContent = 'center';
  };

  $$('.js-book-form').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearErrors(form);

      const name = form.elements.name;
      const phone = form.elements.phone;
      const email = form.elements.email;
      const comment = form.elements.comment;

      if (!name.value.trim() || name.value.trim().length < 2) {
        setError(name, 'Напишите, пожалуйста, как к вам обращаться.', form);
        return;
      }

      const digits = phone.value.replace(/\D/g, '');
      if (digits.length !== 11) {
        setError(phone, 'Проверьте номер телефона — нужно 11 цифр.', form);
        return;
      }

      if (email) {
        const emailValue = email.value.trim();
        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue);
        if (!emailValue) {
          setError(email, 'Напишите email — мы пришлём подтверждение.', form);
          return;
        }
        if (!emailOk) {
          setError(email, 'Проверьте email — кажется, в нём опечатка.', form);
          return;
        }
      }

      const checkin = form.elements.checkin;
      const checkout = form.elements.checkout;
      if (checkin && checkout) {
        if (checkin.value && checkout.value && checkout.value <= checkin.value) {
          setError(checkout, 'Дата выезда должна быть позже даты заезда.', form);
          return;
        }
        if ((checkin.value && !checkout.value) || (!checkin.value && checkout.value)) {
          setError(checkin.value ? checkout : checkin, 'Выберите обе даты — заезд и выезд. Или оставьте пустыми, мы поможем.', form);
          return;
        }
      }

      const consent = form.elements.consent;
      if (consent && !consent.checked) {
        const status = $('.form-status', form);
        if (status) status.textContent = 'Отметьте согласие на обработку персональных данных.';
        consent.focus();
        return;
      }

      const button = $('button[type="submit"]', form);
      const initialHTML = button.innerHTML;
      button.disabled = true;
      button.style.opacity = '.7';
      button.textContent = 'Отправляем…';

      const payload = {
        name: name.value.trim(),
        phone: phone.value.trim(),
        email: email ? email.value.trim() : '',
        comment: comment ? comment.value.trim() : '',
        cabin: form.elements.cabin ? form.elements.cabin.value : '',
        checkin: checkin ? checkin.value : '',
        checkout: checkout ? checkout.value : '',
        guests: form.elements.guests ? form.elements.guests.value : '',
        nights: (checkin && checkout) ? String(nightsBetween(checkin.value, checkout.value) || '') : '',
        priceHint: ($('[data-nights-hint]', form)?.textContent || '').trim(),
        source: form.id || 'booking-form',
        page: window.location.href,
        company: form.elements.company ? form.elements.company.value : '' // honeypot
      };

      try {
        const response = await fetch('/.netlify/functions/send-telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.ok) {
          throw new Error(result.error || 'Не удалось отправить заявку.');
        }

        showSuccess(form, name.value);
      } catch (error) {
        button.disabled = false;
        button.style.opacity = '';
        button.innerHTML = initialHTML;
        const status = $('.form-status', form);
        if (status) {
          status.textContent = error.message || 'Не получилось отправить заявку. Позвоните нам или напишите в WhatsApp — мы на связи.';
        }
      }
    });
  });

  /* ---------- Кнопки «Забронировать» в карточках домиков ---------- */

  $$('[data-cabin]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bookingForm = $('#booking-form');
      if (!bookingForm) return;
      const select = bookingForm.elements.cabin;
      if (select) {
        select.value = btn.dataset.cabin;
        updateHint(bookingForm);
      }
      $('#booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        bookingForm.elements.name?.focus({ preventScroll: true });
      }, 700);
    });
  });

  /* ---------- Появление блоков ---------- */

  const revealItems = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -70px' });

    revealItems.forEach((item) => observer.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-in'));
  }

  /* ---------- Галерея ---------- */

  const galleryItems = $$('#gallery .gallery__item');
  const lightbox = $('#lightbox');
  let currentImage = 0;
  let lastFocused = null;

  if (lightbox && galleryItems.length) {
    const lightboxImg = $('img', lightbox);
    const caption = $('figcaption', lightbox);

    const render = (index) => {
      currentImage = (index + galleryItems.length) % galleryItems.length;
      const item = galleryItems[currentImage];
      const img = $('img', item);
      lightboxImg.src = item.dataset.full || img.src;
      lightboxImg.alt = img.alt;
      caption.textContent = item.dataset.caption || '';
    };

    const open = (index) => {
      lastFocused = document.activeElement;
      render(index);
      lightbox.hidden = false;
      document.body.style.overflow = 'hidden';
      $('.lightbox__close', lightbox).focus();
    };

    const close = () => {
      lightbox.hidden = true;
      document.body.style.overflow = '';
      lastFocused?.focus?.();
    };

    galleryItems.forEach((item, index) => {
      item.addEventListener('click', () => open(index));
    });

    $('.lightbox__close', lightbox).addEventListener('click', close);
    $('.lightbox__nav--prev', lightbox).addEventListener('click', () => render(currentImage - 1));
    $('.lightbox__nav--next', lightbox).addEventListener('click', () => render(currentImage + 1));

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) close();
    });

    document.addEventListener('keydown', (e) => {
      if (lightbox.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') render(currentImage - 1);
      if (e.key === 'ArrowRight') render(currentImage + 1);
    });
  }

  /* ---------- Год в подвале ---------- */

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
