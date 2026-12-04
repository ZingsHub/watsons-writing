/* Art preview for the New Lessons area (Winter Gear). Not part of the app: nothing links here.
   Every picture is SVG built from one shared body (a 200 x 345 space, facing the viewer), so every piece of winter gear fits every child.
   A child is just settings: { skin, hair, hairColor, shirt, stripe, pants, socks, glasses }. kidSVG(kid, wear) draws them; wear lists the gear.
   Layers, back to front: shadow, pants and socks, boots, sleeves, neck, shirt, snow pants, coat, mittens or gloves, scarf, back hair, ears, head, face, glasses, front hair, hat. */
(function () {
  'use strict';
  var INK = '#2a2118';

  /* --- colours --- */
  function rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return '#' + x.map(function (v, i) { return ('0' + Math.round(v + (y[i] - v) * t).toString(16)).slice(-2); }).join(''); }
  function lt(c, t) { return mix(c, '#ffffff', t); }
  function dk(c, t) { return mix(c, '#000000', t); }

  /* --- one picture: soft shading is a gentle left-to-right gradient per colour (ids are unique per picture) --- */
  var picN = 0;
  function Pic() { this.id = 'lp' + (++picN); this.defs = {}; }
  Pic.prototype.paint = function (c) {
    var k = this.id + c.slice(1);
    if (!this.defs[k]) this.defs[k] = '<linearGradient id="' + k + '" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="' + lt(c, 0.16) + '"/><stop offset="0.5" stop-color="' + c + '"/><stop offset="1" stop-color="' + dk(c, 0.2) + '"/></linearGradient>';
    return 'url(#' + k + ')';
  };
  /* a shape with the clean dark outline */
  Pic.prototype.s = function (d, c, w) { return '<path d="' + d + '" fill="' + this.paint(c) + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"/>'; };
  Pic.prototype.e = function (cx, cy, rx, ry, c, w) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + this.paint(c) + '" stroke="' + INK + '" stroke-width="' + (w || 3) + '"/>'; };
  Pic.prototype.svg = function (vb, body, label, cls) {
    var d = ''; for (var k in this.defs) d += this.defs[k];
    return '<svg viewBox="' + vb + '" role="img" aria-label="' + label + '"' + (cls ? ' class="' + cls + '"' : '') + '><defs>' + d + '</defs>' + body + '</svg>';
  };
  function line(d, c, w, extra) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2.5) + '" stroke-linecap="round" stroke-linejoin="round"' + (extra || '') + '/>'; }
  /* draw a left-side piece, then the same piece mirrored for the right side */
  function both(s, at) { return s + '<g transform="matrix(-1 0 0 1 ' + (at || 200) + ' 0)">' + s + '</g>'; }

  /* --- the shared body (indoor clothes) --- */
  function shadow() { return '<ellipse cx="100" cy="334" rx="60" ry="8" fill="#000" opacity="0.13"/>'; }
  function pantsLegs(p, k) {
    return p.s('M68,204 H132 L128,304 H103 L100,236 L97,304 H72 Z', k.pants) +
      line('M100,214 V236', dk(k.pants, 0.3), 2) +
      both(p.s('M73,296 H97 V310 H73 Z', k.socks, 2.5) + p.e(85, 317, 15, 9, k.socks, 2.5));
  }
  function sleeves(p, k) {
    return both(p.s('M72,128 Q54,134 48,166 L42,210 H61 L64,172 L74,150 Z', k.shirt) + line('M43,203 H60', dk(k.shirt, 0.3), 2));
  }
  function neck(p, k) { return p.s('M90,104 H110 V132 H90 Z', dk(k.skin, 0.1), 2.5); }
  function shirt(p, k) {
    var s = p.s('M68,126 Q100,118 132,126 L138,140 Q142,178 136,214 H64 Q58,178 62,140 Z', k.shirt);
    if (k.stripe) s += line('M62,160 Q100,166 138,160', k.stripe, 6) + line('M61,184 Q100,190 139,184', k.stripe, 6);
    return s + line('M86,124 Q100,136 114,124', INK, 2.5) + line('M64,206 H136', dk(k.shirt, 0.25), 2);
  }
  function hands(p, k) { return both(p.e(51, 220, 10, 10.5, k.skin, 2.5)); }

  /* --- head, face and hair --- */
  function head(p, k) {
    return both(p.e(59, 88, 8, 10, k.skin, 2.5) + '<path d="M58,84 Q62,88 58,93" fill="none" stroke="' + dk(k.skin, 0.25) + '" stroke-width="2" stroke-linecap="round"/>') +
      p.e(100, 82, 42, 40, k.skin);
  }
  function face(k) {
    var brow = dk(k.hairColor, 0.15);
    return both('<ellipse cx="84" cy="90" rx="5.2" ry="6.6" fill="' + INK + '"/><circle cx="86" cy="87" r="1.9" fill="#fff"/>' +
        line('M77,78 Q84,74 91,78', brow, 3) + '<ellipse cx="73" cy="102" rx="7" ry="4.5" fill="#ff7a7a" opacity="0.35"/>') +
      line('M97,97 Q100,100 103,97', dk(k.skin, 0.3), 2.2) +
      '<path d="M88,106 Q100,118 112,106 Q100,111 88,106 Z" fill="#8a3a2e" stroke="' + INK + '" stroke-width="2.2" stroke-linejoin="round"/>';
  }
  var CAP = 'M58,86 Q52,40 100,37 Q148,40 142,86 Q136,62 118,56 Q100,62 82,56 Q64,62 58,86 Z';
  var CAP_PART = 'M58,86 Q52,40 100,37 Q148,40 142,86 Q138,62 122,55 Q108,52 100,58 Q92,52 78,55 Q62,62 58,86 Z';
  /* each style: back (behind the head), front (over the head). hat: true when a hat is on (puffs tuck under it) */
  var HAIR = {
    short: { label: 'short straight', back: function () { return ''; }, front: function (p, h) {
      return p.s('M58,84 Q52,40 100,37 Q148,40 142,84 Q138,62 124,58 Q106,62 80,58 Q64,64 58,84 Z', h) + p.s('M64,72 Q72,42 122,46 Q110,58 96,60 Q80,62 66,78 Z', h, 2.5); } },
    wavy: { label: 'wavy', back: function (p, h) {
      return p.s('M55,92 Q48,44 100,35 Q152,44 145,92 Q150,108 138,112 Q138,100 135,92 L65,92 Q62,100 62,112 Q50,108 55,92 Z', h); }, front: function (p, h) {
      return p.s('M56,90 Q50,40 100,35 Q150,40 144,90 Q140,72 130,66 Q122,57 110,62 Q100,53 90,62 Q78,57 70,66 Q60,72 56,90 Z', h) +
        line('M76,48 Q86,44 92,50', dk(h, 0.3), 2) + line('M112,46 Q122,44 128,52', dk(h, 0.3), 2); } },
    curly: { label: 'curly', back: function () { return ''; }, front: function (p, h) {
      var s = '', pts = [[58, 80], [60, 62], [70, 48], [85, 40], [100, 37], [115, 40], [130, 48], [140, 62], [142, 80]];
      pts.forEach(function (q) { s += p.e(q[0], q[1], 11, 11, h, 2.5); });
      s += '<path d="M64,80 Q60,48 100,46 Q140,48 136,80 Q126,60 100,58 Q74,60 64,80 Z" fill="' + p.paint(h) + '"/>';
      [[72, 52], [96, 44], [118, 48], [64, 70], [134, 68]].forEach(function (q) { s += line('M' + (q[0] - 4) + ',' + q[1] + ' q4,-5 8,0', dk(h, 0.35), 2); });
      return s; } },
    coily: { label: 'short coily', back: function () { return ''; }, front: function (p, h) {
      var s = p.s('M57,84 Q52,36 100,34 Q148,36 143,84 Q138,58 100,55 Q62,58 57,84 Z', h), i, x, y;
      for (i = 0; i < 26; i++) { x = 64 + (i * 37) % 72; y = 42 + (i * 13) % 16 + (Math.abs(x - 100) > 28 ? 10 : 0); s += line('M' + x + ',' + y + ' q2,-3 4,0', lt(h, 0.25), 1.8); }
      return s; } },
    puffs: { label: 'afro puffs', back: function (p, h, hat) {
      if (hat) return '';
      var s = '', i;
      [[60, 40], [140, 40]].forEach(function (c) {
        s += p.e(c[0], c[1], 23, 22, h);
        for (i = 0; i < 7; i++) s += line('M' + (c[0] - 12 + (i * 9) % 22) + ',' + (c[1] - 10 + (i * 7) % 20) + ' q2,-3 4,0', lt(h, 0.25), 1.8);
      });
      return s; }, front: function (p, h, hat) {
      return p.s(CAP_PART, h) + line('M100,40 V57', dk(h, 0.4), 2) + (hat ? '' : both('<ellipse cx="73" cy="53" rx="6" ry="4" fill="#ffd640" stroke="' + INK + '" stroke-width="2"/>')); } },
    braids: { label: 'braids', back: function (p, h) {
      var s = '', i;
      [52, 62].forEach(function (x, j) {
        for (i = 0; i < 7; i++) s += both(p.e(x + (i % 2 ? 1 : 0), 96 + i * 11 + j * 4, 6, 7, h, 2));
        s += both(p.e(x, 176 + j * 4, 4.5, 4.5, j ? '#ffc533' : '#3fb0e8', 2));
      });
      return s; }, front: function (p, h) { return p.s(CAP_PART, h) + line('M100,40 V57', dk(h, 0.4), 2); } },
    ponytail: { label: 'ponytail', back: function (p, h) {
      return p.s('M124,46 Q172,38 166,100 Q162,124 146,132 Q156,98 140,64 Z', h) + line('M150,70 Q158,92 152,116', dk(h, 0.3), 2) + p.e(132, 52, 6, 5, '#e8417a', 2); }, front: function (p, h) {
      return p.s('M58,86 Q52,40 100,37 Q148,40 142,86 Q138,62 120,56 Q96,60 76,58 Q62,64 58,86 Z', h) + line('M84,44 Q100,42 116,48', dk(h, 0.3), 2); } },
    shoulder: { label: 'longer straight', back: function (p, h) {
      return p.s('M54,92 Q46,40 100,34 Q154,40 146,92 L150,142 Q138,150 127,142 L130,100 H70 L73,142 Q62,150 50,142 Z', h) + line('M56,110 L57,138', dk(h, 0.3), 2) + line('M144,110 L143,138', dk(h, 0.3), 2); }, front: function (p, h) {
      return p.s('M56,92 Q50,38 100,35 Q150,38 144,92 Q143,74 138,68 Q120,62 100,66 Q80,62 62,68 Q57,74 56,92 Z', h) + line('M84,44 Q100,40 118,46', dk(h, 0.3), 2); } },
    pixie: { label: 'short pixie', back: function () { return ''; }, front: function (p, h) {
      return p.s('M58,84 Q52,38 100,35 Q148,38 142,84 Q140,64 128,58 Q108,66 86,58 Q68,60 62,72 Z', h) + p.s('M66,70 Q74,44 112,46 Q100,56 86,58 Q74,62 68,76 Z', h, 2.5) +
        '<rect x="118" y="52" width="16" height="7" rx="3.5" transform="rotate(-20 126 55)" fill="#ffd640" stroke="' + INK + '" stroke-width="2"/>'; } },
    pigtails: { label: 'pigtails', back: function (p, h) {
      return both(p.s('M58,74 Q28,84 32,120 Q36,134 46,126 Q42,104 60,90 Z', h) + line('M40,96 Q36,108 40,120', dk(h, 0.3), 2) + p.e(56, 80, 6, 6, '#3fb08a', 2)); }, front: function (p, h) {
      return p.s(CAP_PART, h) + line('M100,40 V57', dk(h, 0.4), 2); } }
  };

  /* --- the winter gear (each drawn on the same body, so it fits every child) --- */
  var GEAR = {
    snowPants: function (p, c) {
      return p.s('M64,194 H136 L134,296 Q118,300 104,296 L100,246 L96,296 Q82,300 66,296 Z', c.main) +
        both(p.s('M66,284 H97 V296 Q82,300 66,296 Z', c.accent, 2.5) + p.s('M72,250 Q84,246 94,250 L93,270 Q84,274 73,270 Z', c.accent, 2.5)) +
        both(p.s('M78,162 L84,124 L95,126 L90,162 Z', c.main, 2.5)) +
        p.s('M76,156 Q100,151 124,156 V202 H76 Z', c.main) +
        both(p.s('M79,154 H91 V164 H79 Z', c.accent, 2)) +
        p.s('M90,170 H110 V186 H90 Z', c.accent, 2.2) + line('M66,200 H134', dk(c.main, 0.3), 2);
    },
    /* side view: thick sole with tread, rounded toe pointing out, tall shaft, fluffy cuff. at: where the pair is mirrored */
    boots: function (p, c, at) {
      var s = p.s('M45,317 H100 V326 Q100,335 91,335 H53 Q45,335 45,326 Z', c.sole, 2.5), x;
      for (x = 52; x <= 94; x += 7) s += line('M' + x + ',329 v4', lt(c.sole, 0.4), 2);
      s += p.s('M72,256 H98 V318 H53 Q45,318 47,306 Q51,291 72,289 Z', c.main);
      s += line('M54,302 Q60,296 68,296', lt(c.main, 0.5), 3) + line('M72,292 V316', dk(c.main, 0.3), 2.2);
      s += p.s('M68,258 Q67,249 75,251 Q79,246 84,250 Q89,246 93,250 Q101,249 100,258 Q102,266 95,267 Q90,271 85,267 Q80,271 75,267 Q67,267 68,258 Z', c.cuff, 2.5);
      s += '<circle cx="76" cy="259" r="1.6" fill="' + dk(c.cuff, 0.25) + '"/><circle cx="85" cy="257" r="1.6" fill="' + dk(c.cuff, 0.25) + '"/><circle cx="93" cy="260" r="1.6" fill="' + dk(c.cuff, 0.25) + '"/>';
      return both(s, at);
    },
    /* the coat. mode: '' zipped, 'open' (zip at the bottom), or a class prefix (animated zip: <prefix>-wedge, <prefix>-pull) */
    coat: function (p, c, k, mode) {
      var q = dk(c.main, 0.25), s = '';
      s += both(p.s('M68,122 Q46,128 40,166 L34,212 Q47,218 60,212 L64,172 L74,150 Z', c.main) +
        line('M40,164 Q52,170 64,166', q, 2.2) + line('M37,190 Q49,196 62,190', q, 2.2) +
        p.s('M34,205 Q47,211 60,205 L60,216 Q47,222 34,216 Z', c.trim, 2.5));
      s += p.s('M64,120 Q100,110 136,120 L148,140 Q152,190 146,244 Q100,254 54,244 Q48,190 52,140 Z', c.main);
      s += line('M53,166 Q100,176 147,166', q, 2.5) + line('M51,196 Q100,206 149,196', q, 2.5) + line('M51,224 Q100,234 149,224', q, 2.5);
      s += p.s('M54,236 Q100,246 146,236 L146,244 Q100,254 54,244 Z', c.trim, 2.5);
      s += both(line('M62,212 L76,198', INK, 2.5));
      s += p.s('M78,114 Q100,126 122,114 L124,130 Q100,142 76,130 Z', c.trim, 2.5);
      s += line('M100,132 V249', dk(c.main, 0.45), 5) + line('M100,132 V249', '#e9e9e9', 2.6, ' stroke-dasharray="1.6 2.6" stroke-linecap="butt"');
      var wedge = '<path d="M84,122 L116,122 L100,250 Z" fill="' + p.paint(k ? k.shirt : '#ffffff') + '"/>' + line('M84,122 L100,250 L116,122', dk(c.main, 0.4), 2.5);
      var pull = '<rect x="95" y="130" width="10" height="15" rx="3" fill="#ececec" stroke="' + INK + '" stroke-width="2"/><circle cx="100" cy="140" r="1.8" fill="' + INK + '"/>';
      if (mode === 'open') s += wedge + '<g transform="translate(0 112)">' + pull + '</g>';
      else if (mode) s += '<g class="' + mode + '-wedge">' + wedge + '</g><g class="' + mode + '-pull">' + pull + '</g>';
      else s += pull;
      return s;
    },
    hat: function (p, c) {
      var s = p.s('M54,70 Q54,22 100,19 Q146,22 146,70 Z', c.main) + line('M58,44 Q100,32 142,44', c.accent, 7);
      s += p.s('M50,60 Q100,52 150,60 L150,78 Q100,70 50,78 Z', c.accent, 2.5);
      for (var x = 58; x <= 142; x += 9) s += line('M' + x + ',' + (60 - (1 - Math.pow((x - 100) / 50, 2)) * 7 + 3) + ' v10', dk(c.accent, 0.2), 1.8);
      s += p.s('M100,4 q6,-3 9,3 q7,0 6,8 q5,5 -1,10 q0,7 -8,6 q-4,5 -11,0 q-8,1 -8,-7 q-6,-4 -1,-10 q-1,-8 7,-8 q3,-5 7,-2 Z', c.accent, 2.5);
      return s;
    },
    scarf: function (p, c) {
      var s = p.s('M74,116 Q100,134 126,116 L128,134 Q100,154 72,134 Z', c.main) + line('M88,124 L86,142', c.accent, 4) + line('M112,124 L114,142', c.accent, 4);
      s += p.s('M106,134 L124,134 L129,198 L109,200 Z', c.main) + line('M107,156 L126,155', c.accent, 5) + line('M108,178 L127,177', c.accent, 5);
      for (var x = 111; x <= 127; x += 4) s += line('M' + x + ',' + (199.5 - (x - 109) * 0.1) + ' v8', dk(c.main, 0.15), 2.2);
      s += p.e(115, 136, 9, 7, c.main, 2.5);
      return s;
    },
    mittens: function (p, c, at) {   /* at: where the pair is mirrored (200 on a child; closer together on their own) */
      return both(p.s('M60,216 Q70,218 68,228 Q66,236 59,231 Z', c.main, 2.5) +
        p.s('M40,212 H62 V228 Q62,242 51,242 Q40,242 40,228 Z', c.main) +
        p.s('M39,206 H63 V215 H39 Z', c.accent, 2.5) + '<circle cx="51" cy="228" r="3" fill="' + c.accent + '"/>', at);
    },
    gloves: function (p, c, at) {
      var s = p.s('M60,216 Q69,218 67,227 Q65,234 59,230 Z', c.main, 2.5), i;
      for (i = 0; i < 4; i++) s += p.s('M' + (41 + i * 5) + ',224 V' + (236 - Math.abs(i - 1.5) * 2) + ' Q' + (43.5 + i * 5) + ',' + (241 - Math.abs(i - 1.5) * 2) + ' ' + (46 + i * 5) + ',' + (236 - Math.abs(i - 1.5) * 2) + ' V224 Z', c.main, 2);
      s += p.s('M41,210 H61 V228 H41 Z', c.main, 2.5) + p.s('M40,205 H62 V213 H40 Z', c.accent, 2.5);
      return both(s, at);
    }
  };

  /* --- a whole child --- wear: { snowPants, boots, coat, coatOpen, hat, scarf, mittens, gloves } (each a colour set, or left out).
     anim: a class prefix ('dm', 'sr') that wraps each piece (<prefix>-pants, -boots, -coat, -mitts, -scarf, -hat) for the CSS animations */
  function glasses(k) {
    var f = k.glasses === true ? INK : k.glasses;
    return both('<circle cx="84" cy="90" r="11.5" fill="#ffffff" fill-opacity="0.22" stroke="' + f + '" stroke-width="3"/>' + line('M72.5,88 L61,85', f, 2.6)) +
      line('M95.5,89 Q100,85 104.5,89', f, 2.6);
  }
  function kidSVG(k, wear, label, anim) {
    var p = new Pic(), w = wear || {}, H = HAIR[k.hair], s = '';
    function g(name, x) { return anim ? '<g class="' + anim + '-' + name + '">' + x + '</g>' : x; }
    s += shadow() + pantsLegs(p, k);
    if (w.boots) s += g('boots', GEAR.boots(p, w.boots));
    s += sleeves(p, k) + neck(p, k) + shirt(p, k);
    if (w.snowPants) s += g('pants', GEAR.snowPants(p, w.snowPants));
    if (w.coat) s += g('coat', GEAR.coat(p, w.coat, k, anim || (w.coatOpen ? 'open' : '')));
    s += hands(p, k);
    if (w.mittens) s += g('mitts', GEAR.mittens(p, w.mittens)); else if (w.gloves) s += g('mitts', GEAR.gloves(p, w.gloves));
    if (w.scarf) s += g('scarf', GEAR.scarf(p, w.scarf));
    s += H.back(p, k.hairColor, !!w.hat) + head(p, k) + face(k) + (k.glasses ? glasses(k) : '') + H.front(p, k.hairColor, !!w.hat);
    if (w.hat) s += g('hat', '<g transform="translate(0 -5)">' + GEAR.hat(p, w.hat) + '</g>');   /* sits a little higher on a head, clear of the eyebrows and glasses */
    return p.svg('22 -8 156 353', s, label);
  }
  function gearSVG(kind, c, vb, label) { var p = new Pic(); return p.svg(vb, GEAR[kind](p, c, kind === 'mittens' || kind === 'gloves' ? 144 : undefined), label); }

  /* --- settings the app can pick from --- */
  var SKIN = { light: '#f9dcc8', fair: '#f0c4a2', tan: '#dba476', olive: '#c48a5a', medium: '#a6683e', brown: '#865231', deep: '#6a3e25', deeper: '#52301c' };
  var HAIRCOL = { black: '#1f1a17', darkBrown: '#3a2418', brown: '#7a4a24', auburn: '#9c3f1e', red: '#c4552b', blond: '#e5be62', lightBrown: '#a4703f' };
  var SHIRTS = ['#ff8fb1', '#3fb08a', '#ffc533', '#2f74d0', '#8b5cf6', '#ff6b5a', '#4fb4e8', '#ff8a3d', '#9ccf4a', '#e8417a', '#2fb5a0'];
  var PANTS = ['#5b6bd6', '#4a4540', '#8b5cf6', '#7a4e32', '#2a6f6a', '#3b4a6b', '#e8417a', '#2f5f9e', '#6b4a8a', '#3a5a40', '#4a4540'];
  var KIDS = [
    { skin: SKIN.fair, skinName: 'light', hair: 'ponytail', hairColor: HAIRCOL.brown, shirt: SHIRTS[0], stripe: '#fff', pants: PANTS[0], socks: '#ffffff' },
    { skin: SKIN.deep, skinName: 'deep brown', hair: 'coily', hairColor: HAIRCOL.black, shirt: SHIRTS[1], pants: PANTS[1], socks: '#ffd640' },
    { skin: SKIN.medium, skinName: 'medium brown', hair: 'puffs', hairColor: HAIRCOL.darkBrown, shirt: SHIRTS[2], pants: PANTS[2], socks: '#ff8fb1' },
    { skin: SKIN.light, skinName: 'light', hair: 'short', hairColor: HAIRCOL.blond, shirt: SHIRTS[3], stripe: '#ffd640', pants: PANTS[3], socks: '#e8eef5' },
    { skin: SKIN.deeper, skinName: 'deep brown', hair: 'braids', hairColor: HAIRCOL.black, shirt: SHIRTS[4], pants: PANTS[4], socks: '#ffffff' },
    { skin: SKIN.tan, skinName: 'tan', hair: 'wavy', hairColor: HAIRCOL.darkBrown, shirt: SHIRTS[5], pants: PANTS[5], socks: '#4fb4e8' },
    { skin: SKIN.light, skinName: 'light', hair: 'pigtails', hairColor: HAIRCOL.red, shirt: SHIRTS[6], stripe: '#fff', pants: PANTS[6], socks: '#ffd640' },
    { skin: SKIN.brown, skinName: 'brown', hair: 'curly', hairColor: HAIRCOL.darkBrown, shirt: SHIRTS[7], pants: PANTS[7], socks: '#ffffff' },
    { skin: SKIN.olive, skinName: 'olive', hair: 'shoulder', hairColor: HAIRCOL.black, shirt: SHIRTS[8], pants: PANTS[8], socks: '#ffffff' },
    { skin: SKIN.deep, skinName: 'deep brown', hair: 'pixie', hairColor: HAIRCOL.black, shirt: SHIRTS[9], stripe: '#ffd640', pants: PANTS[9], socks: '#4fb4e8' },
    { skin: SKIN.fair, skinName: 'light', hair: 'wavy', hairColor: HAIRCOL.auburn, glasses: '#2f5f9e', shirt: SHIRTS[10], pants: PANTS[10], socks: '#ff8fb1' }
  ];
  var SETS = {
    snowPants: [{ main: '#3b6fd6', accent: '#ffcf3a' }, { main: '#e0457b', accent: '#7a2dd1' }, { main: '#2f9e57', accent: '#ff8a3d' }],
    boots: [{ main: '#d8402f', cuff: '#fff4dc', sole: '#4a4540' }, { main: '#6b46c1', cuff: '#e6f2ff', sole: '#2f2b3a' }, { main: '#2f86c8', cuff: '#ffe3a3', sole: '#3b3b3b' }],
    coat: [{ main: '#ff8a3d', trim: '#2f74d0' }, { main: '#2f74d0', trim: '#ffd640' }, { main: '#8b5cf6', trim: '#3fb08a' }],
    hat: [{ main: '#e8417a', accent: '#fff4dc' }, { main: '#2f9e57', accent: '#ffd640' }, { main: '#2f74d0', accent: '#ff6b5a' }],
    scarf: [{ main: '#ffc533', accent: '#e8417a' }, { main: '#ff6b5a', accent: '#fff4dc' }, { main: '#3fb08a', accent: '#2f74d0' }],
    mittens: [{ main: '#ff6b5a', accent: '#fff4dc' }, { main: '#3fb08a', accent: '#2f74d0' }, { main: '#ffc533', accent: '#e8417a' }],
    gloves: [{ main: '#5b6bd6', accent: '#ffd640' }, { main: '#e8417a', accent: '#ffffff' }, { main: '#4a4540', accent: '#ff8a3d' }]
  };
  function fullSet(i) {
    var w = { snowPants: SETS.snowPants[i % 3], boots: SETS.boots[(i + 1) % 3], coat: SETS.coat[(i + 2) % 3], hat: SETS.hat[i % 3], scarf: SETS.scarf[(i + 1) % 3] };
    if (i % 2) w.gloves = SETS.gloves[i % 3]; else w.mittens = SETS.mittens[i % 3];
    return w;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function randomKid() {
    var sk = pick(Object.keys(SKIN));
    return { skin: SKIN[sk], skinName: sk, hair: pick(Object.keys(HAIR)), hairColor: HAIRCOL[pick(Object.keys(HAIRCOL))], shirt: pick(SHIRTS), stripe: Math.random() < 0.3 ? '#ffffff' : '', pants: pick(PANTS), socks: pick(['#ffffff', '#ffd640', '#4fb4e8', '#ff8fb1']), glasses: Math.random() < 0.2 ? pick([true, '#2f5f9e', '#c4402f']) : false };
  }
  function cap(k) { return HAIR[k.hair].label + ' hair, ' + k.skinName + ' skin' + (k.glasses ? ', glasses' : ''); }

  /* --- fill the page (text goes in as text, never as markup) --- */
  function fig(svg, caption) {
    var f = document.createElement('figure'); f.className = 'card'; f.innerHTML = svg;
    if (caption) { var c = document.createElement('figcaption'); c.textContent = caption; f.appendChild(c); }
    return f;
  }
  function fill() {
    var kids = document.getElementById('kids'), dressed = document.getElementById('dressed'), gear = document.getElementById('gear');
    KIDS.forEach(function (k, i) {
      kids.appendChild(fig(kidSVG(k, null, 'Child ' + (i + 1) + ' in indoor clothes'), cap(k)));
      dressed.appendChild(fig(kidSVG(k, fullSet(i), 'Child ' + (i + 1) + ' in full winter gear'), (i % 2 ? 'gloves' : 'mittens')));
    });
    [['snowPants', 'Snow pants (with straps)', '52 116 96 198'], ['boots', 'Boots (a pair, side view)', '40 242 120 96'], ['coat', 'Puffy coat with a zipper', '28 104 144 154'],
     ['hat', 'Knit hat', '44 0 112 84'], ['scarf', 'Scarf', '64 108 72 104'], ['mittens', 'Mittens', '30 198 84 50'], ['gloves', 'Gloves', '30 198 84 50']].forEach(function (g) {
      var row = document.createElement('div'), h = document.createElement('h3'), v = document.createElement('div');
      row.className = 'gearrow'; h.textContent = g[1]; v.className = 'vars';
      SETS[g[0]].forEach(function (c, j) { var d = document.createElement('div'); d.innerHTML = gearSVG(g[0], c, g[2], g[1] + ', colours ' + (j + 1)); v.appendChild(d); });
      row.appendChild(h); row.appendChild(v); gear.appendChild(row);
    });
    var demoKid = KIDS[2];
    document.getElementById('demo').appendChild(fig(kidSVG(demoKid, { boots: SETS.boots[0], snowPants: SETS.snowPants[0], coat: SETS.coat[1] }, 'Snow pants slide on, then the coat zips up', 'dm')));
    /* 5. the lesson's six dressing steps, one picture each, then the same steps as one replay */
    var sk = KIDS[10], SW = { snowPants: SETS.snowPants[1], boots: SETS.boots[0], coat: SETS.coat[1], hat: SETS.hat[0], scarf: SETS.scarf[0], mittens: SETS.mittens[1] };
    var STEPS = [['1 Snow pants', ['snowPants']], ['2 Boots', ['boots']], ['3 Coat', ['coat', 'coatOpen']], ['4 Zip up the coat', ['zip']], ['5 Hat and scarf', ['hat', 'scarf']], ['6 Mittens', ['mittens']]];
    var on = {}, steps = document.getElementById('steps');
    STEPS.forEach(function (st) {
      st[1].forEach(function (k) { if (k === 'zip') delete on.coatOpen; else on[k] = k === 'coatOpen' ? true : SW[k]; });
      steps.appendChild(fig(kidSVG(sk, Object.assign({}, on), 'Step ' + st[0]), st[0]));
    });
    document.getElementById('replay').appendChild(fig(kidSVG(sk, SW, 'The six dressing steps, one after another', 'sr')));
    var box = document.getElementById('random');
    function roll() {
      var k = randomKid(), w = fullSet(Math.floor(Math.random() * 6));
      box.textContent = '';
      box.appendChild(fig(kidSVG(k, null, 'A random child'), cap(k)));
      box.appendChild(fig(kidSVG(k, w, 'The same child, dressed for snow'), 'dressed'));
    }
    document.getElementById('rollBtn').addEventListener('click', roll);
    roll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
})();
