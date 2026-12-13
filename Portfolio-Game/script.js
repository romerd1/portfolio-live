const canvas = document.getElementById('gameCanvas');
const ctx = canvas ? canvas.getContext('2d') : null;
const fireworksCanvas = document.getElementById('fireworksCanvas');
const fwCtx = fireworksCanvas ? fireworksCanvas.getContext('2d') : null;
const gameContainer = document.getElementById('game-container');
const startOverlay = document.getElementById('start-overlay');
const startButton = document.getElementById('startButton');
const portfolioModal = document.getElementById('portfolio-modal');
const modalPlaceholderText = document.getElementById('modal-placeholder-text');
const carouselContainer = document.getElementById('carousel-container');
const closePortfolioModalBtn = document.getElementById('close-portfolio-modal');
const powerBarContainer = document.getElementById('power-bar-container');
const powerBarLabel = document.getElementById('power-bar-label');
const powerBarFill = document.getElementById('power-bar-fill');
const completionModal = document.getElementById('completion-modal');
const closeCompletionModalBtn = document.getElementById('close-completion-modal');

if (!canvas || !ctx || !fireworksCanvas || !fwCtx || !gameContainer || !startOverlay || !startButton || !portfolioModal || !modalPlaceholderText || !carouselContainer || !closePortfolioModalBtn || !powerBarContainer || !powerBarLabel || !powerBarFill || !completionModal || !closeCompletionModalBtn) {
    console.error("Essential HTML elements not found!");
    if (document.body) document.body.innerHTML = '<h1 style="color:white;">Error: Game elements missing.</h1>';
} else {

    canvas.width = gameContainer.clientWidth;
    canvas.height = gameContainer.clientHeight;
    fireworksCanvas.width = gameContainer.clientWidth;
    fireworksCanvas.height = gameContainer.clientHeight;

    // --- Game Settings ---
    const gravity = 0.5;
    const moveSpeed = 5;
    const jumpStrength = 18;
    const groundLevel = canvas.height - 30;
    const interactionThreshold = 50; // Increased slightly for bigger cups

    const fireworkGravity = 0.1;
    const fireworkParticleCount = 80;
    const fireworkParticleLife = 90;

    const playerDisplayWidth = 80;
    const playerDisplayHeight = 80;

    // VISUAL CHANGE 1: Doubled coffee size
    const coffeeDrawSize = 60;

    // --- URL Configuration for easy updates ---
    // This object holds all external and internal links.
    // When you deploy your site, you can easily update these paths in one place.
    // I'm assuming your 'portfolio-website' folder is next to your 'Portfolio-Game' folder.
    const portfolioBaseUrl = '/Portfolio-Website/';
    const urls = {
        portfolioHome: '/', // The main portfolio homepage (the card-based site)
        portfolioLevel1: `${portfolioBaseUrl}portfolio-level-1.html?view=8bit`, // Direct link to the case study page for Level 1
        portfolioLevel2: `${portfolioBaseUrl}portfolio-level-2.html?view=8bit`, // Direct link to the case study page for Level 2
        portfolioLevel3: `${portfolioBaseUrl}portfolio-level-3.html?view=8bit`, // Direct link to the case study page for Level 3
        portfolioLevel4: `${portfolioBaseUrl}portfolio-level-4.html?view=8bit`, // Direct link to the case study page for Level 4
        linkedIn: 'https://www.linkedin.com/in/dylanromero/'
    };

    // --- Game State Variables ---
    let coffeePowerLevel = 0;
    const maxCoffeePower = 5;
    const collectedCupIds = new Set();
    let fireworkParticles = [];
    let allCupsCollectedTriggered = false;
    let isPaused = false;

    // --- Image Assets ---
    const characterImage = new Image();
    const coffeeImage = new Image();
    let characterImageLoaded = false;
    let coffeeImageLoaded = false;

    // --- Core Entities ---
    const player = {
        x: 50,
        y: groundLevel - playerDisplayHeight,
        width: playerDisplayWidth,
        height: playerDisplayHeight,
        vx: 0,
        vy: 0,
        sprite: characterImage,
        isJumping: false,
        isGrounded: false,
        facingRight: true,
        draw: function () {
            if (characterImageLoaded) {
                ctx.save();
                try {
                    if (!this.facingRight) {
                        ctx.scale(-1, 1);
                        ctx.translate(-this.x * 2 - this.width, 0);
                    }
                    ctx.drawImage(this.sprite, this.x, this.y, this.width, this.height);
                } catch (e) {
                    console.error("Error drawing player sprite:", e);
                    ctx.fillStyle = 'red';
                    ctx.fillRect(this.x, this.y, this.width, this.height);
                } finally {
                    ctx.restore();
                }
            } else {
                ctx.fillStyle = 'rgba(255, 0, 255, 0.5)';
                ctx.fillRect(this.x, this.y, this.width, this.height);
                ctx.strokeRect(this.x, this.y, this.width, this.height);
            }
        }
    };

    // VISUAL CHANGE 2: Changed platform color and removed blurry shadow for a crisper 8-bit look
    const platformColor = '#4a4a4a'; // Darker gray
    const platforms = [
        { x: 0, y: groundLevel, width: canvas.width, height: 10, color: 'transparent' },
        { x: 625, y: groundLevel - 360, width: 100, height: 20, color: platformColor },
        { x: 350, y: groundLevel - 150, width: 120, height: 20, color: platformColor },
        { x: 550, y: groundLevel - 220, width: 80, height: 20, color: platformColor },
        { x: 200, y: groundLevel - 300, width: 100, height: 20, color: platformColor },
    ];

    function drawPlatforms() {
        platforms.forEach(p => {
            if (p.color !== 'transparent') {
                ctx.fillStyle = p.color;
                ctx.fillRect(p.x, p.y, p.width, p.height);
                // Add a hard dark border instead of a soft shadow
                ctx.strokeStyle = '#222';
                ctx.lineWidth = 4;
                ctx.strokeRect(p.x + 2, p.y + 2, p.width - 4, p.height - 4);
                ctx.fillStyle = '#b9b9b9';
                ctx.fillRect(p.x + 4, p.y + 4, p.width - 8, 3);
            }
        });
    }

    const coffeeCups = [
        { id: 'portfolio', x: 400, y: 0, type: 'Portfolio', title: "Portfolio", isPlayerNearby: false, platformIndex: 2 },
        { id: 'tutorial', x: 180, y: 0, type: 'Tutorial', title: "Tutorial", isPlayerNearby: false, platformIndex: 0 },
        { id: 'about', x: 640, y: 0, type: 'About', title: "About me", isPlayerNearby: false, platformIndex: 1 },
        { id: 'funfacts', x: 235, y: 0, type: 'Fun facts', title: "Fun facts", isPlayerNearby: false, platformIndex: 4 },
        { id: 'boringwebsiteversion', x: 565, y: 0, type: 'Boring website version', title: "Boring website version", isPlayerNearby: false, platformIndex: 3 },
    ];

    function drawCoffeeCups() {
        if (!coffeeImageLoaded) return;

        // VISUAL CHANGE 3: Calculate floating offset based on time
        const floatOffset = Math.sin(Date.now() / 250) * 5;

        coffeeCups.forEach(cup => {
            ctx.font = '12px "Press Start 2P"';
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = 3;
            ctx.textAlign = 'center';

            const textX = cup.x + coffeeDrawSize / 2;
            // Adjust text Y based on float offset
            const textY = cup.y - 12 + floatOffset;
            ctx.strokeText(cup.title, textX, textY);
            ctx.fillText(cup.title, textX, textY);

            const drawX = cup.x;
            // Apply float offset to drawing position
            const drawY = cup.y + floatOffset;

            if (cup.isPlayerNearby) {
                ctx.strokeStyle = '#FFD700';
                ctx.lineWidth = 3;
                ctx.strokeRect(drawX - 4, drawY - 4, coffeeDrawSize + 8, coffeeDrawSize + 8); // Increased highlight box slightly
            }
            try {
                ctx.drawImage(coffeeImage, drawX, drawY, coffeeDrawSize, coffeeDrawSize);
            } catch (e) {
                ctx.fillStyle = 'red';
                ctx.fillRect(drawX, drawY, coffeeDrawSize, coffeeDrawSize);
            }
        });
    }

    // --- Controls & Inputs ---
    const keys = { left: false, right: false, up: false, enter: false };
    let gameHasStarted = false;

    window.addEventListener('keydown', (e) => {
        if (!gameHasStarted) return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(e.key)) {
            e.preventDefault();
        }
        switch (e.key) {
            case 'ArrowLeft':
            case 'a':
                keys.left = true;
                break;
            case 'ArrowRight':
            case 'd':
                keys.right = true;
                break;
            case ' ':
            case 'ArrowUp':
            case 'w':
                if (!player.isJumping && player.isGrounded) {
                    keys.up = true;
                }
                break;
            case 'Enter':
                if (!keys.enter) {
                    keys.enter = true;
                    handleInteraction();
                }
                break;
        }
    });

    window.addEventListener('keyup', (e) => {
        if (!gameHasStarted) return;
        switch (e.key) {
            case 'ArrowLeft':
            case 'a':
                keys.left = false;
                break;
            case 'ArrowRight':
            case 'd':
                keys.right = false;
                break;
            case ' ':
            case 'ArrowUp':
            case 'w':
                keys.up = false;
                player.isJumping = false;
                break;
            case 'Enter':
                keys.enter = false;
                break;
        }
    });

    function handleInteraction() {
        let interacted = false;
        const playerCenterX = player.x + player.width / 2;
        const playerCenterY = player.y + player.height / 2;

        coffeeCups.forEach(cup => {
            if (cup.isPlayerNearby) {
                const cupCenterX = cup.x + coffeeDrawSize / 2;
                const cupCenterY = cup.y + coffeeDrawSize / 2;
                const dx = playerCenterX - cupCenterX;
                const dy = playerCenterY - cupCenterY;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < interactionThreshold && !interacted) {
                    showPortfolioModal(cup.type, cup.title);
                    if (!collectedCupIds.has(cup.id) && coffeePowerLevel < maxCoffeePower) {
                        collectedCupIds.add(cup.id);
                        coffeePowerLevel++;
                        updatePowerBarDisplay();
                        triggerPowerBarEffect();

                        if (coffeePowerLevel === maxCoffeePower && !allCupsCollectedTriggered) {
                            allCupsCollectedTriggered = true;
                        }
                    }
                    interacted = true;
                }
            }
        });
    }

    function rectCollision(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y;
    }

    // --- Portfolio Modal & Carousel Logic ---
    let currentSlideIndex = 0;

    function showSlide(index) {
        const slides = document.querySelectorAll('.carousel-slide');
        const totalSlides = slides ? slides.length : 0;

        if (!slides || totalSlides === 0) return;

        if (index >= totalSlides) {
            currentSlideIndex = 0;
        } else if (index < 0) {
            currentSlideIndex = totalSlides - 1;
        } else {
            currentSlideIndex = index;
        }

        slides.forEach(slide => slide.classList.remove('active'));
        if (slides[currentSlideIndex]) {
            slides[currentSlideIndex].classList.add('active');
        }
    }

    window.changeSlide = function (n) {
        showSlide(currentSlideIndex + n);
    };

    // --- Modal System & Data ---
    if (carouselContainer) {
        carouselContainer.innerHTML = `
            <div class="carousel-slide">
                <div class="text-content" style="text-align:center; padding: 20px;">
                    <h2 style="margin-bottom: 20px; line-height: 1.4;">Level 1 - Grading Gauntlet</h2>
                    <img src="images/UW-building.png" alt="8-bit university building" style="margin: 0 auto 20px auto; max-height: 200px; border: 4px solid #333; box-shadow: 4px 4px 0 #000;">
                    <p>Teaching content design at the University of Washington</p>
                    <br>
                    <a href="${urls.portfolioLevel1}" target="_blank" rel="noopener noreferrer" class="warp-btn">Warp to Location*</a>
                </div>
            </div>
            <div class="carousel-slide">
                <div class="text-content" style="text-align:center; padding: 20px;">
                    <h2 style="margin-bottom: 20px; line-height: 1.4;">Level 2 - Agentic Opportunity</h2>
                    <img src="images/ai-transformation-8bit.png" alt="8-bit image of a happy person with robotic AI gloves on" style="margin: 0 auto 20px auto; max-height: 200px; border: 4px solid #333; box-shadow: 4px 4px 0 #000;">
                    <p>Turning office hours into an AI knowledge engine</p>
                    <br>
                    <a href="${urls.portfolioLevel2}" target="_blank" rel="noopener noreferrer" class="warp-btn">Warp to Location*</a>
                </div>
            </div>
            <div class="carousel-slide">
                <div class="text-content" style="text-align:center; padding: 20px;">
                    <h2 style="margin-bottom: 20px; line-height: 1.4;">Level 3 - Consensus Canyon Crossing</h2>
                    <img src="images/microsoft-community-8bit.png" alt="8-bit microsoft logo with connected profile headshots" style="margin: 0 auto 20px auto; max-height: 200px; border: 4px solid #333; box-shadow: 4px 4px 0 #000;">
                    <p>Building a content design community across Microsoft</p>
                    <br>
                    <a href="${urls.portfolioLevel3}" target="_blank" rel="noopener noreferrer" class="warp-btn">Warp to Location*</a>
                </div>
            </div>
            <div class="carousel-slide">
                <div class="text-content" style="text-align:center; padding: 20px;">
                    <h2 style="margin-bottom: 20px; line-height: 1.4;">Level 4 - Making AI spend legible</h2>
                    <img src="images/ai-spend-8bit.png" alt="8-bit dashboard of AI spend with a magnifying glass over one bar, a coin and a cost label" style="margin: 0 auto 20px auto; max-height: 200px; border: 4px solid #333; box-shadow: 4px 4px 0 #000;">
                    <p>Content design for an enterprise AI cost, usage and access app, so business leaders could trust what every number meant.</p>
                    <br>
                    <a href="${urls.portfolioLevel4}" target="_blank" rel="noopener noreferrer" class="warp-btn">Warp to Location*</a>
                </div>
            </div>
            <a class="prev-slide" onclick="changeSlide(-1)">&#10094;</a>
            <a class="next-slide" onclick="changeSlide(1)">&#10095;</a>
            <div style="text-align: center; margin-top: 25px; padding-bottom: 10px;">
                <span style="font-size: 0.8rem; color: #666; font-family: sans-serif; font-style: italic;">*i.e. my website where it's easy to view my work</span>
            </div>
        `;
    }

    // --- Fun facts: one at a time, with arrows to move between them ---
    // To add a fact, add a line to this list.
    const funFacts = [
        "Donkey Kong is often credited as the first platformer, but the lesser-known game called Space Panic is the real OG (released about a year earlier in 1980). In that game you could climb ladders, but you couldn't jump. 40+ years later, Dylan Romero's portfolio finally added the ability to jump. You're welcome.",
        "Jump through the top of the screen for an easter egg.",
        "This isn't my first game. Before Microsoft, I designed games for Big Fish Games, including Caribbean Hideaway.",
        "I was once the marketing director of a sandal company. Revenue grew 400% in two years, and I still ended up writing notifications for a living.",
        "Those notifications add up: guidelines I wrote at Microsoft cover more than 100 billion impressions a month. If one has ever interrupted you, I'm sorry. Mostly."
    ];
    let currentFactIndex = 0;

    function showFact(index) {
        const text = modalPlaceholderText.querySelector('.fact-text');
        const count = modalPlaceholderText.querySelector('.fact-count');
        if (!text || !count) return;
        currentFactIndex = (index + funFacts.length) % funFacts.length;
        text.textContent = funFacts[currentFactIndex];
        text.classList.remove('is-new');
        void text.offsetWidth;   // restart the fade
        text.classList.add('is-new');
        count.textContent = `${currentFactIndex + 1} / ${funFacts.length}`;
    }

    modalPlaceholderText.addEventListener('click', (event) => {
        const button = event.target.closest('[data-fact-step]');
        if (button) showFact(currentFactIndex + Number(button.dataset.factStep));
    });

    const modalContentMap = {
        'Tutorial': {
            layout: 'block',
            html: `<div class="text-content"><h2>How to Play</h2><p>Don't worry, this customer journey is as advertised! If you figured out how to get here, you already know how to play the game. Good design leverages existing mental models. In this case I'm using <a href="https://www.nngroup.com/articles/skeuomorphism/" target="_blank" rel="noopener noreferrer">skeuomorphism</a> as a well-established model for digital navigation. (Don't get me started on the pros and cons of skeuomorphism.)</p></div>`
        },
        'About': {
            layout: 'flex',
            classes: ['flex-layout'],
            html: `<div class="text-content"><h2>Dylan Romero</h2><p><h3>UX Leader | Content Designer/Engineer | Ex-Professor | AI Spelunker | <a href="${urls.linkedIn}" target="_blank" rel="noopener noreferrer">LinkedIn</a></h3></p><p>Howdy! I'm the kind of guy who will add a skateboard to my game character to avoid spending extra time creating a sprite sheet. Do I skate? No; I barely know what an ollie is.</p><p>So why would I do that? Because I ruthlessly prioritize my time to focus on customer needs (that's you!), business outcomes (currently for Microsoft), and learning through play (AI + portfolio + game? Yes please!).</p><p>As a content design leader, I love spreading the joy of learning, which I balance out with scorn for patterns and practices that erode trust and make UX a bummer for customers.</p><p>I love doing this so much that <a href="https://commlead.uw.edu/person/dylan-romero/">I teach a content design class</a> at the Communication Leadership masters program at the University of Washington, where students laugh at my jokes solely because they're funny and not because I hold power over their grades.</p></div><div class="image-content"><img src="/Portfolio-Game/images/dylan-about-me.PNG" alt="Dylan Romero"></div>`
        },
        'Fun facts': {
            layout: 'block',
            html: (title) => `<div class="text-content fact-carousel"><h2>${title}</h2><p class="fact-text" aria-live="polite"></p><div class="fact-controls"><button type="button" class="fact-btn" data-fact-step="-1" aria-label="Previous fact">&#10094;</button><span class="fact-count"></span><button type="button" class="fact-btn" data-fact-step="1" aria-label="Next fact">&#10095;</button></div></div>`
        },
        'Boring website version': {
            layout: 'block',
            html: (title) => `<div class="text-content"><h2>${title}</h2><p>It's not all fun and games: view my <a href="${urls.portfolioHome}" target="_blank" rel="noopener noreferrer">standard portfolio website</a> or my super professional <a href="${urls.linkedIn}" target="_blank" rel="noopener noreferrer">LinkedIn</a> page.</p></div>`
        }
    };

    function showPortfolioModal(contentType, title) {
        if (!portfolioModal || !carouselContainer || !modalPlaceholderText) return;

        carouselContainer.style.display = 'none';
        modalPlaceholderText.style.display = 'none';
        modalPlaceholderText.innerHTML = '';
        modalPlaceholderText.classList.remove('flex-layout');

        if (contentType === 'Portfolio') {
            carouselContainer.style.display = 'block';
            showSlide(0);
        } else {
            const contentData = modalContentMap[contentType];
            if (contentData) {
                modalPlaceholderText.innerHTML = typeof contentData.html === 'function' ? contentData.html(title) : contentData.html;
                modalPlaceholderText.style.display = contentData.layout;
                if (contentData.classes) {
                    modalPlaceholderText.classList.add(...contentData.classes);
                }
                if (contentType === 'Fun facts') {
                    showFact(0);
                }
            } else {
                modalPlaceholderText.innerHTML = `<div class="text-content"><h2>${title}</h2><p>Content coming soon for the ${title} section!</p></div>`;
                modalPlaceholderText.style.display = 'block';
            }
        }
        isPaused = true;
        portfolioModal.style.display = "flex";
    }

    function hidePortfolioModal() {
        if (!portfolioModal || !carouselContainer || !modalPlaceholderText) return;
        portfolioModal.style.display = "none";
        carouselContainer.style.display = 'none';
        modalPlaceholderText.style.display = 'none';
        isPaused = false;
        lastTime = performance.now();

        if (allCupsCollectedTriggered) {
            startFireworks();
            showCompletionModal();
        }
    }

    if (closePortfolioModalBtn) {
        closePortfolioModalBtn.onclick = hidePortfolioModal;
    }

    function showCompletionModal() {
        if (completionModal) {
            completionModal.style.display = 'flex';
            isPaused = true;
        }
    }

    function hideCompletionModal() {
        if (completionModal) {
            completionModal.style.display = 'none';
            isPaused = false;
            lastTime = performance.now();
        }
    }

    if (closeCompletionModalBtn) {
        closeCompletionModalBtn.onclick = hideCompletionModal;
    }

    window.addEventListener('click', function (event) {
        if (event.target == portfolioModal) {
            hidePortfolioModal();
        } else if (event.target == completionModal) {
            hideCompletionModal();
        }
    });

    // --- Fireworks System ---
    function startFireworks() {
        fireworkParticles = [];
        const centerX = canvas.width / 2;
        const centerY = 100;
        const colors = ['#FFD700', '#FF6347', '#ADFF2F', '#87CEEB', '#DA70D6', '#FFFFFF'];

        for (let i = 0; i < fireworkParticleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 4 + 1;
            fireworkParticles.push({
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - Math.random() * 2,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: fireworkParticleLife + Math.random() * 30
            });
        }
    }

    function updateFireworks() {
        for (let i = fireworkParticles.length - 1; i >= 0; i--) {
            const p = fireworkParticles[i];
            p.vy += fireworkGravity;
            p.vx *= 0.99;
            p.vy *= 0.99;
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            if (p.life <= 0) {
                fireworkParticles.splice(i, 1);
            }
        }
    }

    function drawFireworks() {
        if (!fwCtx) return;
        fwCtx.clearRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);
        for (let i = 0; i < fireworkParticles.length; i++) {
            const p = fireworkParticles[i];
            fwCtx.fillStyle = p.color;
            fwCtx.fillRect(p.x - 1, p.y - 1, 3, 3);
        }
    }

    // --- Sky easter egg ---
    // Jump from one of the two highest platforms and you leave the top of the screen. For one
    // second the game shows the sky, where a biplane tows a "Hire me!" banner. Then you fall
    // back onto the platform you jumped from.
    const skyDuration = 1000;   // how long the sky is shown, in milliseconds
    const skyPeakY = 250;       // how high the player rises in the sky view
    const skyPlatformIndexes = platforms
        .map((p, i) => ({ y: p.y, i: i, solid: p.color !== 'transparent' }))
        .filter(p => p.solid)
        .sort((a, b) => a.y - b.y)
        .slice(0, 2)
        .map(p => p.i);
    const sky = { active: false, returning: false, startTime: 0, platformIndex: -1 };
    let groundPlatformIndex = 0;   // the platform the player last stood on
    let jumpPlatformIndex = -1;    // the platform the current jump started from

    const skyBands = ['#2f7fd6', '#3f93e4', '#58a8ee', '#7dbff5', '#a8d8fb'];
    const skyClouds = [
        { x: 90, y: 60, size: 8, drift: 60 },
        { x: 560, y: 300, size: 10, drift: 110 },
        { x: 300, y: 430, size: 7, drift: 80 },
        { x: 700, y: 520, size: 9, drift: 140 }
    ];
    const cloudShape = [
        '....WWWW......',
        '..WWWWWWWW.WW.',
        '.WWWWWWWWWWWWW',
        'WWWWWWWWWWWWWW',
        '.SSSSSSSSSSSS.'
    ];
    const cloudColors = { W: '#ffffff', S: '#cfe6fa' };

    // The biplane, one character per block, nose pointing right.
    const planeShape = [
        '......YYYYYYYYYYYYYY....',
        '......OOOOOOOOOOOOOO....',
        '.........K......K.......',
        'R........K..HH..K.......',
        'RR.......K.BSS..K.......',
        'RRR...RRRRRRRRRRRRRRR...',
        'RRRRRRRRRRRRRRRRRRRRRK..',
        '.RRRRRRRWWWWRRRRRRRRRK..',
        '...DDDDDDDDDDDDDDDDDD...',
        '......YYYYYYYYYYYYYY....',
        '......OOOOOOOOOOOOOO....',
        '..........K....K........',
        '.........KK...KK........'
    ];
    const planeColors = {
        R: '#c83018', D: '#8a1f0e', Y: '#ffd479', O: '#d9a441', K: '#1c1008',
        W: '#fff8e4', B: '#7dbff5', S: '#f2b98a', H: '#5a3a1a'
    };
    const planeBlock = 5;
    const planeWidth = planeShape[0].length * planeBlock;
    const bannerWidth = 250;
    const bannerHeight = 60;
    const ropeLength = 46;
    let bannerCanvas = null;

    function drawBlocks(shape, colors, x, y, block) {
        shape.forEach((row, r) => {
            for (let c = 0; c < row.length; c++) {
                const color = colors[row[c]];
                if (color) {
                    ctx.fillStyle = color;
                    ctx.fillRect(Math.round(x + c * block), Math.round(y + r * block), block, block);
                }
            }
        });
    }

    // The banner is painted once, then drawn in strips so it can ripple.
    function getBanner() {
        if (bannerCanvas) return bannerCanvas;
        bannerCanvas = document.createElement('canvas');
        bannerCanvas.width = bannerWidth;
        bannerCanvas.height = bannerHeight;
        const b = bannerCanvas.getContext('2d');
        b.fillStyle = '#1c1008';
        b.fillRect(0, 0, bannerWidth, bannerHeight);
        b.fillStyle = '#fff8e4';
        b.fillRect(4, 4, bannerWidth - 8, bannerHeight - 8);
        b.fillStyle = '#c83018';
        b.font = '22px "Press Start 2P"';
        b.textAlign = 'center';
        b.textBaseline = 'middle';
        b.fillText('Hire me!', bannerWidth / 2, bannerHeight / 2 + 2);
        return bannerCanvas;
    }

    function enterSky() {
        sky.active = true;
        sky.returning = false;
        sky.startTime = performance.now();
        sky.platformIndex = jumpPlatformIndex;
        coffeeCups.forEach(cup => { cup.isPlayerNearby = false; });
    }

    function leaveSky() {
        const p = platforms[sky.platformIndex];
        sky.active = false;
        sky.returning = true;   // no steering until you land, so you come down on the same platform
        jumpPlatformIndex = -1;
        player.x = Math.max(p.x - 20, Math.min(player.x, p.x + p.width - player.width + 20));
        player.y = -player.height;
        player.vx = 0;
        player.vy = 0;
        player.isGrounded = false;
    }

    function updateSky() {
        const t = (performance.now() - sky.startTime) / skyDuration;
        if (t >= 1) {
            leaveSky();
            return;
        }
        // Rise in from the bottom edge, hang, and drop back out.
        player.y = canvas.height - (canvas.height - skyPeakY) * 4 * t * (1 - t);
    }

    function drawSky() {
        const now = performance.now();
        const t = Math.min(1, (now - sky.startTime) / skyDuration);
        const bandHeight = Math.ceil(canvas.height / skyBands.length);
        skyBands.forEach((color, i) => {
            ctx.fillStyle = color;
            ctx.fillRect(0, i * bandHeight, canvas.width, bandHeight);
        });
        skyClouds.forEach(cloud => {
            drawBlocks(cloudShape, cloudColors, cloud.x - cloud.drift * t, cloud.y, cloud.size);
        });

        // Banner, rope and plane travel left to right as one piece.
        const left = 30 + (canvas.width - 60 - bannerWidth - ropeLength - planeWidth) * t;
        const planeX = left + bannerWidth + ropeLength;
        const planeY = 90 + Math.round(Math.sin(now / 160) * 4);
        const bannerY = planeY + 6;
        const banner = getBanner();
        const strip = 10;
        for (let x = 0; x < bannerWidth; x += strip) {
            const ripple = Math.round(Math.sin(now / 90 + x / 28) * 3);
            ctx.drawImage(banner, x, 0, strip, bannerHeight, Math.round(left + x), bannerY + ripple, strip, bannerHeight);
        }
        ctx.strokeStyle = '#1c1008';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(left + bannerWidth, bannerY + bannerHeight / 2);
        ctx.lineTo(planeX + planeBlock, planeY + planeBlock * 6);
        ctx.stroke();
        drawBlocks(planeShape, planeColors, planeX, planeY, planeBlock);
        // Spinning propeller
        ctx.fillStyle = '#1c1008';
        if (Math.floor(now / 45) % 2) {
            ctx.fillRect(planeX + planeWidth - planeBlock * 2, planeY + planeBlock * 2, planeBlock, planeBlock * 9);
        } else {
            ctx.fillRect(planeX + planeWidth - planeBlock * 2, planeY + planeBlock * 5, planeBlock, planeBlock * 3);
        }
    }

    // --- Living Seattle backdrop ---
    // The painted skyline stays as the background picture. Everything in this section is drawn
    // on top of it and reacts to the game:
    //   - a waterfront pier along the bottom, so the skateboard has something to roll on
    //   - the day moves on with every coffee: golden hour, sunset, dusk, then night with stars
    //     and lit windows, in time for the fireworks
    //   - seagulls that take off when you get close
    //   - a ferry crossing behind the pier, drifting clouds, the Space Needle's beacon
    //   - a puff of dust when you land
    const dayStages = [            // one colour wash per coffee drunk (0 to 5)
        { r: 255, g: 255, b: 255, a: 0 },
        { r: 255, g: 196, b: 96, a: 0.10 },
        { r: 255, g: 140, b: 60, a: 0.20 },
        { r: 214, g: 88, b: 110, a: 0.30 },
        { r: 62, g: 50, b: 122, a: 0.46 },
        { r: 14, g: 18, b: 58, a: 0.64 }
    ];
    const tint = { r: 255, g: 255, b: 255, a: 0 };
    let night = 0;                 // 0 by day, 1 at full night: fades in stars and windows
    const needleTip = { x: 390, y: 38 };
    const pierTop = groundLevel;

    function hash(i, j) {
        return ((Math.imul(i * 7 + 3, 73856093) ^ Math.imul(j * 13 + 5, 19349663)) >>> 8) % 1000 / 1000;
    }

    const stars = [];
    for (let i = 0; i < 46; i++) {
        const x = Math.floor(hash(i, 1) * canvas.width);
        const y = 6 + Math.floor(hash(i, 2) * 140);
        if (Math.abs(x - needleTip.x) < 70 && y > 30) continue;   // keep clear of the Needle
        stars.push({ x: x, y: y, size: hash(i, 3) > 0.75 ? 3 : 2, phase: hash(i, 4) * 6 });
    }

    // Lit windows are placed by reading the skyline picture: a window goes wherever the
    // picture is dark enough to be a building. Swap the picture and the windows follow.
    const cityWindows = [];
    function findCityWindows(image) {
        try {
            const probe = document.createElement('canvas');
            probe.width = canvas.width;
            probe.height = canvas.height;
            const p = probe.getContext('2d');
            const scale = Math.max(canvas.width / image.width, canvas.height / image.height);
            const w = image.width * scale;
            const h = image.height * scale;
            p.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
            const data = p.getImageData(0, 0, canvas.width, canvas.height).data;
            const dark = (x, y) => {
                const i = (y * canvas.width + x) * 4;
                return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2] < 165;
            };
            for (let j = 0, y = 160; y < 338; j++, y += 11) {
                for (let i = 0, x = 8; x < 790; i++, x += 9) {
                    if (Math.abs(x - needleTip.x) < 44) continue;
                    if (dark(x, y) && dark(x + 4, y + 5) && hash(i, j) < 0.42) {
                        cityWindows.push({ x: x, y: y, flicker: hash(j, i) });
                    }
                }
            }
        } catch (e) {
            // Without the picture the night simply has no windows.
        }
    }
    const skylineImage = new Image();
    skylineImage.onload = () => findCityWindows(skylineImage);
    skylineImage.src = '/Portfolio-Game/images/seattle-background-8bit.png';

    const backdropClouds = [
        { x: 120, y: 28, size: 5, speed: 0.12 },
        { x: 560, y: 64, size: 4, speed: 0.08 },
        { x: 820, y: 132, size: 6, speed: 0.16 }
    ];
    const backdropCloudColors = { W: '#fffbe6', S: '#d6e2e6' };

    const ferryShape = [
        '.........KK...........',
        '.......WWWWWWWW.......',
        '....WWWWWWWWWWWWWW....',
        '..WWBWBWBWBWBWBWBWWW..',
        'GGGGGGGGGGGGGGGGGGGGGG',
        'WWWWWWWWWWWWWWWWWWWWWW',
        '.WWWWWWWWWWWWWWWWWWWW.'
    ];
    const ferryColors = { W: '#f4f1e4', G: '#2f7d5b', B: '#5f8fb0', K: '#3b4a5a' };
    const ferry = { x: -120, speed: 0.35, block: 4 };

    const gullUp = ['W.....W', '.W...W.', '..WWW..', '...W...'];
    const gullDown = ['.......', '..WWW..', '.W.W.W.', 'W.....W'];
    const gullStanding = ['..WW.', '.WWWO', 'WWWW.', '.WWW.', '..K..'];
    const gulls = [
        { x: 140, y: 110, vx: 0.9, vy: 0, home: 110, perched: false, fleeing: false, wait: 0, phase: 0 },
        { x: 620, y: 200, vx: -0.7, vy: 0, home: 200, perched: false, fleeing: false, wait: 0, phase: 2 },
        { x: 520, y: pierTop - 15, vx: 0, vy: 0, home: 0, perched: true, fleeing: false, wait: 0, phase: 0 },
        { x: 705, y: pierTop - 15, vx: 0, vy: 0, home: 0, perched: true, fleeing: false, wait: 0, phase: 0 }
    ];
    const dust = [];

    function spawnDust() {
        for (let i = 0; i < 7; i++) {
            dust.push({
                x: player.x + player.width / 2 + (Math.random() - 0.5) * 40,
                y: player.y + player.height - 4,
                vx: (Math.random() - 0.5) * 4,
                vy: -Math.random() * 1.6,
                life: 14 + Math.random() * 8
            });
        }
    }

    function updateBackdrop() {
        // Ease the colour wash and the night towards the current coffee count.
        const stage = dayStages[Math.min(coffeePowerLevel, dayStages.length - 1)];
        ['r', 'g', 'b', 'a'].forEach(k => { tint[k] += (stage[k] - tint[k]) * 0.03; });
        const nightTarget = Math.max(0, Math.min(1, (coffeePowerLevel - 2) / 3));
        night += (nightTarget - night) * 0.03;

        backdropClouds.forEach(cloud => {
            cloud.x -= cloud.speed;
            if (cloud.x < -90) cloud.x = canvas.width + 30;
        });

        ferry.x += ferry.speed;
        if (ferry.x > canvas.width + 140 || ferry.x < -140) ferry.speed = -ferry.speed;

        const px = player.x + player.width / 2;
        const py = player.y + player.height / 2;
        gulls.forEach(gull => {
            if (gull.wait > 0) {                      // off screen, waiting to come back
                gull.wait--;
                if (gull.wait === 0) {
                    gull.fleeing = false;
                    if (gull.home === 0) {            // a pier gull lands somewhere new
                        gull.perched = true;
                        gull.x = 120 + Math.random() * (canvas.width - 240);
                        gull.y = pierTop - 15;
                        gull.vx = 0;
                        gull.vy = 0;
                        if (Math.abs(gull.x - px) < 160) gull.wait = 60;   // not right beside the player
                    } else {
                        const fromLeft = Math.random() < 0.5;
                        gull.x = fromLeft ? -30 : canvas.width + 30;
                        gull.y = gull.home;
                        gull.vx = (fromLeft ? 1 : -1) * (0.6 + Math.random() * 0.5);
                        gull.vy = 0;
                    }
                }
                return;
            }
            const near = Math.hypot(gull.x - px, gull.y - py) < (gull.perched ? 95 : 85);
            if (near && !gull.fleeing) {              // startled: up and away from the player
                gull.fleeing = true;
                gull.perched = false;
                gull.vx = (gull.x < px ? -1 : 1) * 3.4;
                gull.vy = -2.6;
            }
            if (gull.perched) return;
            gull.phase += gull.fleeing ? 0.5 : 0.16;
            gull.x += gull.vx;
            gull.y += gull.fleeing ? gull.vy : Math.sin(gull.phase) * 0.35;
            const gone = gull.x < -40 || gull.x > canvas.width + 40 || gull.y < -30;
            if (gone) gull.wait = gull.fleeing ? 240 : 1;
        });

        for (let i = dust.length - 1; i >= 0; i--) {
            const d = dust[i];
            d.x += d.vx;
            d.y += d.vy;
            d.vx *= 0.9;
            d.life--;
            if (d.life <= 0) dust.splice(i, 1);
        }
    }

    function drawPier() {
        const w = canvas.width;
        ctx.fillStyle = '#86b2c6';                    // water under the pier
        ctx.fillRect(0, pierTop + 20, w, canvas.height - pierTop - 20);
        ctx.fillStyle = '#b9d6e2';
        for (let x = ((performance.now() / 120) % 48) - 48; x < w; x += 48) {
            ctx.fillRect(Math.round(x), pierTop + 25, 14, 2);
        }
        ctx.fillStyle = '#4a2f15';                    // pilings
        for (let x = 20; x < w; x += 64) ctx.fillRect(x, pierTop + 18, 8, canvas.height - pierTop - 18);
        ctx.fillStyle = '#b0793f';                    // deck
        ctx.fillRect(0, pierTop, w, 14);
        ctx.fillStyle = '#d7a25e';
        ctx.fillRect(0, pierTop, w, 3);
        ctx.fillStyle = '#7a4f24';
        for (let x = 30; x < w; x += 32) ctx.fillRect(x, pierTop + 3, 2, 11);
        ctx.fillStyle = '#5a3a1a';                    // beam under the deck
        ctx.fillRect(0, pierTop + 14, w, 5);
    }

    // Behind the platforms: pier, ferry and clouds first, then the colour of the hour over
    // everything painted so far, then the lights and birds that sit on top of it.
    function drawBackdrop() {
        const now = performance.now();
        backdropClouds.forEach(cloud => drawBlocks(cloudShape, backdropCloudColors, cloud.x, cloud.y, cloud.size));
        drawBlocks(ferryShape, ferryColors, ferry.x, pierTop - ferryShape.length * ferry.block + 4, ferry.block);
        drawPier();

        if (tint.a > 0.005) {
            ctx.fillStyle = `rgba(${Math.round(tint.r)}, ${Math.round(tint.g)}, ${Math.round(tint.b)}, ${tint.a.toFixed(3)})`;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        }

        if (night > 0.02) {
            stars.forEach(star => {
                ctx.globalAlpha = night * (0.55 + 0.45 * Math.sin(now / 400 + star.phase));
                ctx.fillStyle = '#fff8e4';
                ctx.fillRect(star.x, star.y, star.size, star.size);
            });
            ctx.fillStyle = '#ffd479';
            cityWindows.forEach(win => {
                ctx.globalAlpha = night * (Math.sin(now / 900 + win.flicker * 40) > -0.92 ? 1 : 0.35);
                ctx.fillRect(win.x, win.y, 4, 5);
            });
            ctx.globalAlpha = night;                  // the Needle's saucer lights up
            for (let x = needleTip.x - 50; x <= needleTip.x + 50; x += 9) ctx.fillRect(x, 111, 4, 3);
            ctx.globalAlpha = 1;
        }

        // The beacon on top of the Space Needle
        if (Math.floor(now / 700) % 2 === 0) {
            ctx.fillStyle = '#ff3b30';
            ctx.fillRect(needleTip.x - 3, needleTip.y - 3, 6, 6);
            ctx.fillStyle = 'rgba(255, 59, 48, 0.35)';
            ctx.fillRect(needleTip.x - 7, needleTip.y - 1, 14, 2);
            ctx.fillRect(needleTip.x - 1, needleTip.y - 7, 2, 14);
        }

        const gullColors = { W: night > 0.5 ? '#dfe8f2' : '#33414f', O: '#e8912d', K: '#33414f' };
        gulls.forEach(gull => {
            if (gull.wait > 0) return;
            const shape = gull.perched ? gullStanding : (Math.sin(gull.phase * 2) > 0 ? gullUp : gullDown);
            drawBlocks(shape, gullColors, gull.x - 10, gull.y, 3);
        });
    }

    function drawDust() {
        ctx.fillStyle = night > 0.5 ? '#c9d3e6' : '#fff4d6';
        dust.forEach(d => ctx.fillRect(Math.round(d.x), Math.round(d.y), 4, 4));
    }

    // --- UI Interactions ---
    function updatePowerBarDisplay() {
        if (!powerBarLabel || !powerBarFill) return;
        powerBarLabel.textContent = `Coffee Power: ${coffeePowerLevel}/${maxCoffeePower}`;
        const fillPercentage = (coffeePowerLevel / maxCoffeePower) * 100;
        powerBarFill.style.width = `${fillPercentage}%`;
    }

    function triggerPowerBarEffect() {
        if (!powerBarContainer) return;
        powerBarContainer.classList.add('flash-glow');
        setTimeout(() => {
            powerBarContainer.classList.remove('flash-glow');
        }, 600);
    }

    // --- Core Game Loop ---
    function update() {
        if (sky.active) {
            updateSky();
            return;
        }

        player.vx = 0;

        if (keys.left && !sky.returning) {
            player.vx = -moveSpeed;
            player.facingRight = false;
        }
        if (keys.right && !sky.returning) {
            player.vx = moveSpeed;
            player.facingRight = true;
        }
        if (keys.up && !player.isJumping && player.isGrounded) {
            player.vy = -jumpStrength;
            player.isJumping = true;
            player.isGrounded = false;
            jumpPlatformIndex = groundPlatformIndex;
        }

        const wasGrounded = player.isGrounded;
        player.x += player.vx;
        player.vy += gravity;
        player.y += player.vy;
        player.isGrounded = false;
        const fallSpeed = player.vy;

        // Through the top of the screen from one of the two highest platforms: show the sky.
        if (player.vy < 0 && player.y + player.height < 0 && skyPlatformIndexes.includes(jumpPlatformIndex)) {
            enterSky();
            return;
        }

        platforms.forEach((p, platformIndex) => {
            if (rectCollision(player, p)) {
                if (player.vy >= 0 && (player.y + player.height - player.vy) <= p.y) {
                    player.y = p.y - player.height;
                    player.vy = 0;
                    player.isGrounded = true;
                    player.isJumping = false;
                    groundPlatformIndex = platformIndex;
                    sky.returning = false;
                } else if (player.vy < 0 && (player.y - player.vy) >= (p.y + p.height)) {
                    player.y = p.y + p.height;
                    player.vy = 0;
                } else {
                    if (rectCollision(player, p)) {
                        if (player.vx > 0 && player.x + player.width - player.vx <= p.x) {
                            player.x = p.x - player.width;
                            player.vx = 0;
                        } else if (player.vx < 0 && player.x - player.vx >= p.x + p.width) {
                            player.x = p.x + p.width;
                            player.vx = 0;
                        }
                    }
                }
            }
        });

        // Screen boundaries
        if (player.x < 0) {
            player.x = 0;
            player.vx = 0;
        }
        if (player.x + player.width > canvas.width) {
            player.x = canvas.width - player.width;
            player.vx = 0;
        }
        if (player.y > canvas.height) {
            player.x = 50;
            player.y = groundLevel - player.height;
            player.vy = 0;
            player.isJumping = false;
            player.isGrounded = false;
        }

        const playerCenterX = player.x + player.width / 2;
        const playerCenterY = player.y + player.height / 2;

        coffeeCups.forEach(cup => {
            const cupCenterX = cup.x + coffeeDrawSize / 2;
            const cupCenterY = cup.y + coffeeDrawSize / 2;
            const dx = playerCenterX - cupCenterX;
            const dy = playerCenterY - cupCenterY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            cup.isPlayerNearby = (distance < interactionThreshold);
        });

        if (player.isGrounded && !wasGrounded && fallSpeed > 5) spawnDust();
        updateBackdrop();
        updateFireworks();
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (sky.active) {
            drawSky();
            player.draw();
            return;
        }
        drawBackdrop();
        drawPlatforms();
        drawCoffeeCups();
        player.draw();
        drawDust();
    }

    let animationFrameId = null;
    let lastTime = 0;
    const targetFPS = 60;
    const frameInterval = 1000 / targetFPS;

    function gameLoop(currentTime) {
        animationFrameId = requestAnimationFrame(gameLoop);

        if (isPaused) return;

        const deltaTime = currentTime - lastTime;
        if (deltaTime >= frameInterval) {
            lastTime = currentTime - (deltaTime % frameInterval);
            update();
            draw();
            drawFireworks();
        }
    }

    function startGame() {
        player.y = groundLevel - player.height;
        startOverlay.style.display = 'none';
        if (powerBarContainer) {
            powerBarContainer.style.display = 'block';
        }
        gameHasStarted = true;
        if (animationFrameId) {
            cancelAnimationFrame(animationFrameId);
        }
        lastTime = performance.now();
        gameLoop(lastTime);
    }

    if (startButton) {
        startButton.addEventListener('click', startGame);
    }

    // --- Asset Loading ---
    function assetsLoaded() {
        coffeeCups.forEach(cup => {
            const platform = platforms[cup.platformIndex];
            if (platform) {
                cup.y = platform.y - coffeeDrawSize - 15; /* Adjusted for float */
            } else {
                cup.y = groundLevel - coffeeDrawSize - 15;
            }
        });

        updatePowerBarDisplay();

        if (startButton) {
            startButton.disabled = false;
            startButton.textContent = "Start Game";
        }
    }

    function assetLoadError(error) {
        console.error(error);
        if (startButton) {
            startButton.textContent = "Load Error!";
            startButton.disabled = true;
        }
        if (ctx) {
            ctx.font = '14px "Press Start 2P"';
            ctx.fillStyle = 'red';
            ctx.textAlign = 'center';
            ctx.fillText('Error loading images!', canvas.width / 2, canvas.height / 2);
        }
    }

    const fontPromise = document.fonts.load('1rem "Press Start 2P"').catch(() => Promise.resolve());

    const characterPromise = new Promise((resolve, reject) => {
        characterImage.onload = () => { characterImageLoaded = true; resolve(); };
        characterImage.onerror = reject;
        characterImage.src = '/Portfolio-Game/images/Dylan-character.png';
    });

    const coffeePromise = new Promise((resolve, reject) => {
        coffeeImage.onload = () => { coffeeImageLoaded = true; resolve(); };
        coffeeImage.onerror = reject;
        coffeeImage.src = '/Portfolio-Game/images/coffee-bit.png';
    });

    Promise.all([fontPromise, characterPromise, coffeePromise])
        .then(assetsLoaded)
        .catch(assetLoadError);
}