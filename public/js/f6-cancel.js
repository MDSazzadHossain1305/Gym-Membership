// F6: Cancel a booking UI  [Member 3]
(() => {
  const box = App.section('Cancel a booking', 'F6 · MEMBER 3');
  const $ = (id) => box.querySelector(`#${id}`);
  box.innerHTML = '<div id="f6-list"></div><p class="muted">Allowed only if the class starts in more than 1 hour. The seat becomes free again.</p>';
  window.f6Cancel = (id) => confirm('Cancel this booking?') && App.run(() => App.api('POST', `/api/bookings/${id}/cancel`), (r) => r.message);
  App.onRefresh(() => {
    const list = (App.bookings || []).filter((b) => b.status === 'confirmed' && b.class && new Date(b.class.start_at) > new Date());
    $('f6-list').innerHTML = list.length ? `<table>${list.map((b) => {
      const mins = Math.round((new Date(b.class.start_at) - Date.now()) / 60000);
      return `<tr><td>${App.esc(b.class.title)}<br><span class="muted">${App.fmt(b.class.start_at)} · in ${mins} min</span></td><td><button class="small danger" onclick="f6Cancel('${b._id}')">Cancel</button></td></tr>`;
    }).join('')}</table>` : '<p class="muted">No upcoming bookings</p>';
  });
})();
