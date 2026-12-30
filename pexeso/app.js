let audioCtx = null;
    let isMuted = true;

    function getAudioContext() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioContext();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        return audioCtx;
    }

    function playSound(type) {
        if (isMuted) return;
        try {
            const ctx = getAudioContext();
            if (!ctx) return;

            const now = ctx.currentTime;

            if (type === 'flip') {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(320, now);
                osc.frequency.exponentialRampToValueAtTime(580, now + 0.08);
                
                gain.gain.setValueAtTime(0.15, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
                
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
            } 
            else if (type === 'match') {
                [523.25, 659.25, 783.99].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.07);
                    
                    gain.gain.setValueAtTime(0.2, now + idx * 0.07);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.2);
                    
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.07);
                    osc.stop(now + idx * 0.07 + 0.2);
                });
            }
            else if (type === 'mismatch') {
                [220, 180].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.1);
                    
                    gain.gain.setValueAtTime(0.12, now + idx * 0.1);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.12);
                    
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.1);
                    osc.stop(now + idx * 0.1 + 0.12);
                });
            }
            else if (type === 'win') {
                const notes = [523.25, 659.25, 783.99, 1046.50];
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.1);
                    
                    gain.gain.setValueAtTime(0.25, now + idx * 0.1);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.6);
                    
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now + idx * 0.1);
                    osc.stop(now + idx * 0.1 + 0.6);
                });
            }
        } catch (e) {
            console.error("Audio error:", e);
        }
    }

    function toggleSound() {
        isMuted = !isMuted;
        const icon = document.getElementById('sound-icon');
        
        if (isMuted) {
            icon.className = 'ph-bold ph-speaker-slash text-lg opacity-50';
        } else {
            icon.className = 'ph-bold ph-speaker-high text-lg';
            playSound('flip');
        }
    }

    // --- Levels & Card Items Database ---
    const LEVELS = [
        {
            name: 'Dětská 1 (Pro nejmenší)',
            pairsCount: 3,
            gridCols: 'grid-cols-3',
            cardSizeClass: 'w-24 h-24 sm:w-32 sm:h-32 text-4xl sm:text-6xl',
            items: [
                { emoji: '🐥', name: 'Kuřátko' },
                { emoji: '🐶', name: 'Pejsek' },
                { emoji: '🐱', name: 'Kočička' }
            ]
        },
        {
            name: 'Dětská 2 (Pro šikovné děti)',
            pairsCount: 6,
            gridCols: 'grid-cols-3 sm:grid-cols-4',
            cardSizeClass: 'w-20 h-20 sm:w-28 sm:h-28 text-3xl sm:text-5xl',
            items: [
                { emoji: '🐶', name: 'Pejsek' },
                { emoji: '🐱', name: 'Kočička' },
                { emoji: '🐭', name: 'Myška' },
                { emoji: '🐰', name: 'Králíček' },
                { emoji: '🦊', name: 'Lištička' },
                { emoji: '🐼', name: 'Panda' }
            ]
        },
        {
            name: 'Dětská 3 (Pro malé mistry)',
            pairsCount: 8,
            gridCols: 'grid-cols-4',
            cardSizeClass: 'w-16 h-16 sm:w-24 sm:h-24 text-2xl sm:text-4xl',
            items: [
                { emoji: '🐶', name: 'Pejsek' },
                { emoji: '🐱', name: 'Kočička' },
                { emoji: '🐰', name: 'Králíček' },
                { emoji: '🦊', name: 'Lištička' },
                { emoji: '🐼', name: 'Panda' },
                { emoji: '🦁', name: 'Lvíček' },
                { emoji: '🦄', name: 'Jednorožec' },
                { emoji: '🐥', name: 'Kuřátko' }
            ]
        },
        {
            name: 'Dospělá 1 (Pořádná výzva)',
            pairsCount: 12,
            gridCols: 'grid-cols-4 sm:grid-cols-6',
            cardSizeClass: 'w-14 h-14 sm:w-20 sm:h-20 text-xl sm:text-3xl',
            items: [
                { emoji: '🚀', name: 'Raketa' },
                { emoji: '🎨', name: 'Paleta' },
                { emoji: '🎸', name: 'Kytara' },
                { emoji: '🍕', name: 'Pizza' },
                { emoji: '🍦', name: 'Zmrzlina' },
                { emoji: '🌻', name: 'Slunečnice' },
                { emoji: '🌈', name: 'Duhová víla' },
                { emoji: '🎈', name: 'Balónek' },
                { emoji: '🔮', name: 'Koule' },
                { emoji: '🚗', name: 'Autíčko' },
                { emoji: '🎁', name: 'Dárek' },
                { emoji: '👑', name: 'Koruna' }
            ]
        },
        {
            name: 'Dospělá 2 (Mistr paměti)',
            pairsCount: 18,
            gridCols: 'grid-cols-4 sm:grid-cols-6',
            cardSizeClass: 'w-12 h-12 sm:w-16 sm:h-16 text-lg sm:text-2xl',
            items: [
                { emoji: '🚀', name: 'Raketa' },
                { emoji: '🎨', name: 'Paleta' },
                { emoji: '🎸', name: 'Kytara' },
                { emoji: '🍕', name: 'Pizza' },
                { emoji: '🍦', name: 'Zmrzlina' },
                { emoji: '🌻', name: 'Slunečnice' },
                { emoji: '🌈', name: 'Duhová víla' },
                { emoji: '🎈', name: 'Balónek' },
                { emoji: '🔮', name: 'Koule' },
                { emoji: '🚗', name: 'Autíčko' },
                { emoji: '🎁', name: 'Dárek' },
                { emoji: '👑', name: 'Koruna' },
                { emoji: '⚽', name: 'Míč' },
                { emoji: '💎', name: 'Drahokam' },
                { emoji: '🍩', name: 'Kobliha' },
                { emoji: '🦉', name: 'Sova' },
                { emoji: '🌊', name: 'Vlna' },
                { emoji: '🎧', name: 'Sluchátka' }
            ]
        }
    ];

    // --- Game State Variables ---
    let currentLevelIndex = 0;
    let cardsArray = [];
    let flippedCards = [];
    let matchedPairsCount = 0;
    let movesCount = 0;
    let timerInterval = null;
    let secondsElapsed = 0;
    let isBoardLocked = false;
    let gameHasStarted = false;

    const pending=new Set();
    function later(fn,ms){const id=setTimeout(()=>{pending.delete(id);fn()},ms);pending.add(id)}
    function initGame() {
        pending.forEach(id=>clearTimeout(id));pending.clear();stopConfetti();
        const level = LEVELS[currentLevelIndex];
        
        flippedCards = [];
        matchedPairsCount = 0;
        movesCount = 0;
        secondsElapsed = 0;
        isBoardLocked = false;
        gameHasStarted = false;

        stopTimer();
        updateStatsDisplay();

        let deck = [];
        level.items.forEach((item, index) => {
            deck.push({ id: index, ...item });
            deck.push({ id: index, ...item });
        });

        for (let i = deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [deck[i], deck[j]] = [deck[j], deck[i]];
        }

        cardsArray = deck;
        renderBoard();
    }

    function renderBoard() {
        const level = LEVELS[currentLevelIndex];
        const gridEl = document.getElementById('game-grid');
        
        gridEl.className = `grid gap-2 sm:gap-3 w-full justify-center ${level.gridCols}`;
        gridEl.innerHTML = '';

        cardsArray.forEach((cardData, index) => {
            const cardEl = document.createElement('button');
            cardEl.type='button';cardEl.setAttribute('aria-label','Karta '+(index+1));
            cardEl.className = `card-perspective cursor-pointer ${level.cardSizeClass}`;
            cardEl.setAttribute('data-index', index);
            cardEl.onclick = () => handleCardClick(index, cardEl);

            cardEl.innerHTML = `
                <div class="card-inner">
                    <div class="card-face card-back">
                        <i class="ph-bold ph-star text-xl sm:text-2xl opacity-60"></i>
                    </div>
                    <div class="card-face card-front flex flex-col items-center justify-center p-1">
                        <span>${cardData.emoji}</span>
                    </div>
                </div>
            `;

            gridEl.appendChild(cardEl);
        });
    }

    function handleCardClick(index, cardElement) {
        if (isBoardLocked) return;
        if (cardElement.classList.contains('flipped') || cardElement.classList.contains('matched')) return;

        if (!gameHasStarted) {
            startTimer();
            gameHasStarted = true;
        }

        playSound('flip');
        cardElement.classList.add('flipped');cardElement.setAttribute('aria-label',cardsArray[index].emoji);
        flippedCards.push({ index, element: cardElement, data: cardsArray[index] });

        if (flippedCards.length === 2) {
            movesCount++;
            updateStatsDisplay();
            checkMatch();
        }
    }

    function checkMatch() {
        isBoardLocked = true;
        const [card1, card2] = flippedCards;

        if (card1.data.id === card2.data.id) {
            later(() => {
                playSound('match');
                card1.element.classList.add('matched', 'matched-pop');
                card2.element.classList.add('matched', 'matched-pop');
                
                matchedPairsCount++;
                updateStatsDisplay();
                flippedCards = [];
                isBoardLocked = false;

                if (matchedPairsCount === LEVELS[currentLevelIndex].pairsCount) {
                    later(handleVictory, 400);
                }
            }, 300);
        } else {
            later(() => {
                playSound('mismatch');for(const c of [card1,card2]) c.element.setAttribute('aria-label','Karta '+(c.index+1));
                card1.element.classList.remove('flipped');
                card2.element.classList.remove('flipped');
                flippedCards = [];
                isBoardLocked = false;
            }, 850);
        }
    }

    function startTimer() {
        stopTimer();
        timerInterval = setInterval(() => {
            secondsElapsed++;
            updateTimerDisplay();
        }, 1000);
    }

    function stopTimer() {
        if (timerInterval) clearInterval(timerInterval);
    }

    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    function updateTimerDisplay() {
        document.getElementById('timer-display').innerText = formatTime(secondsElapsed);
    }

    function updateStatsDisplay() {
        const level = LEVELS[currentLevelIndex];
        document.getElementById('moves-count').innerText = movesCount;
        document.getElementById('pairs-display').innerText = `${matchedPairsCount} / ${level.pairsCount}`;
        updateTimerDisplay();
    }

    function switchLevel(index) {
        if (currentLevelIndex === index && gameHasStarted) return;
        currentLevelIndex = index;

        document.querySelectorAll('.level-tab').forEach((btn, idx) => {
            if (idx === index) {
                btn.className = "level-tab px-2.5 sm:px-3 py-2 rounded-md transition-all font-bold flex items-center gap-1.5 bg-black text-white eink-border";
            } else {
                btn.className = "level-tab px-2.5 sm:px-3 py-2 rounded-md transition-all font-bold flex items-center gap-1.5 hover:bg-black/10 eink-border";
            }
        });

        initGame();
    }

    function resetGame() {
        initGame();
    }

    function nextLevel() {
        if (currentLevelIndex < LEVELS.length - 1) {
            switchLevel(currentLevelIndex + 1);
        } else {
            switchLevel(0);
        }
    }

    // --- Victory Celebration & Modal System ---
    function handleVictory() {
        stopTimer();
        playSound('win');
        startConfetti();

        const level = LEVELS[currentLevelIndex];

        document.getElementById('level-title-win').innerText = level.name;
        document.getElementById('final-time').innerText = formatTime(secondsElapsed);
        document.getElementById('final-moves').innerText = movesCount;

        const minMoves = level.pairsCount;
        let stars = 3;
        if (movesCount > minMoves * 1.6) stars = 2;
        if (movesCount > minMoves * 2.4) stars = 1;

        const starsContainer = document.getElementById('stars-container');
        starsContainer.innerHTML = '';
        for (let i = 0; i < 3; i++) {
            const star = document.createElement('i');
            if (i < stars) {
                star.className = 'ph-fill ph-star text-3xl animate-bounce';
                star.style.animationDelay = `${i * 0.15}s`;
            } else {
                star.className = 'ph-bold ph-star text-3xl opacity-30';
            }
            starsContainer.appendChild(star);
        }

        const nextBtn = document.getElementById('next-level-btn');
        if (currentLevelIndex >= LEVELS.length - 1) {
            nextBtn.querySelector('span').innerText = 'Hrát od začátku';
        } else {
            nextBtn.querySelector('span').innerText = 'Další úroveň';
        }

        const modal = document.getElementById('victory-modal');
        const modalCard = document.getElementById('modal-card');
        
        modal.classList.remove('opacity-0', 'pointer-events-none');
        modalCard.classList.remove('scale-90');
        modalCard.classList.add('scale-100');
    }

    function closeModal() {
        const modal = document.getElementById('victory-modal');
        const modalCard = document.getElementById('modal-card');
        
        modal.classList.add('opacity-0', 'pointer-events-none');
        modalCard.classList.remove('scale-100');
        modalCard.classList.add('scale-90');
        stopConfetti();
    }

    // --- Canvas Confetti System ---
    let confettiAnimationId = null;
    let particles = [];

    function startConfetti() {if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        const canvas = document.getElementById('confetti-canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const colors = ['#000000', '#555555', '#888888', '#aaaaaa', '#cccccc'];
        particles = [];

        for (let i = 0; i < 90; i++) {
            particles.push({
                x: canvas.width / 2,
                y: canvas.height / 2 - 50,
                vx: (Math.random() - 0.5) * 12,
                vy: (Math.random() - 0.7) * 14,
                size: Math.random() * 8 + 6,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.2,
                shape: Math.random() > 0.5 ? 'circle' : 'rect'
            });
        }

        function render() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            particles.forEach((p) => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.25;
                p.rotation += p.vRot;

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation);
                ctx.fillStyle = p.color;

                if (p.shape === 'circle') {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                }

                ctx.restore();
            });

            confettiAnimationId = requestAnimationFrame(render);
        }

        render();
        later(stopConfetti, 4500);
    }

    function stopConfetti() {
        if (confettiAnimationId) {
            cancelAnimationFrame(confettiAnimationId);
            confettiAnimationId = null;
        }
        const canvas = document.getElementById('confetti-canvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }

    window.addEventListener('resize', () => {
        const canvas = document.getElementById('confetti-canvas');
        if (canvas) {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
    });

    document.addEventListener('DOMContentLoaded', () => {
        initGame();
    });
  
document.querySelector('[data-action="18330"]').addEventListener("click",()=>{switchLevel(0)});
document.querySelector('[data-action="18426"]').addEventListener("click",()=>{switchLevel(1)});
document.querySelector('[data-action="18522"]').addEventListener("click",()=>{switchLevel(2)});
document.querySelector('[data-action="18618"]').addEventListener("click",()=>{switchLevel(3)});
document.querySelector('[data-action="18714"]').addEventListener("click",()=>{switchLevel(4)});
document.querySelector('[data-action="18810"]').addEventListener("click",()=>{toggleSound()});
document.querySelector('[data-action="18905"]').addEventListener("click",()=>{resetGame()});
document.querySelector('[data-action="18998"]').addEventListener("click",()=>{resetGame(); closeModal();});
document.querySelector('[data-action="19106"]').addEventListener("click",()=>{nextLevel(); closeModal();});
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline režim není dostupný',error));
}
for(const el of document.querySelectorAll('button[title],a[title]')){
  if(!el.hasAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title);
}
