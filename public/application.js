const form = document.querySelector('#application-form');
const submit = document.querySelector('#submit-application');
const errorMessage = document.querySelector('#form-error');
const confirmation = document.querySelector('#confirmation');
const testAgain = document.querySelector('#test-again');
const urlFields = [form.elements.social, form.elements.additionalSocial];
let requestId;

for (const field of urlFields) {
  function checkUrl() {
    const hasWebAddress = /^https?:\/\//i.test(field.value);
    field.setCustomValidity(!field.value || hasWebAddress ? '' : 'Gib einen Link mit https:// oder http:// ein.');
  }
  field.addEventListener('input', checkUrl);
  field.addEventListener('change', checkUrl);
}

form.addEventListener('input', () => {
  requestId = undefined;
  errorMessage.hidden = true;
});

try {
  const response = await fetch('/api/application-config');
  if (!response.ok) throw new Error();
  const { demo } = await response.json();
  document.querySelector('#demo-note').hidden = !demo;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!form.reportValidity()) return;

    requestId ??= globalThis.crypto?.randomUUID?.();
    const data = Object.fromEntries(new FormData(form));
    const defaultButtonLabel = submit.innerHTML;
    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    submit.textContent = 'Wird gesendet …';
    errorMessage.hidden = true;

    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, requestId })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);

      document.querySelector('#confirmation-label').textContent = result.demo ? 'Formularvorschau' : 'Bewerbung eingegangen';
      document.querySelector('#confirmation-title').textContent = result.demo ? 'Testbewerbung abgeschlossen.' : 'Danke für deine Bewerbung!';
      document.querySelector('#confirmation-text').textContent = result.demo
        ? 'Der Formularablauf war erfolgreich. Deine Testdaten wurden nicht gespeichert.'
        : 'Wir schauen uns deine Angaben an und melden uns über die E-Mail-Adresse, die du angegeben hast.';
      testAgain.hidden = !result.demo;
      form.reset();
      requestId = undefined;
      form.hidden = true;
      confirmation.hidden = false;
      confirmation.focus();
    } catch (error) {
      errorMessage.textContent = error instanceof TypeError
        ? 'Die Verbindung ist fehlgeschlagen. Prüfe deine Internetverbindung und versuche es erneut.'
        : error.message || 'Die Bewerbung konnte nicht gesendet werden. Bitte versuche es erneut.';
      errorMessage.hidden = false;
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
      submit.innerHTML = defaultButtonLabel;
    }
  });

  testAgain.addEventListener('click', () => {
    confirmation.hidden = true;
    form.hidden = false;
    form.elements.firstName.focus();
  });
  submit.disabled = false;
} catch {
  errorMessage.textContent = 'Das Formular konnte nicht geladen werden. Bitte lade die Seite erneut.';
  errorMessage.hidden = false;
}
