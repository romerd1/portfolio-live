/* 8-bit view switch.
   Case studies show the clean view by default (readable headings, plain title). Opened with
   ?view=8bit, as the game and the 8-bit homepage do, they show pixel headings and the game
   title instead. Load this in <head>, after the stylesheets. */
(function () {
    if (!/(?:^|&)view=8bit(?:&|$)/.test(location.search.slice(1))) return;

    document.documentElement.classList.remove('clean');
    document.write('<meta name="robots" content="noindex">');

    // The browser tab shows the game title, and "Back to Portfolio" returns to the 8-bit homepage.
    document.addEventListener('DOMContentLoaded', function () {
        var gameTitle = document.querySelector('.title-game');
        if (gameTitle) document.title = gameTitle.textContent.trim() + ' - Dylan Romero';
        document.querySelectorAll('a[href="/"]').forEach(function (link) {
            link.setAttribute('href', '/8bit');
        });
    });
})();
