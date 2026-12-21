/* Keep homepage-specific behavior separate from shared service-page scripts. */
(() => {
  const header = document.getElementById('site-header');
  const menu = document.getElementById('mobile-menu');
  const button = document.getElementById('mobile-menu-button');
  const updateHeader = () => header?.classList.toggle('is-scrolled', window.scrollY > 32);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
  const desktop = window.matchMedia('(min-width: 801px)');
  desktop.addEventListener('change', () => {
    if (desktop.matches && menu && button) {
      menu.classList.add('hidden');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', 'メニューを開く');
    }
  });
})();

const formDetails = document.querySelector('.home-form-details');
formDetails.addEventListener('toggle', () => {
  const host = document.getElementById('contact-form-host');
  if (!formDetails.open || host.firstElementChild) return;
  const url = new URL(document.querySelector('.home-form-link a').href);
  url.searchParams.set('embedded', 'true');
  const frame = document.createElement('iframe');
  frame.src = url.href;
  frame.title = 'ウィルネクストお問い合わせフォーム';
  frame.width = '600';
  frame.height = '980';
  frame.className = 'w-full';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  host.append(frame);
});

// 旧フォームの結果通知は該当時だけページに追加する。
function getContactModal(id) {
  const existing = document.getElementById(id);
  if (existing) return existing;
  const templates = {
    'success-modal': `<div id="success-modal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="success-modal-title" inert class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 opacity-0 pointer-events-none transition-opacity duration-300">
    <div class="bg-white rounded-2xl max-w-md w-full p-8 text-center shadow-2xl border border-brand-accent transform scale-90 transition-transform duration-300" id="success-modal-content">
        <div class="w-16 h-16 bg-[#F3EFE6] rounded-full flex items-center justify-center mx-auto mb-4 text-brand-gold">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path>
            </svg>
        </div>
        <h3 id="success-modal-title" class="text-xl font-bold font-serif text-brand-navy mb-3">お問い合わせを受付しました</h3>
        <p class="text-sm text-brand-dark/80 leading-relaxed mb-6">
            ウィルネクスト合同会社へのお問い合わせが正常に送信されました。担当より折り返しご連絡いたしますので、恐れ入りますが今しばらくお待ちください。
        </p>
        <button type="button" onclick="closeModal('success-modal')" class="w-full py-3.5 rounded-full text-xs font-bold tracking-widest text-white bg-[#27769B] hover:bg-[#1E6382] transition duration-200 shadow-[0_10px_24px_rgba(39,118,155,0.25)]">
            閉じる
        </button>
    </div>
</div>`,
    'maintenance-modal': `<div id="maintenance-modal" role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="maintenance-modal-title" inert class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 opacity-0 pointer-events-none transition-opacity duration-300">
    <div class="bg-white rounded-2xl max-w-md w-full p-8 text-center shadow-2xl border-t-8 border-brand-gold transform scale-90 transition-transform duration-300" id="maintenance-modal-content">
        <div class="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4 text-brand-gold">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
            </svg>
        </div>
        <h3 id="maintenance-modal-title" class="text-lg font-bold font-serif text-brand-navy mb-3">フォーム送信に失敗しました</h3>
        <p class="text-xs text-brand-dark/90 leading-relaxed mb-6 text-left space-y-2 bg-brand-beige p-4 rounded-xl">
            大変申し訳ございません。現在、一時的にフォームからの送信ができません。<br><br>
            お手数ですが、以下の連絡先へ直接ご連絡ください。<br><br>
            <strong>■ メール：consul.will.next@gmail.com</strong><br>
            <strong>■ お電話：090-6188-1722</strong>
        </p>
        <button type="button" onclick="closeModal('maintenance-modal')" class="w-full py-3.5 rounded-full text-xs font-bold tracking-widest text-white bg-[#27769B] hover:bg-[#1E6382] transition duration-200 shadow-[0_10px_24px_rgba(39,118,155,0.25)]">
            確認しました
        </button>
    </div>
</div>`
  };
  if (!Object.hasOwn(templates, id)) return null;
  document.body.insertAdjacentHTML('beforeend', templates[id]);
  const modal = document.getElementById(id);
  modal.addEventListener('click', event => {
    if (event.target === modal) closeModal(id);
  });
  return modal;
}
