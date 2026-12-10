/* Clean skin switch.
   A case study opened with ?view=clean gets the readable "clean" stylesheet on top of its
   8-bit styles. Without that parameter this script does nothing, so the live site is unchanged. */
(function () {
    if (!/(?:^|&)view=clean(?:&|$)/.test(location.search.slice(1))) return;

    var root = document.documentElement;
    root.classList.add('clean');
    var level = location.pathname.match(/portfolio-level-(\d+)/i);
    if (level) root.setAttribute('data-page', 'level-' + level[1]);

    // Written by the parser, so the page never paints in the 8-bit skin first.
    document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Source+Sans+Pro:wght@400;600;700&display=swap">' +
        '<link rel="stylesheet" href="/Portfolio-Website/clean.css">' +
        '<meta name="robots" content="noindex">');

    // "Back to Portfolio" should return to the clean homepage, not the 8-bit one.
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('a[href="/"]').forEach(function (link) {
            link.setAttribute('href', '/Portfolio-Website/portfolio-draft.html');
        });
    });
})();
