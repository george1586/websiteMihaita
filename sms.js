/* ==========================================================================
   C&I Media — contact + SMS opt-in form (sms-opt-in.html)
   Validates the form and POSTs it to the URL in the form's data-endpoint.

   A2P 10DLC rules this follows:
   - The SMS box is optional. Sending the form is never treated as SMS consent;
     only a ticked SMS box is.
   - The mobile number is optional and only needed when the SMS box is ticked.
   - Accepting the Terms & Privacy Policy is its own box and is not SMS consent.
   ========================================================================== */
(function () {
  'use strict';

  var form = document.getElementById('smsForm');
  if (!form) return;

  var status = document.getElementById('smsStatus');
  var button = form.querySelector('button[type="submit"]');
  var endpoint = (form.getAttribute('data-endpoint') || '').trim();
  var CONTACT = 'hello@c-and-i-media.com';

  var sms = document.getElementById('s-consent-marketing');
  var smsText = document.getElementById('s-consent-marketing-text');
  var terms = document.getElementById('s-terms');
  var termsText = document.getElementById('s-terms-text');

  var setStatus = function (msg, isError) {
    status.textContent = msg;
    status.classList.toggle('is-error', !!isError);
  };

  var clean = function (el) { return el.textContent.replace(/\s+/g, ' ').trim(); };

  var markField = function (input, bad) {
    var wrap = input.closest('.field') || input.closest('.consent');
    if (wrap) wrap.classList.toggle('is-error', bad);
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
  };

  var validate = function () {
    var el = form.elements;
    var problems = [];
    var message = 'Please check the highlighted fields.';

    var check = function (input, ok) {
      markField(input, !ok);
      if (!ok) problems.push(input);
    };

    check(el.first_name, el.first_name.value.trim().length > 0);
    check(el.last_name, el.last_name.value.trim().length > 0);
    check(el.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.email.value.trim()));

    // the number is optional, but if it is there (or texts were asked for) it has to be valid
    var digits = el.phone.value.replace(/\D/g, '');
    var phoneOk = digits.length === 0 ? !sms.checked : digits.length >= 10 && digits.length <= 15;
    check(el.phone, phoneOk);
    check(terms, terms.checked);

    if (problems.length === 1) {
      if (problems[0] === el.phone) {
        message = digits.length
          ? 'Please enter a valid mobile number, including the area code.'
          : 'Add your mobile number to get texts, or untick the SMS box.';
      } else if (problems[0] === terms) {
        message = 'Please accept the Terms & Conditions and Privacy Policy.';
      }
    }

    if (problems.length) {
      problems[0].focus();
      setStatus(message, true);
      return false;
    }
    return true;
  };

  var showDone = function (firstName, textsOn) {
    form.innerHTML =
      '<div class="smsform__done" role="status">' +
        '<span class="tick" aria-hidden="true">&#10003;</span>' +
        '<p class="smsform__title"></p>' +
        '<p></p>' +
      '</div>';
    var ps = form.querySelectorAll('p');
    ps[0].textContent = firstName ? 'Thanks, ' + firstName + '.' : 'Thanks.';
    ps[1].textContent = textsOn
      ? 'We got your message and you are signed up for our offers by text. You will get a confirmation text shortly. Reply STOP to any message to opt out, or HELP for help.'
      : 'We got your message and will reply by email.';
  };

  form.addEventListener('input', function (e) {
    var t = e.target;
    if (t.matches('.field input, .field textarea, .consent input')) markField(t, false);
    if (t === sms && !sms.checked) markField(form.elements.phone, false);
    if (status.classList.contains('is-error')) setStatus('', false);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) return;

    var firstName = form.elements.first_name.value.trim();
    var textsOn = sms.checked;

    // bots fill the hidden field; pretend it worked and send nothing
    if (form.elements._gotcha.value) { showDone(firstName, textsOn); return; }

    if (!endpoint) {
      console.warn('[sms-opt-in] No data-endpoint set on #smsForm, so nothing was sent.');
      setStatus('This form is not connected yet. Please email ' + CONTACT + ' and we will get back to you.', true);
      return;
    }

    var now = new Date().toISOString();
    var data = new URLSearchParams();
    ['first_name', 'last_name', 'email', 'phone', 'message'].forEach(function (name) {
      data.append(name, form.elements[name].value.trim());
    });
    // keep a record of exactly what the person agreed to, and when
    data.append('consent_marketing_sms', textsOn ? 'yes' : 'no');
    if (textsOn) {
      data.append('consent_marketing_sms_text', clean(smsText));
      data.append('sms_consented_at', now);
    }
    data.append('accept_terms', 'yes');
    data.append('accept_terms_text', clean(termsText));
    data.append('submitted_at', now);
    data.append('source_url', window.location.href);

    button.disabled = true;
    button.textContent = 'Sending…';
    setStatus('', false);

    fetch(endpoint, {
      method: 'POST',
      body: data,
      headers: { Accept: 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        showDone(firstName, textsOn);
      })
      .catch(function () {
        button.disabled = false;
        button.textContent = 'Submit';
        setStatus('Something went wrong. Please try again, or email ' + CONTACT + '.', true);
      });
  });
})();
