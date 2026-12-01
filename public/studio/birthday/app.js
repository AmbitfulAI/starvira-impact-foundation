/* Starvira birthday card designer. Everything runs in the browser; photos are never uploaded. */
(function () {
  'use strict';
  var canvas = document.getElementById('card');
  var ctx = canvas.getContext('2d');
  var $ = function (id) { return document.getElementById(id); };

  var THEMES = {
    forest: { bg: ['#2A6B57', '#194D3E', '#0E2B22'], accent: '#D9B26B', glow: [231, 201, 142, .55], title: '#F7F1E6', text: '#D5E0D7', soft: '#AFC4B6', logo: 'dark' },
    ivory: { bg: ['#FFFBF3', '#F4EADA', '#E6D5B8'], accent: '#9A7232', glow: [255, 246, 226, .9], title: '#194D3E', text: '#3E4A44', soft: '#6B675C', logo: 'light' },
    blush: { bg: ['#FBF0E7', '#F0D6C3', '#DDB394'], accent: '#7A4A2C', glow: [255, 246, 226, .85], title: '#194D3E', text: '#4A3A30', soft: '#6E5646', logo: 'light' },
  };
  var FORMATS = {
    square: { W: 1080, H: 1080, logo: { x: 80, y: 70, h: 64, align: 'left' }, arch: { x: 90, y: 190, w: 410, h: 560 }, text: { x: 570, y: 250, w: 430, align: 'left', maxY: 900 }, sizes: { hb: 70, name: 78, msg: 29, from: 26 }, footY: 1010 },
    portrait: { W: 1080, H: 1350, logo: { x: 540, y: 64, h: 62, align: 'center' }, arch: { x: 330, y: 170, w: 420, h: 500 }, text: { x: 540, y: 720, w: 860, align: 'center', maxY: 1250 }, sizes: { hb: 72, name: 82, msg: 30, from: 27 }, footY: 1300 },
    story: { W: 1080, H: 1920, logo: { x: 540, y: 140, h: 80, align: 'center' }, arch: { x: 250, y: 290, w: 580, h: 700 }, text: { x: 540, y: 1060, w: 880, align: 'center', maxY: 1760 }, sizes: { hb: 90, name: 100, msg: 36, from: 32 }, footY: 1840 },
  };
  var state = { theme: 'forest', format: 'square', photo: null, zoom: 1, ox: 0, oy: 0 };

  var logos = { dark: new Image(), light: new Image() };
  logos.dark.src = '/images/brand/logo-horizontal-on-dark.svg';
  logos.light.src = '/images/brand/logo-horizontal.svg';

  // The S line from the Starvira symbol (artboard 240 x 240)
  var S_SEGS = [[176, 52, 150, 22, 86, 18, 62, 52], [62, 52, 42, 82, 74, 104, 118, 118], [118, 118, 168, 134, 196, 166, 176, 198], [176, 198, 158, 226, 92, 232, 44, 206]];

  function star(cx, cy, R, r) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    ctx.closePath(); ctx.fill();
  }
  function archPath(a) {
    var r = a.w / 2, rb = 26;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + r);
    ctx.arc(a.x + r, a.y + r, r, Math.PI, 0);
    ctx.lineTo(a.x + a.w, a.y + a.h - rb);
    ctx.quadraticCurveTo(a.x + a.w, a.y + a.h, a.x + a.w - rb, a.y + a.h);
    ctx.lineTo(a.x + rb, a.y + a.h);
    ctx.quadraticCurveTo(a.x, a.y + a.h, a.x, a.y + a.h - rb);
    ctx.closePath();
  }
  function wrap(text, maxW) {
    var words = String(text).split(/\s+/).filter(Boolean), lines = [], line = '';
    words.forEach(function (w) {
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else { line = test; }
    });
    if (line) lines.push(line);
    return lines;
  }
  function drawLines(lines, t, y, lh) {
    var x = t.align === 'center' ? t.x : t.x;
    ctx.textAlign = t.align;
    lines.forEach(function (l, i) { ctx.fillText(l, x, y + i * lh); });
    return y + lines.length * lh;
  }

  function draw() {
    var f = FORMATS[state.format], th = THEMES[state.theme], W = f.W, H = f.H;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    // Background
    var g = ctx.createRadialGradient(W * 0.85, H * 0.12, 10, W * 0.6, H * 0.4, Math.max(W, H) * 1.05);
    g.addColorStop(0, th.bg[0]); g.addColorStop(0.45, th.bg[1]); g.addColorStop(1, th.bg[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Light: glow, rings, S line, star
    var sx = W * 0.86, sy = H * (state.format === 'story' ? 0.06 : 0.1);
    var gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.28);
    var c = th.glow; gl.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + c[3] + ')'); gl.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
    ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = th.accent; ctx.lineWidth = 1.5;
    [[150, 0.35], [270, 0.2], [420, 0.12]].forEach(function (r) { ctx.globalAlpha = r[1]; ctx.beginPath(); ctx.arc(sx, sy, r[0] * W / 1080, 0, Math.PI * 2); ctx.stroke(); });
    ctx.globalAlpha = 0.4; ctx.lineWidth = 2;
    var sc = W / 1080 * 3.2, tx = W * 0.62, ty = -H * 0.06;
    ctx.beginPath(); ctx.moveTo(tx + S_SEGS[0][0] * sc, ty + S_SEGS[0][1] * sc);
    S_SEGS.forEach(function (s) { ctx.bezierCurveTo(tx + s[2] * sc, ty + s[3] * sc, tx + s[4] * sc, ty + s[5] * sc, tx + s[6] * sc, ty + s[7] * sc); });
    ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = th.accent; star(sx, sy, 22 * W / 1080, 9 * W / 1080);

    // Logo
    var logo = logos[th.logo];
    if (logo.complete && logo.naturalWidth) {
      var lh = f.logo.h, lw = lh * logo.naturalWidth / logo.naturalHeight;
      ctx.drawImage(logo, f.logo.align === 'center' ? f.logo.x - lw / 2 : f.logo.x, f.logo.y, lw, lh);
    }

    // Photo in arch
    var a = f.arch;
    ctx.save(); archPath(a); ctx.clip();
    ctx.fillStyle = state.theme === 'forest' ? 'rgba(255,255,255,.06)' : 'rgba(25,77,62,.07)'; ctx.fillRect(a.x, a.y, a.w, a.h);
    if (state.photo) {
      var p = state.photo, scale = Math.max(a.w / p.width, a.h / p.height) * state.zoom;
      var pw = p.width * scale, phh = p.height * scale;
      var px = a.x + (a.w - pw) / 2 + state.ox, py = a.y + (a.h - phh) / 2 + state.oy;
      ctx.drawImage(p, px, py, pw, phh);
    } else {
      ctx.fillStyle = th.soft; ctx.textAlign = 'center'; ctx.font = '500 ' + Math.round(a.w / 14) + 'px "DM Sans"';
      ctx.fillText('Add a photo', a.x + a.w / 2, a.y + a.h * 0.6);
    }
    ctx.restore();
    archPath(a); ctx.strokeStyle = th.accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.save(); ctx.translate(a.x - 14, a.y - 14);
    archPath({ x: 0, y: 0, w: a.w + 28, h: a.h + 28 }); ctx.globalAlpha = 0.45; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();

    // Text
    var t = f.text, s = f.sizes, y = t.y;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = th.accent; ctx.font = 'italic 400 ' + s.hb + 'px Lora';
    y = drawLines(wrap('Happy Birthday', t.w), t, y + s.hb * 0.85, s.hb * 1.05);
    // Name: shrink to fit at most two lines
    var name = $('name').value.trim() || 'Name', ns = s.name, nl;
    do { ctx.font = '500 ' + ns + 'px Lora'; nl = wrap(name, t.w); ns -= 2; } while ((nl.length > 2 || nl.some(function (l) { return ctx.measureText(l).width > t.w; })) && ns > 36);
    ctx.fillStyle = th.title;
    y = drawLines(nl, t, y + (ns + 2) * 0.95, (ns + 2) * 1.08);
    // Rule
    ctx.fillStyle = th.accent; ctx.globalAlpha = 0.7;
    var rx = t.align === 'center' ? t.x - 40 : t.x; ctx.fillRect(rx, y + 18, 80, 2); ctx.globalAlpha = 1;
    y += 40;
    // Message: shrink if needed to fit before the signature
    var msg = $('message').value.trim(), ms = s.msg, ml, fromSize = s.from;
    do { ctx.font = '400 ' + ms + 'px "DM Sans"'; ml = wrap(msg, t.w); ms -= 1; } while (y + ml.length * ms * 1.5 + fromSize * 2.2 > t.maxY && ms > 22);
    ctx.fillStyle = th.text;
    y = drawLines(ml, t, y + (ms + 1) * 1.2, (ms + 1) * 1.5);
    // Signature
    var from = $('from').value.trim();
    if (from) { ctx.fillStyle = th.accent; ctx.font = 'italic 400 ' + fromSize + 'px Lora'; drawLines(wrap(from, t.w), t, y + fromSize * 1.6, fromSize * 1.3); }
    // Footer
    ctx.globalAlpha = 0.9; ctx.fillStyle = th.soft; ctx.font = '500 ' + Math.round(W / 46) + 'px "DM Sans"';
    ctx.textAlign = 'left'; ctx.fillText('Lighting Paths. Lifting Lives. Creating Impact.', 80, f.footY);
    ctx.textAlign = 'right'; ctx.fillText('starviraimpactfoundation.org', W - 80, f.footY);
    ctx.globalAlpha = 1;
  }

  // ---------- Inputs ----------
  ['name', 'message', 'from'].forEach(function (id) { $(id).addEventListener('input', draw); });
  $('zoom').addEventListener('input', function (e) { state.zoom = parseFloat(e.target.value); draw(); });
  $('photo').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () { state.photo = img; state.zoom = 1; state.ox = 0; state.oy = 0; $('zoom').value = 1; draw(); status('Photo added. Drag it on the card to position it.'); };
      img.onerror = function () { status('That file could not be opened. Please choose a JPG or PNG photo.'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  function choose(groupId, key) {
    document.getElementById(groupId).addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      this.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      state[key] = b.getAttribute('data-' + key); state.ox = 0; state.oy = 0; draw();
    });
  }
  choose('themes', 'theme'); choose('formats', 'format');

  // Drag to position the photo
  var drag = null;
  function pt(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height }; }
  canvas.addEventListener('pointerdown', function (e) { if (!state.photo) return; drag = { p: pt(e), ox: state.ox, oy: state.oy }; canvas.setPointerCapture(e.pointerId); canvas.classList.add('dragging'); });
  canvas.addEventListener('pointermove', function (e) { if (!drag) return; var p = pt(e); state.ox = drag.ox + p.x - drag.p.x; state.oy = drag.oy + p.y - drag.p.y; draw(); });
  ['pointerup', 'pointercancel'].forEach(function (ev) { canvas.addEventListener(ev, function () { drag = null; canvas.classList.remove('dragging'); }); });

  // ---------- Export ----------
  function status(m) { $('status').textContent = m; }
  function fileName() { return 'starvira-birthday-' + (($('name').value || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'card') + '-' + state.format + '.png'; }
  $('download').addEventListener('click', function () {
    canvas.toBlob(function (blob) {
      if (!blob) { status('Sorry, the image could not be created.'); return; }
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      status('Downloaded ' + fileName());
    }, 'image/png');
  });
  if (navigator.canShare) {
    var shareBtn = $('share'); shareBtn.hidden = false;
    shareBtn.addEventListener('click', function () {
      canvas.toBlob(function (blob) {
        var file = new File([blob], fileName(), { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) navigator.share({ files: [file], title: 'Happy birthday' }).catch(function () {});
        else status('Sharing is not supported here. Please use Download instead.');
      }, 'image/png');
    });
  }

  // Draw once fonts and logos are ready
  var ready = [logos.dark, logos.light].map(function (im) { return new Promise(function (r) { im.onload = r; im.onerror = r; }); });
  ready.push(document.fonts ? Promise.all([document.fonts.load('400 40px Lora'), document.fonts.load('italic 400 40px Lora'), document.fonts.load('500 40px Lora'), document.fonts.load('400 30px "DM Sans"')]) : Promise.resolve());
  draw();
  Promise.all(ready).then(draw, draw);
})();
