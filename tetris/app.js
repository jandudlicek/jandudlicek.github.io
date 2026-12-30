
    /* -------------------------------------------------------------
       1. Dynamic PWA Setup & Service Worker Registration
       ------------------------------------------------------------- */

    
    
    /* -------------------------------------------------------------
       2. Web Audio API Synthesizer
       ------------------------------------------------------------- */
    class AudioEngine {
      constructor() {
        this.ctx = null;
        this.muted = true;
      }

      init() {
        if (!this.ctx) {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (AudioContext) {
            this.ctx = new AudioContext();
          }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
      }

      playTone(freq, type, duration, vol = 0.1) {
        if (this.muted || !this.ctx) return;
        try {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
          gain.gain.setValueAtTime(vol, this.ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
          
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          
          osc.start();
          osc.stop(this.ctx.currentTime + duration);
        } catch (e) {
          console.warn("Audio play error", e);
        }
      }

      playMove() {
        this.playTone(300, 'sine', 0.05, 0.05);
      }

      playRotate() {
        this.playTone(440, 'triangle', 0.08, 0.08);
      }

      playDrop() {
        this.playTone(180, 'square', 0.1, 0.12);
      }

      playClear() {
        if (this.muted || !this.ctx) return;
        const notes = [440, 554.37, 659.25, 880];
        notes.forEach((freq, idx) => {
          setTimeout(() => {
            this.playTone(freq, 'sine', 0.15, 0.1);
          }, idx * 60);
        });
      }

      playTetrisClear() {
        if (this.muted || !this.ctx) return;
        const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
        notes.forEach((freq, idx) => {
          setTimeout(() => {
            this.playTone(freq, 'triangle', 0.2, 0.12);
          }, idx * 70);
        });
      }

      playGameOver() {
        if (this.muted || !this.ctx) return;
        const notes = [400, 350, 300, 220];
        notes.forEach((freq, idx) => {
          setTimeout(() => {
            this.playTone(freq, 'sawtooth', 0.25, 0.1);
          }, idx * 120);
        });
      }
    }

    const sound = new AudioEngine();

    /* -------------------------------------------------------------
       3. Tetris Constants & Definitions
       ------------------------------------------------------------- */
    const COLS = 10;
    const ROWS = 20;
    const BLOCK_SIZE = 30;

    const TETROMINOES = {
      I: {
        shape: [
          [0, 0, 0, 0],
          [1, 1, 1, 1],
          [0, 0, 0, 0],
          [0, 0, 0, 0]
        ],
        color: '#00b4d8'
      },
      J: {
        shape: [
          [1, 0, 0],
          [1, 1, 1],
          [0, 0, 0]
        ],
        color: '#0077b6'
      },
      L: {
        shape: [
          [0, 0, 1],
          [1, 1, 1],
          [0, 0, 0]
        ],
        color: '#e85d04'
      },
      O: {
        shape: [
          [1, 1],
          [1, 1]
        ],
        color: '#d4a373'
      },
      S: {
        shape: [
          [0, 1, 1],
          [1, 1, 0],
          [0, 0, 0]
        ],
        color: '#2a9d8f'
      },
      T: {
        shape: [
          [0, 1, 0],
          [1, 1, 1],
          [0, 0, 0]
        ],
        color: '#6c5ce7'
      },
      Z: {
        shape: [
          [1, 1, 0],
          [0, 1, 1],
          [0, 0, 0]
        ],
        color: '#e63946'
      }
    };

    // Canvas References
    const canvas = document.getElementById('tetris-canvas');
    const ctx = canvas.getContext('2d');
    const holdCanvas = document.getElementById('hold-canvas');
    const holdCtx = holdCanvas.getContext('2d');
    const nextCanvas = document.getElementById('next-canvas');
    const nextCtx = nextCanvas.getContext('2d');

    // Game State Variables
    let grid = createGrid();
    let score = 0;
    let lines = 0;
    let level = 1;
    let highScore = 0;
    try {
      const storedHighScore = Number(localStorage.getItem('tetris_high_score'));
      if (Number.isSafeInteger(storedHighScore) && storedHighScore >= 0) highScore = storedHighScore;
    } catch (_) { /* Hra funguje i bez úložiště. */ }
    let isGameOver = false;
    let isPaused = false;
    let isPlaying = false;
    let animationId = null;

    let dropCounter = 0;
    let dropInterval = 1000;
    let lastTime = 0;

    let currentPiece = null;
    let nextPiece = null;
    let holdPiece = null;
    let canHold = true;

    let pieceBag = [];

    document.getElementById('highscore-val').innerText = highScore;

    function createGrid() {
      return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    }

    /* -------------------------------------------------------------
       4. Game Mechanics & 7-Bag Logic
       ------------------------------------------------------------- */
    function getNextFromBag() {
      if (pieceBag.length === 0) {
        pieceBag = Object.keys(TETROMINOES);
        for (let i = pieceBag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [pieceBag[i], pieceBag[j]] = [pieceBag[j], pieceBag[i]];
        }
      }
      const key = pieceBag.pop();
      const spec = TETROMINOES[key];
      return {
        key: key,
        shape: spec.shape.map(row => [...row]),
        color: spec.color,
        x: Math.floor(COLS / 2) - Math.ceil(spec.shape[0].length / 2),
        y: 0
      };
    }

    function collide(grid, piece, offset = { x: 0, y: 0 }) {
      const pX = piece.x + offset.x;
      const pY = piece.y + offset.y;

      for (let y = 0; y < piece.shape.length; y++) {
        for (let x = 0; x < piece.shape[y].length; x++) {
          if (piece.shape[y][x] !== 0) {
            const newX = pX + x;
            const newY = pY + y;

            if (newX < 0 || newX >= COLS || newY >= ROWS) {
              return true;
            }
            if (newY >= 0 && grid[newY][newX] !== 0) {
              return true;
            }
          }
        }
      }
      return false;
    }

    function rotateMatrix(matrix, dir) {
      const result = matrix.map((_, i) =>
        matrix.map(col => col[i])
      );
      if (dir > 0) return result.map(row => row.reverse());
      return result.reverse();
    }

    function rotatePiece(dir = 1) {
      if (!currentPiece) return;
      const originalX = currentPiece.x;
      const originalShape = currentPiece.shape;
      const rotated = rotateMatrix(currentPiece.shape, dir);
      currentPiece.shape = rotated;

      let offset = 1;
      while (collide(grid, currentPiece)) {
        currentPiece.x += offset;
        offset = -(offset + (offset > 0 ? 1 : -1));
        if (Math.abs(offset) > currentPiece.shape[0].length) {
          currentPiece.shape = originalShape;
          currentPiece.x = originalX;
          return;
        }
      }
      sound.playRotate(); saveRound();
    }

    function moveLeft() {
      if (!collide(grid, currentPiece, { x: -1, y: 0 })) {
        currentPiece.x--;
        sound.playMove(); saveRound();
      }
    }

    function moveRight() {
      if (!collide(grid, currentPiece, { x: 1, y: 0 })) {
        currentPiece.x++;
        sound.playMove(); saveRound();
      }
    }

    function dropPiece() {
      if (!collide(grid, currentPiece, { x: 0, y: 1 })) {
        currentPiece.y++;
        dropCounter = 0; saveRound();
        return true;
      } else {
        lockPiece();
        return false;
      }
    }

    function hardDrop() {
      if (!isPlaying || isPaused || isGameOver) return;
      let dropCount = 0;
      while (!collide(grid, currentPiece, { x: 0, y: 1 })) {
        currentPiece.y++;
        dropCount++;
      }
      score += dropCount * 2;
      updateScoreUI();
      sound.playDrop();
      lockPiece();
    }

    function performHold() {
      if (!canHold || !isPlaying || isPaused || isGameOver) return;

      sound.playMove();
      if (!holdPiece) {
        holdPiece = {
          key: currentPiece.key,
          shape: TETROMINOES[currentPiece.key].shape.map(r => [...r]),
          color: TETROMINOES[currentPiece.key].color
        };
        spawnPiece();
      } else {
        const tempKey = currentPiece.key;
        const spec = TETROMINOES[holdPiece.key];
        currentPiece = {
          key: holdPiece.key,
          shape: spec.shape.map(r => [...r]),
          color: spec.color,
          x: Math.floor(COLS / 2) - Math.ceil(spec.shape[0].length / 2),
          y: 0
        };
        holdPiece = {
          key: tempKey,
          shape: TETROMINOES[tempKey].shape.map(r => [...r]),
          color: TETROMINOES[tempKey].color
        };
      }
      canHold = false;
      drawPreview(holdCtx, holdPiece); saveRound();
    }

    function lockPiece() {
      for (let y = 0; y < currentPiece.shape.length; y++) {
        for (let x = 0; x < currentPiece.shape[y].length; x++) {
          if (currentPiece.shape[y][x] !== 0) {
            const boardY = currentPiece.y + y;
            const boardX = currentPiece.x + x;
            if (boardY < 0) {
              triggerGameOver();
              return;
            }
            if (boardY < ROWS && boardX >= 0 && boardX < COLS) {
              grid[boardY][boardX] = currentPiece.color;
            }
          }
        }
      }

      clearLines();
      canHold = true;
      spawnPiece(); saveRound();
    }

    function spawnPiece() {
      if (!nextPiece) {
        nextPiece = getNextFromBag();
      }
      currentPiece = nextPiece;
      nextPiece = getNextFromBag();

      drawPreview(nextCtx, nextPiece);

      if (collide(grid, currentPiece)) {
        triggerGameOver();
      }
    }

    function clearLines() {
      let linesCleared = 0;

      outer: for (let y = ROWS - 1; y >= 0; y--) {
        for (let x = 0; x < COLS; x++) {
          if (grid[y][x] === 0) {
            continue outer;
          }
        }
        const row = grid.splice(y, 1)[0].fill(0);
        grid.unshift(row);
        linesCleared++;
        y++;
      }

      if (linesCleared > 0) {
        lines += linesCleared;
        
        const linePoints = [0, 100, 300, 500, 800];
        score += linePoints[linesCleared] * level;

        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 85);

        if (linesCleared === 4) {
          sound.playTetrisClear();
        } else {
          sound.playClear();
        }

        updateScoreUI();
      }
    }

    function updateScoreUI() {
      document.getElementById('score-val').innerText = score;
      document.getElementById('lines-val').innerText = lines;
      document.getElementById('level-val').innerText = level;

      if (score > highScore) {
        highScore = score;
        try { localStorage.setItem('tetris_high_score', String(highScore)); } catch (_) { /* Rekord zůstane pouze v aktuální relaci. */ }
        document.getElementById('highscore-val').innerText = highScore;
      }
    }

    /* -------------------------------------------------------------
       5. Canvas Rendering Functions
       ------------------------------------------------------------- */
    function drawBlock(context, x, y, color, isGhost = false) {
      const size = BLOCK_SIZE;
      const px = x * size;
      const py = y * size;

      

      if (isGhost) {
        context.strokeStyle = '#111111';
        context.lineWidth = 1.5;
        context.setLineDash([4, 4]);
        context.strokeRect(px + 2, py + 2, size - 4, size - 4);
        context.setLineDash([]);
        return;
      }

      context.fillStyle = color;
      context.fillRect(px + 1, py + 1, size - 2, size - 2);

      context.strokeStyle = '#111111';
      context.lineWidth = 1;
      context.strokeRect(px + 1, py + 1, size - 2, size - 2);

      context.fillStyle = 'rgba(255, 255, 255, 0.25)';
      context.fillRect(px + 2, py + 2, size - 4, 2);
      context.fillRect(px + 2, py + 2, 2, size - 4);
    }

    function drawGhostPiece() {
      if (!currentPiece) return;
      const ghost = {
        ...currentPiece,
        y: currentPiece.y
      };

      while (!collide(grid, ghost, { x: 0, y: 1 })) {
        ghost.y++;
      }

      for (let y = 0; y < ghost.shape.length; y++) {
        for (let x = 0; x < ghost.shape[y].length; x++) {
          if (ghost.shape[y][x] !== 0) {
            drawBlock(ctx, ghost.x + x, ghost.y + y, ghost.color, true);
          }
        }
      }
    }

    function drawGrid() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      

      ctx.strokeStyle = 'rgba(17, 17, 17, 0.1)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * BLOCK_SIZE, 0);
        ctx.lineTo(x * BLOCK_SIZE, canvas.height);
        ctx.stroke();
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * BLOCK_SIZE);
        ctx.lineTo(canvas.width, y * BLOCK_SIZE);
        ctx.stroke();
      }

      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (grid[y][x] !== 0) {
            drawBlock(ctx, x, y, grid[y][x]);
          }
        }
      }

      drawGhostPiece();

      if (currentPiece) {
        for (let y = 0; y < currentPiece.shape.length; y++) {
          for (let x = 0; x < currentPiece.shape[y].length; x++) {
            if (currentPiece.shape[y][x] !== 0) {
              drawBlock(ctx, currentPiece.x + x, currentPiece.y + y, currentPiece.color);
            }
          }
        }
      }
    }

    function drawPreview(context, piece) {
      context.clearRect(0, 0, context.canvas.width, context.canvas.height);
      if (!piece) return;

      
      const shape = piece.shape;
      const pSize = 18;
      const offsetX = (context.canvas.width - shape[0].length * pSize) / 2;
      const offsetY = (context.canvas.height - shape.length * pSize) / 2;

      for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
          if (shape[y][x] !== 0) {
            const px = offsetX + x * pSize;
            const py = offsetY + y * pSize;

            context.fillStyle = piece.color;
            context.fillRect(px + 1, py + 1, pSize - 2, pSize - 2);

            context.strokeStyle = '#111111';
            context.lineWidth = 1;
            context.strokeRect(px + 1, py + 1, pSize - 2, pSize - 2);
          }
        }
      }
    }

    /* -------------------------------------------------------------
       6. Game Loop & Lifecycle Controls
       ------------------------------------------------------------- */
    function update(time = 0) {
      if (!isPlaying || isPaused || isGameOver) return;

      const deltaTime = time - lastTime;
      lastTime = time;
      dropCounter += deltaTime;

      if (dropCounter > dropInterval) {
        dropPiece();
      }

      drawGrid();
      animationId = requestAnimationFrame(update);
    }

        // Ukládáme jen při změně tahu, pauze a opuštění stránky.
    const saveKey='tetrice-game-v1';
    let lastSave = null;
    function clearSave(){
      try {
        if(localStorage.getItem(saveKey)!==lastSave)return;
        localStorage.removeItem(saveKey);
        lastSave=null;
      } catch(_){}
    }
    function saveRound(){
      if(!isPlaying||isGameOver||!currentPiece)return;
      try{
        if(localStorage.getItem(saveKey)!==lastSave)return;
        const raw=JSON.stringify({grid,score,lines,currentPiece,nextPiece,
          holdPiece,canHold,pieceBag,dropCounter});
        localStorage.setItem(saveKey,raw);
        lastSave=raw;
      }catch(_){}
    }
    function resumeRound(){
      try{
        const raw=localStorage.getItem(saveKey);
        lastSave=raw;
        if(!raw)return;
        const s=JSON.parse(raw);
        const integer=n=>Number.isSafeInteger(n)&&n>=0;
        const known=k=>typeof k==='string'&&Object.hasOwn(TETROMINOES,k);
        const colors=new Set([0,...Object.values(TETROMINOES).map(t=>t.color)]);
        function validPiece(p,held=false){
          if(!p||!known(p.key))return false;
          const spec=TETROMINOES[p.key];
          if(p.color!==spec.color)return false;
          if(!held&&(!Number.isInteger(p.x)||Math.abs(p.x)>COLS||!integer(p.y)||p.y>=ROWS))return false;
          let shape=spec.shape;
          for(let t=0;t<4;t++){
            if(JSON.stringify(shape)===JSON.stringify(p.shape))return true;
            shape=rotateMatrix(shape,1);
          }
          return false;
        }
        if(!s||!Array.isArray(s.grid)||s.grid.length!==ROWS||
          !s.grid.every(r=>Array.isArray(r)&&r.length===COLS&&r.every(x=>colors.has(x)))||
          !integer(s.score)||!integer(s.lines)||!validPiece(s.currentPiece)||!validPiece(s.nextPiece)||
          (s.holdPiece!==null&&!validPiece(s.holdPiece,true))||typeof s.canHold!=='boolean'||
          !Array.isArray(s.pieceBag)||s.pieceBag.length>7||!s.pieceBag.every(known)||
          new Set(s.pieceBag).size!==s.pieceBag.length||collide(s.grid,s.currentPiece)){
          clearSave();return;
        }
        ({grid,score,lines,currentPiece,nextPiece,holdPiece,canHold,pieceBag}=s);
        level=Math.floor(lines/10)+1;
        dropInterval=Math.max(100,1000-(level-1)*85);
        dropCounter=Number.isFinite(s.dropCounter)?Math.min(dropInterval,Math.max(0,s.dropCounter)):0;
        isPlaying=true;isPaused=true;isGameOver=false;
        document.getElementById('overlay-start').classList.add('hidden');
        document.getElementById('overlay-pause').classList.remove('hidden');
        updateScoreUI();drawPreview(nextCtx,nextPiece);drawPreview(holdCtx,holdPiece);
      }catch(_){clearSave()}
    }
    window.addEventListener('pagehide',saveRound);
    function startGame() {
      try { if(localStorage.getItem(saveKey)!==lastSave){location.reload();return;} }catch(_){}
      clearSave();
      sound.init();
      grid = createGrid();
      score = 0;
      lines = 0;
      level = 1;
      dropInterval = 1000;
      dropCounter = 0;
      isGameOver = false;
      isPaused = false;
      isPlaying = true;
      holdPiece = null;
      canHold = true;
      pieceBag = [];

      updateScoreUI();

      holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
      
      nextPiece = getNextFromBag();
      spawnPiece();

      document.getElementById('overlay-start').classList.add('hidden');
      document.getElementById('overlay-pause').classList.add('hidden');
      document.getElementById('overlay-gameover').classList.add('hidden');

      saveRound();lastTime = performance.now();
      cancelAnimationFrame(animationId);
      animationId = requestAnimationFrame(update);
    }

    function togglePause() {
      if (!isPlaying || isGameOver) return;
      isPaused = !isPaused;

      const pauseOverlay = document.getElementById('overlay-pause');
      if (isPaused) {
        saveRound();cancelAnimationFrame(animationId);
        pauseOverlay.classList.remove('hidden');
      } else {
        sound.init();pauseOverlay.classList.add('hidden');
        lastTime = performance.now();
        animationId = requestAnimationFrame(update);
      }
    }

    function triggerGameOver() {
      clearSave();
      isGameOver = true;
      isPlaying = false;
      sound.playGameOver();

      document.getElementById('final-score').innerText = score;
      document.getElementById('final-lines').innerText = lines;

      const badge = document.getElementById('new-highscore-badge');
      if (score > 0 && score >= highScore) {
        badge.classList.remove('hidden');
      } else {
        badge.classList.add('hidden');
      }

      document.getElementById('overlay-gameover').classList.remove('hidden');
    }

    /* -------------------------------------------------------------
       7. Input Event Listeners (PC Keyboard + Mobile Touch Gestures)
       ------------------------------------------------------------- */
    document.addEventListener('keydown', (e) => {
      if (!isPlaying || isGameOver) return;

      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        togglePause();
        return;
      }

      if (isPaused) return;

      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          moveLeft();
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          moveRight();
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (dropPiece()) {
            score += 1;
            updateScoreUI();saveRound();
          }
          e.preventDefault();
          break;
        case 'ArrowUp':
        case 'w':
        case 'W':
        case 'x':
        case 'X':
          rotatePiece(1);
          e.preventDefault();
          break;
        case 'z':
        case 'Z':
          rotatePiece(-1);
          e.preventDefault();
          break;
        case ' ':
          hardDrop();
          e.preventDefault();
          break;
        case 'c':
        case 'C':
        case 'Shift':
          performHold();
          e.preventDefault();
          break;
      }
      drawGrid();
    });

    /* Touch Gesture Handler pro mobily a tablety */
    function setupCanvasTouchGestures() {
      const touchArea = document.getElementById('tetris-canvas');
      if (!touchArea) return;

      let touchStartX = 0;
      let touchStartY = 0;
      let touchStartTime = 0;
      let lastMoveX = 0;
      let lastMoveY = 0;

      const moveThreshold = 24;
      const dropThreshold = 24;

      touchArea.addEventListener('touchstart', (e) => {
        if (!isPlaying || isPaused || isGameOver) return;
        if (e.touches.length > 1) return;
        e.preventDefault();

        sound.init();
        const touch = e.touches[0];
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        lastMoveX = touch.clientX;
        lastMoveY = touch.clientY;
        touchStartTime = Date.now();
      }, { passive: false });

      touchArea.addEventListener('touchmove', (e) => {
        if (!isPlaying || isPaused || isGameOver) return;
        e.preventDefault();

        const touch = e.touches[0];
        const dx = touch.clientX - lastMoveX;
        const dy = touch.clientY - lastMoveY;

        if (Math.abs(dx) >= moveThreshold) {
          if (dx > 0) moveRight();
          else moveLeft();
          lastMoveX = touch.clientX;
          drawGrid();
        }

        if (dy >= dropThreshold) {
          if (dropPiece()) {
            score += 1;
            updateScoreUI();saveRound();
          }
          lastMoveY = touch.clientY;
          drawGrid();
        }
      }, { passive: false });

      touchArea.addEventListener('touchend', (e) => {
        if (!isPlaying || isPaused || isGameOver) return;
        e.preventDefault();

        const touchDuration = Date.now() - touchStartTime;
        const changedTouch = e.changedTouches[0];
        if (!changedTouch) return;

        const totalDx = changedTouch.clientX - touchStartX;
        const totalDy = changedTouch.clientY - touchStartY;
        const dist = Math.sqrt(totalDx * totalDx + totalDy * totalDy);

        if (dist < 15 && touchDuration < 280) {
          rotatePiece(1);
          drawGrid();
          return;
        }

        if (totalDy > 75 && touchDuration < 240 && Math.abs(totalDx) < 50) {
          hardDrop();
          drawGrid();
          return;
        }

        if (totalDy < -55 && Math.abs(totalDx) < 50) {
          performHold();
          drawGrid();
          return;
        }
      }, { passive: false });
    }

    document.addEventListener('DOMContentLoaded', () => {
      document.getElementById('btn-start').addEventListener('click', startGame);
      document.getElementById('btn-restart').addEventListener('click', startGame);
      document.getElementById('btn-resume').addEventListener('click', togglePause);
      document.getElementById('btn-pause').addEventListener('click', togglePause);
      document.getElementById('btn-new-game').addEventListener('click', startGame);

      const soundBtn = document.getElementById('btn-sound');
      const soundIcon = document.getElementById('sound-icon');

      soundBtn.addEventListener('click', () => {
        sound.init();
        sound.muted = !sound.muted;
        if (sound.muted) {
          soundIcon.className = 'ph-bold ph-speaker-slash text-lg opacity-50';
        } else {
          soundIcon.className = 'ph-bold ph-speaker-high text-lg';
        }
      });

      setupCanvasTouchGestures();
      resumeRound();
      drawGrid();
    });
  
  document.addEventListener('visibilitychange',()=>{if(document.hidden && isPlaying && !isPaused && !isGameOver)togglePause()});

if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(error=>console.warn('Offline režim není dostupný',error));
}
for(const el of document.querySelectorAll('button[title],a[title]')){
  if(!el.hasAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title);
}
