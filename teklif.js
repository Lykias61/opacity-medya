const form = document.querySelector('#brief');
const submitButton = form.querySelector('button[type=submit]');
const statusText = document.querySelector('#quote-status');
const emailLink = document.querySelector('#draft');
const service = form.elements.service;
const selected = new URLSearchParams(location.search).get('hizmet');
if ([...service.options].some(option => option.value === selected)) service.value = selected;

async function supportsRequests() {
  if (location.protocol === 'file:') return false;
  try {
    const response = await fetch('api/teklif', {method:'HEAD', cache:'no-store'});
    return response.ok && response.headers.get('X-Opacity-Teklif') === '1';
  } catch {
    return false;
  }
}
const available = supportsRequests();
available.then(online => {
  submitButton.textContent = online ? 'Teklif isteğini gönder ↗' : 'E-posta taslağı hazırla ↗';
  statusText.textContent = online ? '' : 'Formu doldurduktan sonra isteğinizi e-posta uygulamanızdan gönderebilirsiniz.';
});
let requestId;
form.addEventListener('input', () => {
  requestId = undefined;
  emailLink.hidden = true;
  statusText.textContent = '';
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  const lines = ['Ad: ' + fields.name, 'Marka: ' + fields.brand, 'E-posta: ' + fields.email, 'Hizmet: ' + service.selectedOptions[0].text];
  if (fields.budget) lines.push('Bütçe: ' + fields.budget);
  if (fields.date) lines.push('Hedef tarih: ' + fields.date);
  lines.push('', fields.message);
  emailLink.href = 'mailto:info@opacitymedya.com?subject=' + encodeURIComponent('Teklif isteği — ' + fields.brand) + '&body=' + encodeURIComponent(lines.join('\n'));
  if (!await available) {
    emailLink.hidden = false;
    statusText.textContent = 'Taslağınız hazır. Gönderimi tamamlamak için e-posta uygulamanızı açın.';
    emailLink.focus();
    return;
  }
  const controls = [...form.elements];
  controls.forEach(control => control.disabled = true);
  statusText.textContent = 'İsteğiniz kaydediliyor…';
  emailLink.hidden = true;
  try {
    requestId ??= crypto.randomUUID();
    const response = await fetch('api/teklif', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({...fields,id:requestId})});
    if (response.status !== 201 || response.headers.get('X-Opacity-Teklif') !== '1') throw Error();
    statusText.textContent = 'Teklif isteğiniz kaydedildi. Referans numaranız: ' + requestId.slice(0,8);
    requestId = undefined;
    form.reset();
  } catch {
    statusText.textContent = 'Kaydı doğrulayamadık. Yeniden deneyebilir veya isteğinizi e-postayla gönderebilirsiniz.';
    emailLink.hidden = false;
  } finally {
    controls.forEach(control => control.disabled = false);
  }
});
