/* Shared behaviour for case study pages. Loaded at the end of <body>.
   1. Footer year
   2. Before/after slider (.cs-compare)
   3. Arrows on annotated screenshots (.cs-shot)
   4. Portrait switch (.cs-portrait): photo or 8-bit drawing */
(function () {
    // 1. Footer year
    var year = document.getElementById('current-year');
    if (year) year.textContent = new Date().getFullYear();

    // 4. Portrait switch: the small button on the homepage portrait swaps the photo for the
    //    8-bit drawing and back. The button stays hidden when this script does not run.
    document.querySelectorAll('.cs-portrait').forEach(function (portrait) {
        var button = portrait.querySelector('.cs-portrait-switch');
        if (!button) return;
        button.hidden = false;
        button.addEventListener('click', function () {
            var pixel = portrait.classList.toggle('is-8bit');
            button.setAttribute('aria-pressed', pixel ? 'true' : 'false');
            button.textContent = pixel ? 'Real me' : '8-bit me';
        });
    });

    // 2. Before/after slider: the range input sets how much of the "after" picture shows.
    document.querySelectorAll('.cs-compare').forEach(function (box) {
        var range = box.querySelector('.cs-compare-range');
        if (!range) return;
        function update() {
            box.style.setProperty('--reveal', range.value + '%');
            range.setAttribute('aria-valuetext', range.value + '% after view');
        }
        range.addEventListener('input', update);
        update();
    });

    // 3. Arrows. Each note in .cs-pin-list gets an arrow to the .cs-pin in the same position.
    //    The pins are placed in the page with left/top percentages of the picture, so the
    //    arrows stay accurate at any size. When the notes sit above or below the picture
    //    (narrow screens) no arrows are drawn and the numbered pins show instead.
    var SVG = 'http://www.w3.org/2000/svg';
    var HEAD = 13;      // arrowhead length
    var HALF = 7;       // half the arrowhead width

    function el(name, attrs) {
        var node = document.createElementNS(SVG, name);
        Object.keys(attrs).forEach(function (key) { node.setAttribute(key, attrs[key]); });
        return node;
    }

    function permutations(list) {
        if (list.length < 2) return [list];
        var out = [];
        list.forEach(function (item, i) {
            permutations(list.slice(0, i).concat(list.slice(i + 1))).forEach(function (rest) {
                out.push([item].concat(rest));
            });
        });
        return out;
    }

    function between(value, a, b) {
        return value > Math.min(a, b) && value < Math.max(a, b);
    }

    // How many times do the arrows cross each other with this choice of lanes?
    function crossings(arrows, lanes) {
        var count = 0;
        arrows.forEach(function (a, i) {
            arrows.forEach(function (b, j) {
                if (i === j) return;
                // a's vertical run against b's two horizontal runs
                if (between(b.sy, a.sy, a.ty) && between(lanes[i], b.sx, lanes[j])) count++;
                if (between(b.ty, a.sy, a.ty) && between(lanes[i], lanes[j], b.tx)) count++;
            });
        });
        return count;
    }

    function draw(shot) {
        var frame = shot.querySelector('.cs-shot-frame');
        var list = shot.querySelector('.cs-pin-list');
        var notes = shot.querySelectorAll('.cs-pin-list li');
        var pins = shot.querySelectorAll('.cs-pin');
        var svg = shot.querySelector('.cs-arrows');
        if (!frame || !list) return;
        if (!svg) {
            svg = el('svg', { 'class': 'cs-arrows', 'aria-hidden': 'true', focusable: 'false' });
            shot.appendChild(svg);
        }
        svg.textContent = '';
        shot.classList.remove('has-arrows');

        var box = shot.getBoundingClientRect();
        var pic = frame.getBoundingClientRect();
        var text = list.getBoundingClientRect();
        var notesOnLeft = text.right <= pic.left + 1;
        var notesOnRight = text.left >= pic.right - 1;
        if ((!notesOnLeft && !notesOnRight) || !notes.length || notes.length !== pins.length) return;

        // Where each pin sits, measured while the pins are still visible.
        var targets = Array.prototype.map.call(pins, function (pin) {
            var r = pin.getBoundingClientRect();
            return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top };
        });

        shot.classList.add('has-arrows');

        var arrows = Array.prototype.map.call(notes, function (note, i) {
            var r = note.getBoundingClientRect();
            return {
                sx: (notesOnLeft ? r.right : r.left) - box.left,
                sy: Math.round(r.top + r.height / 2 - box.top),
                tx: targets[i].x,
                ty: Math.round(targets[i].y)
            };
        });

        // Evenly spaced lanes in the gap between the notes and the picture.
        var gapStart = (notesOnLeft ? text.right : pic.right) - box.left;
        var gapEnd = (notesOnLeft ? pic.left : text.left) - box.left;
        var step = (gapEnd - gapStart) / (arrows.length + 1);
        var slots = arrows.map(function (_, i) { return Math.round(gapStart + step * (i + 1)); });
        var best = slots, fewest = Infinity;
        permutations(slots).forEach(function (order) {
            var n = crossings(arrows, order);
            if (n < fewest) { fewest = n; best = order; }
        });

        arrows.forEach(function (a, i) {
            var dir = notesOnLeft ? 1 : -1;
            var end = a.tx - dir * HEAD;
            var path = 'M' + a.sx + ' ' + a.sy + 'H' + best[i] + 'V' + a.ty + 'H' + end;
            svg.appendChild(el('path', { 'class': 'cs-arrow-under', d: path }));
            svg.appendChild(el('path', { 'class': 'cs-arrow-line', d: path }));
            svg.appendChild(el('polygon', {
                'class': 'cs-arrow-head',
                points: a.tx + ',' + a.ty + ' ' + end + ',' + (a.ty - HALF) + ' ' + end + ',' + (a.ty + HALF)
            }));
        });
    }

    var shots = document.querySelectorAll('.cs-shot');
    if (!shots.length) return;

    var queued = false;
    function drawAll() {
        if (queued) return;
        queued = true;
        requestAnimationFrame(function () {
            queued = false;
            shots.forEach(draw);
        });
    }

    shots.forEach(draw);
    window.addEventListener('resize', drawAll);
    window.addEventListener('load', drawAll);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
})();
