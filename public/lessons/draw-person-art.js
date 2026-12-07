/* New Lessons: Draw a Person, the pictures. Loaded as its own file (never inline), before draw-person.js.
   window.WWDrawArt.personSVG(label): a friendly stick person with a smiling face, waving, in the same style as the other
   lesson pictures (dark outline #2a2118, 3 px outlines, round ends). */
(function () {
  'use strict';
  var INK = '#2a2118', LINE = '#2f74d0';
  function personSVG(label) {
    var aria = label ? ' role="img" aria-label="' + label + '"' : ' aria-hidden="true"';
    /* the marker lines: a dark edge under a bright stroke, like a crayon line on paper */
    function stick(d) {
      return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="' + d + '" fill="none" stroke="' + LINE + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return '<svg viewBox="0 0 200 240"' + aria + '>' +
      /* a little sparkle on each side */
      '<path d="M30,52 l4,10 10,4 -10,4 -4,10 -4,-10 -10,-4 10,-4 Z" fill="#ffc533" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<path d="M170,96 l3,7 7,3 -7,3 -3,7 -3,-7 -7,-3 7,-3 Z" fill="#ffc533" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
      stick('M100,92 V160') +                 /* body */
      stick('M100,110 L62,140') +             /* left arm, down */
      stick('M100,110 L140,74') +             /* right arm, waving */
      stick('M100,160 L70,206') + stick('M100,160 L130,206') +   /* legs */
      '<circle cx="58" cy="143" r="9" fill="#ffd9b8" stroke="' + INK + '" stroke-width="3"/>' +
      '<circle cx="144" cy="70" r="9" fill="#ffd9b8" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="62" cy="210" rx="15" ry="8" fill="#e8413a" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="138" cy="210" rx="15" ry="8" fill="#e8413a" stroke="' + INK + '" stroke-width="3"/>' +
      /* the head and a smiling face */
      '<circle cx="100" cy="60" r="32" fill="#ffd9b8" stroke="' + INK + '" stroke-width="3"/>' +
      '<ellipse cx="89" cy="54" rx="4.2" ry="5.4" fill="' + INK + '"/><ellipse cx="111" cy="54" rx="4.2" ry="5.4" fill="' + INK + '"/>' +
      '<circle cx="90.4" cy="52" r="1.5" fill="#fff"/><circle cx="112.4" cy="52" r="1.5" fill="#fff"/>' +
      '<ellipse cx="80" cy="67" rx="6" ry="3.6" fill="#ff9e9e" opacity="0.7"/><ellipse cx="120" cy="67" rx="6" ry="3.6" fill="#ff9e9e" opacity="0.7"/>' +
      '<path d="M86,68 Q100,82 114,68" fill="none" stroke="' + INK + '" stroke-width="3" stroke-linecap="round"/>' +
      '</svg>';
  }
  window.WWDrawArt = Object.freeze({ personSVG: personSVG });
})();
