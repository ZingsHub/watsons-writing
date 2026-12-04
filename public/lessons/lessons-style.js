/* Art preview page for the New Lessons area (Winter Gear). Not part of the app: nothing links here. The art itself is in lessons-art.js. */
(function () {
  'use strict';
  var A = window.WWArt, kidSVG = A.kidSVG, gearSVG = A.gearSVG, KIDS = A.KIDS, SETS = A.SETS, fullSet = A.fullSet, randomKid = A.randomKid, cap = A.cap;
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
