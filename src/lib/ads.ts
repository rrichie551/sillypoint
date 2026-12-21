// Display ads for free players, only after a round is finished. Set VITE_ADSENSE_CLIENT and
// VITE_ADSENSE_SLOT at build time; with neither set, no ad code loads at all.
const client = import.meta.env.VITE_ADSENSE_CLIENT as string | undefined;
const slot = import.meta.env.VITE_ADSENSE_SLOT as string | undefined;
let loaded = false;

export const adsEnabled = () => Boolean(client && slot);

export function mountAd(host: HTMLElement) {
  if (!client || !slot) return;
  host.innerHTML = `<div class="label">Advertisement</div><ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
  if (!loaded) {
    const s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
    document.head.appendChild(s);
    loaded = true;
  }
  try { ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({}); } catch { /* blocked */ }
}
