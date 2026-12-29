{
  const $ = (s) => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Hero code: each row is the same line before and after migration
  const rows = [
    ['Function GetOrders(id)', 'async function getOrders(id) {'],
    ['  Dim http, url', "  const url = new URL('/orders', location);"],
    ['  url = "orders.asp?id=" & id', "  url.searchParams.set('id', id);"],
    ['  Set http = CreateObject("MSXML2.XMLHTTP")', '  const res = await fetch(url);'],
    ['  http.Open "GET", url, False', ''],
    ['  http.Send', '  if (!res.ok) throw new Error(res.status);'],
    ['  GetOrders = http.responseText', '  return res.json();'],
    ['End Function', '}'],
    ['', ''],
    ['Sub window_onload()', "addEventListener('DOMContentLoaded', () => {"],
    ['  document.all("grid").innerHTML = ""', '  grid.replaceChildren();'],
    ['  Call LoadOrders(txtId.value)', '  loadOrders(idInput.value);'],
    ['End Sub', '});'],
    ['', ''],
    ['Sub btnEdit_onclick()', "editButton.addEventListener('click', async () => {"],
    ['  Dim result', "  const dialog = openDialog('/edit');"],
    ['  result = window.showModalDialog("edit.asp")', '  const result = await dialog.closed;'],
    ['  If Not IsNull(result) Then', '  if (result !== null) {'],
    ['    Call SaveOrder(result)', '    await saveOrder(result);'],
    ['  End If', '  }'],
    ['End Sub', '});'],
    ['', ''],
    ['Function FormatPrice(n)', 'function formatPrice(n) {'],
    ['  If IsEmpty(n) Then n = 0', '  const value = n ?? 0;'],
    ['  FormatPrice = FormatCurrency(n, 2)', '  return currency.format(value);'],
    ['End Function', '}'],
    ['', ''],
    ['For Each row In rows', 'for (const row of rows) {'],
    ['  total = total + CDbl(row.price)', '  total += Number(row.price);'],
    ['Next', '}'],
    ['MsgBox "Total: " & total', 'showToast(`Total: ${total}`);'],
    ['', ''],
  ];
  const token = /('[^']*'|`[^`]*`)|\b(async|await|function|const|return|if|for|of|new|throw|null)\b/g;
  const line = (text, colored) => {
    const div = document.createElement('div');
    let at = 0;
    if (colored) for (const m of text.matchAll(token)) {
      const el = document.createElement(m[1] ? 'i' : 'b');
      el.textContent = m[0];
      div.append(text.slice(at, m.index), el);
      at = m.index + m[0].length;
    }
    div.append(text.slice(at));
    return div;
  };
  for (let i = 0; i < 40; i++) {
    const [before, after] = rows[i % rows.length];
    $('.old').append(line(before, false));
    $('.new').append(line(after, true));
  }

  // The lens rests behind the portrait and follows the pointer inside the hero
  const hero = $('.hero'), lens = $('.new'), me = $('.me');
  const pos = { x: 0, y: 0, r: 0 }, goal = { x: 0, y: 0, r: 0 };
  let running = false;
  const paint = () => {
    lens.style.setProperty('--x', pos.x + 'px');
    lens.style.setProperty('--y', pos.y + 'px');
    lens.style.setProperty('--r', pos.r + 'px');
  };
  const step = () => {
    let far = 0;
    for (const k in pos) {
      const d = goal[k] - pos[k];
      pos[k] += calm ? d : d * 0.14;
      far = Math.max(far, Math.abs(d));
    }
    paint();
    running = far > 0.4;
    if (running) requestAnimationFrame(step);
  };
  const go = () => { if (!running) { running = true; requestAnimationFrame(step); } };
  const rest = () => {
    const l = lens.getBoundingClientRect(), m = me.getBoundingClientRect();
    goal.x = m.left - l.left + m.width * 0.53;
    goal.y = m.top - l.top + m.height * 0.42;
    goal.r = m.width * 0.6;
  };
  const settle = () => { rest(); Object.assign(pos, goal); paint(); };
  const aim = (e) => {
    if (e.target.closest('.intro')) { rest(); return go(); }
    const l = lens.getBoundingClientRect();
    goal.x = e.clientX - l.left;
    goal.y = e.clientY - l.top;
    goal.r = Math.min(210, innerWidth * 0.3);
    go();
  };
  hero.addEventListener('pointermove', aim);
  hero.addEventListener('pointerdown', aim);
  hero.addEventListener('pointerleave', () => { rest(); go(); });
  addEventListener('resize', settle);
  me.complete ? settle() : me.addEventListener('load', settle);
  settle();
  if (!mouse) $('.hint').textContent = 'Tap the VBScript to migrate it.';

  // Cursor ring
  if (mouse && !calm) {
    const ring = $('.ring');
    let x = 0, y = 0, tx = 0, ty = 0, on = false;
    const follow = () => {
      x += (tx - x) * 0.22;
      y += (ty - y) * 0.22;
      ring.style.translate = `${x}px ${y}px`;
      on = Math.abs(tx - x) + Math.abs(ty - y) > 0.3;
      if (on) requestAnimationFrame(follow);
    };
    addEventListener('pointermove', (e) => {
      if (!ring.classList.contains('on')) { x = e.clientX; y = e.clientY; }
      tx = e.clientX; ty = e.clientY;
      const link = e.target.closest?.('a, button');
      ring.classList.toggle('big', !!link);
      ring.classList.toggle('on', !!link || !e.target.closest?.('.hero, .swap, .warm'));
      if (!on) { on = true; requestAnimationFrame(follow); }
    });
    document.documentElement.addEventListener('pointerleave', () => ring.classList.remove('on'));
  }

  // Light inside pictures
  for (const el of document.querySelectorAll('.lit')) {
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - b.left + 'px');
      el.style.setProperty('--my', e.clientY - b.top + 'px');
    });
  }

  // Before and after dialog
  const swap = $('#swap');
  const cut = () => swap.parentElement.style.setProperty('--cut', swap.value + '%');
  swap.addEventListener('input', cut);
  cut();

  // Barcode and scanner beam
  let bars = '', bx = 20;
  for (const w of [3, 2, 5, 2, 3, 6, 2, 4, 3, 2, 6, 3, 2, 5, 3, 2, 4, 6, 2, 3, 5, 2, 3, 4, 2, 6, 3, 2]) {
    bars += `<path d="M${bx} 18h${w}v80h-${w}z"/>`;
    bx += w + 4.5;
  }
  $('#code128').innerHTML = bars;
  const beam = $('#beam'), svg = $('#parcel svg');
  const scan = (x) => beam.setAttribute('transform', `translate(${Math.max(108, Math.min(362, x))} 0)`);
  scan(210);
  svg.addEventListener('pointermove', (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    scan(p.x);
  });

  // Header background once the hero is moving away
  const bar = $('.top');
  const stick = () => bar.classList.toggle('stuck', scrollY > 24);
  addEventListener('scroll', stick, { passive: true });
  stick();

  // Copy email
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('YakovNeumann@gmail.com');
      copy.textContent = 'Email copied';
    } catch {
      getSelection().selectAllChildren($('.mail'));
      copy.textContent = 'Selected, press Ctrl+C';
    }
    setTimeout(() => { copy.textContent = 'Copy email'; }, 2200);
  });
}
