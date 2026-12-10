/* Clean view switch.
   A case study opened with ?view=clean gets clean.css on top of the shared styles, which
   swaps its pixel headings for readable ones. Without that parameter this script does
   nothing, so the 8-bit site is unchanged. Load it in <head>, after the stylesheets. */
(function () {
    if (!/(?:^|&)view=clean(?:&|$)/.test(location.search.slice(1))) return;

    document.documentElement.classList.add('clean');
    document.write('<link rel="stylesheet" href="/Portfolio-Website/clean.css">' +
        '<meta name="robots" content="noindex">');

    // "Back to Portfolio" returns to the card-based homepage, not the 8-bit one.
    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('a[href="/"]').forEach(function (link) {
            link.setAttribute('href', '/Portfolio-Website/portfolio-draft.html');
        });
    });
})();
