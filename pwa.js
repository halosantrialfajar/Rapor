(() => {
  // ── Bar pemberitahuan ──
  const wadah = document.createElement('div');
  wadah.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom,0px));width:min(400px,92vw);z-index:99999;display:flex;flex-direction:column;gap:8px';
  document.body.appendChild(wadah);
  const bar = {};
  function hapus(id) { if (bar[id]) { bar[id].remove(); delete bar[id]; } }
  function tampil(id, teks, label, aksi, tutup) {
    hapus(id);
    const d = document.createElement('div');
    d.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;background:#0F3D38;color:#E8FFF9;border:1px solid rgba(255,255,255,.18);box-shadow:0 8px 24px rgba(0,0,0,.4);font-size:13px';
    const t = document.createElement('span'); t.textContent = teks; t.style.flex = '1'; d.appendChild(t);
    const tombol = (isi, fn) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = isi;
      b.style.cssText = 'border:0;border-radius:10px;padding:7px 12px;background:#0AAFA0;color:#fff;font:inherit;font-weight:700';
      b.onclick = fn; d.appendChild(b);
    };
    if (label) tombol(label, aksi);
    if (tutup) tombol('✕', () => { hapus(id); tutup(); });
    wadah.appendChild(d); bar[id] = d;
  }

  // ── Status offline ──
  const cekNet = () => navigator.onLine ? hapus('net')
    : tampil('net', 'Sedang offline. Tunda input data, perubahan bisa tidak tersimpan.');
  addEventListener('online', cekNet); addEventListener('offline', cekNet); cekNet();

  // ── Tombol pasang aplikasi ──
  const KUNCI = 'pwa_pasang_ditutup';
  const ditutup = () => { try { return localStorage.getItem(KUNCI) === '1'; } catch (e) { return false; } };
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    if (ditutup()) return;
    tampil('pasang', 'Pasang Rapor Alfajar di HP ini', 'Pasang',
      async () => { hapus('pasang'); e.prompt(); },
      () => { try { localStorage.setItem(KUNCI, '1'); } catch (x) {} });
  });
  addEventListener('appinstalled', () => hapus('pasang'));

  // ── Service worker + pemberitahuan versi baru ──
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data === 'versi-baru') tampil('versi', 'Ada versi baru aplikasi.', 'Muat ulang', () => location.reload(), () => {});
    });
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW gagal:', e)));
  }

  // ── Tombol kembali HP: tutup jendela → ke Dashboard → baru keluar ──
  const modalAktif = () => [...document.querySelectorAll('.modal-overlay.open')].pop();
  const bukanBeranda = () => { const n = document.querySelector('.nav-item.active'); return !!n && n.id !== 'nav-dashboard'; };
  let terpasang = !!(history.state && history.state.pwa);
  function jaga() {
    if (!terpasang && (modalAktif() || bukanBeranda())) { history.pushState({ pwa: 1 }, ''); terpasang = true; }
  }
  new MutationObserver(jaga).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('popstate', () => {
    terpasang = false;
    const m = modalAktif();
    if (m) window.closeModal ? closeModal(m.id) : m.classList.remove('open');
    else if (bukanBeranda() && window.switchSection) switchSection('dashboard');
    jaga();
  });
})();
