// F5: Book a class UI  [Member 3]
(() => {
  const box = App.section('Book a class', 'F5 · MEMBER 3');
  box.innerHTML = `<select id="f5-class"></select><button id="f5-book">Book</button>
    <p class="muted">Needs a membership covering the class date · no duplicates · max 2 classes per day · full classes rejected.</p>`;
  const $ = (id) => box.querySelector(`#${id}`);
  $('f5-book').onclick = () => App.run(() => App.api('POST', '/api/bookings', { class_id: $('f5-class').value }), (b) => `Booked: ${b.class.title}`);
  App.onRefresh(() => {
    $('f5-class').innerHTML = (App.classes || []).map((c) => `<option value="${c._id}">${App.esc(c.title)} — ${App.fmt(c.start_at)} (${c.capacity - c.booked_count} left)</option>`).join('');
  });
})();
