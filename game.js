/* ================= GAME MODE ================= */
function isPlayerActive(color) {
  if (currentGameMode === GAME_MODE.FOUR_PLAYER) {
    return true;
  }

  // Human vs AI
  return color === "red" || color === "yellow";
}

const GAME_MODE = {
  FOUR_PLAYER: "4P",
  HUMAN_VS_AI: "HUMAN_AI"
};

let currentGameMode = GAME_MODE.FOUR_PLAYER;

// Yellow = AI
const AI_PLAYER_ID = 4;
const AI_PLAYER_COLOR = "yellow";



/* ================= 1. GAME CONFIGURATION ================= */
const GLOBAL_PATH = [
    [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],
    [0,7],[0,8],[1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],
    [7,14],[8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],[14,8],
    [14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],[8,2],[8,1],[8,0],[7,0]
];

const SAFE_CELLS = [[1,8], [13,6], [6,1], [8,13], [8,2], [6,12], [2,6], [12,8]];

// CORRECTED STARTING POSITIONS based on your specification:
const START_OFFSETS = { 
    1: 0,   // Red starts at [6,1] (index 0 in GLOBAL_PATH)
    3: 13,  // Blue starts at [1,8] (index 13 in GLOBAL_PATH)
    4: 26,  // Yellow starts at [8,13] (index 26 in GLOBAL_PATH)
    2: 39   // Green starts at [13,6] (index 39 in GLOBAL_PATH)
};

// ARROW CONFIGURATION
const ARROW_CONFIG = {
    cornerArrows: [
        { from: [9,6], to: [8,5], type: 'corner' },  // Top-left corner
        { from: [6,5], to: [5,6], type: 'corner' },  // Top-right corner  
        { from: [5,8], to: [6,9], type: 'corner' },  // Bottom-right corner
        { from: [8,9], to: [9,8], type: 'corner' }   // Bottom-left corner
    ],
    
    homeEntryArrows: [
        { from: [6,13], to: [7,13], player: 'yellow', type: 'home' },   // Green entry
        { from: [13,8], to: [13,7], player: 'green', type: 'home' },     // Blue entry
        { from: [8,1], to: [7,1], player: 'red', type: 'home' },       // Red entry
        { from: [1,6], to: [1,7], player: 'blue', type: 'home' }    // Yellow entry
    ]
};

// CORRECTED HOME_STRIPS based on your specification:
const HOME_STRIPS = {
    1: [[7,1],[7,2],[7,3],[7,4],[7,5]],     // Red home strip (horizontal, goes right)
    3: [[1,7],[2,7],[3,7],[4,7],[5,7]],     // Blue home strip (vertical, goes down)
    2: [[13,7],[12,7],[11,7],[10,7],[9,7]], // Green home strip (vertical, goes up)
    4: [[7,13],[7,12],[7,11],[7,10],[7,9]]  // Yellow home strip (horizontal, goes left)
};

/* ================= 2. GAME STATE CLASS ================= */
class LudoGame {
    constructor() {
        // Game state
        this.players = [
            { 
                id: 1, 
                color: 'red', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Red',
                startCell: [6,1],
                turnOrder: 1
            },
            { 
                id: 3, 
                color: 'blue', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Blue',
                startCell: [1,8],
                turnOrder: 2
            },
            { 
                id: 4, 
                color: 'yellow', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Yellow',
                startCell: [8,13],
                turnOrder: 3
            },
            { 
                id: 2, 
                color: 'green', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Green',
                startCell: [13,6],
                turnOrder: 4
            }
        ];
        
        this.currentPlayerIndex = 0;
        this.diceValue = 0;
        this.hasRolled = false;
        this.gameActive = true;
        this.soundEnabled = true;
        this.selectedToken = null;
        this.moveHistory = [];
        this.isProcessingMove = false; // Prevent multiple clicks
        
        // UI References
        this.uiElements = {};
        this.sounds = {};
        
        // Initialize game
        this.init();
    }

    /* ================= 3. INITIALIZATION ================= */
    // init() {
    //     this.cacheElements();
    //     this.setupEventListeners();
    //     this.setupSounds();
    //     this.renderBoard();
    //     this.drawKnights();
    //     this.updateUI();
    //     this.addToLog('Game started! Red player begins.', 'info');
        
    //     console.log('🎮 Ludo Game Initialized with Bug Fixes!');
    //     console.log('🔄 Turn Order: Red → Blue → Yellow → Green');
    // }
    init() {
        this.cacheElements();
        this.setupEventListeners();
        this.setupSounds();
        this.renderBoard();
        this.drawKnights();
        this.updateUI();
        this.addToLog('Game started! Red player begins.', 'info');
    
        // Show sound instruction
        setTimeout(() => {
        if (!this.audioAllowed) {
            this.addToLog('Click anywhere or roll dice to enable sounds!', 'info');
        }
        }, 1000);
    
        console.log('🎮 Ludo Game Initialized with Bug Fixes!');
        console.log('🔄 Turn Order: Red → Blue → Yellow → Green');
    }

 

    cacheElements() {
        // Game controls
        this.uiElements = {
            board: document.getElementById('ludo-board'),
            dice: document.getElementById('dice'),
            diceResult: document.getElementById('dice-result'),
            rollBtn: document.getElementById('roll-btn'),
            resetBtn: document.getElementById('reset-btn'),
            soundBtn: document.getElementById('sound-btn'),
            helpBtn: document.getElementById('help-btn'),
            turnIndicator: document.getElementById('turn-indicator'),
            gameLog: document.querySelector('.log-content'),
            rulesModal: document.getElementById('rules-modal'),
            closeRules: document.getElementById('close-rules'),
            
            // Player elements
            playerCards: {
                red: document.getElementById('player-red'),
                blue: document.getElementById('player-blue'),
                green: document.getElementById('player-green'),
                yellow: document.getElementById('player-yellow')
            },
            
            // Home counts
            homeCounts: {
                red: document.getElementById('red-home'),
                blue: document.getElementById('blue-home'),
                green: document.getElementById('green-home'),
                yellow: document.getElementById('yellow-home')
            },
            
            // Token icons
            tokenIcons: {
                red: document.querySelectorAll('#player-red .token-icon'),
                blue: document.querySelectorAll('#player-blue .token-icon'),
                green: document.querySelectorAll('#player-green .token-icon'),
                yellow: document.querySelectorAll('#player-yellow .token-icon')
            }
        };
    }

    setupEventListeners() {
        // Dice controls
        this.uiElements.dice.addEventListener('click', () => this.rollDice());
        this.uiElements.rollBtn.addEventListener('click', () => this.rollDice());
        
        // Game controls
        this.uiElements.resetBtn.addEventListener('click', () => this.resetGame());
        this.uiElements.soundBtn.addEventListener('click', () => this.toggleSound());
        this.uiElements.helpBtn.addEventListener('click', () => this.showRules());
        this.uiElements.closeRules.addEventListener('click', () => this.hideRules());
        
        // Close modal on outside click
        this.uiElements.rulesModal.addEventListener('click', (e) => {
            if (e.target === this.uiElements.rulesModal) {
                this.hideRules();
            }
        });
        
        // Token icon click handlers
        Object.keys(this.uiElements.tokenIcons).forEach(color => {
            this.uiElements.tokenIcons[color].forEach((icon, index) => {
                icon.addEventListener('click', () => {
                    const player = this.players.find(p => p.color === color);
                    if (player && this.getCurrentPlayer().color === color) {
                        this.selectToken(player.id, index);
                    }
                });
            });
        });
    }

    //  runAITurn() {
    //         if (!this.gameActive) return;

    //         const player = this.getCurrentPlayer();

    //         // 🛑 Safety: only AI plays here
    //         if (player.color !== AI_PLAYER_COLOR) return;

    //         // =====================
    //         // PHASE 1: ROLL
    //         // =====================
    //         if (!this.hasRolled) {
    //             this.rollDice();
    //             return;
    //         }

    //         // =====================
    //         // PHASE 2: MOVE
    //         // =====================
    //         // If dice rolled but no move possible → end turn
    //         if (!this.canPlayerMove(player)) {
    //             this.hasRolled = false;
    //             this.diceValue = 0;
    //             this.updateDiceFace('?');
    //             this.nextTurn();
    //             return;
    //         }

    //         // Pick FIRST valid token and move it
    //         for (let i = 0; i < player.tokens.length; i++) {
    //             if (this.canTokenMove(player, player.tokens[i], i)) {
    //                 this.moveToken(player.id, i);
    //                 return;
    //             }
    //         }

    // // Fallback (should never happen)
    // this.nextTurn();
    //         }
                runAITurn() {
                        if (!this.gameActive) return;

                        const player = this.getCurrentPlayer();
                        if (player.color !== AI_PLAYER_COLOR) return;

                        // Phase 1: Roll
                        if (!this.hasRolled) {
                            this.rollDice();
                            return;
                        }

                        // Phase 2: Move
                        for (let i = 0; i < player.tokens.length; i++) {
                            if (this.canTokenMove(player, player.tokens[i], i)) {
                                this.moveToken(player.id, i);
                                return;
                            }
                        }

                        // No move possible
                        this.hasRolled = false;
                        this.diceValue = 0;
                        this.updateDiceFace('?');
                        this.nextTurn();
                    }



    setupSounds() {
    console.log('🔊 Setting up game sounds...');
    
    this.sounds = {
        diceRoll: document.getElementById('dice-roll-sound'),
        move: document.getElementById('move-sound'),
        capture: document.getElementById('capture-sound'),
        win: document.getElementById('win-sound')
    };
    
    // Track audio permission (browsers require user interaction)
    this.audioEnabled = true; // User can toggle this
    this.audioAllowed = false; // Browser permission flag
    
    // Configure each sound
    Object.entries(this.sounds).forEach(([name, audio]) => {
        if (audio) {
            console.log(`✅ Found audio: ${name}`);
            
            // Set volume to 70%
            audio.volume = 0.7;
            audio.preload = 'auto';
            
            // Add error handling
            audio.addEventListener('error', (e) => {
                console.warn(`❌ Audio error (${name}):`, audio.error?.message || 'Unknown error');
                this.addToLog(`Sound "${name}" failed to load`, 'warning');
            });
            
            audio.addEventListener('canplaythrough', () => {
                console.log(`✅ ${name} loaded and ready`);
            });
            
            // Load the audio
            audio.load();
            
        } else {
            console.error(`❌ Audio element not found: ${name}`);
        }
    });
    
    // Setup audio permission system
    this.setupAudioPermission();

        
}

setupAudioPermission() {
    // Function to enable audio after user interaction
    const enableAudio = () => {
        if (this.audioAllowed) return;
        
        this.audioAllowed = true;
        console.log('✅ Audio permission granted by user');
        
        // Play and immediately pause a sound to "warm up" the audio context
        if (this.sounds.diceRoll) {
            this.sounds.diceRoll.play().then(() => {
                this.sounds.diceRoll.pause();
                this.sounds.diceRoll.currentTime = 0;
                console.log('🔊 Audio context warmed up');
            }).catch(e => {
                console.log('Audio warm-up failed:', e);
            });
        }
        
        // Remove event listeners after first interaction
        document.removeEventListener('click', enableAudio);
        document.removeEventListener('keydown', enableAudio);
        this.uiElements.dice.removeEventListener('click', enableAudio);
        this.uiElements.rollBtn.removeEventListener('click', enableAudio);
    };
    
    // Add multiple interaction listeners
    document.addEventListener('click', enableAudio, { once: true });
    document.addEventListener('keydown', enableAudio, { once: true });
    
    // Also enable when game controls are clicked
    this.uiElements.dice.addEventListener('click', enableAudio, { once: true });
    this.uiElements.rollBtn.addEventListener('click', enableAudio, { once: true });
    
    // Add a help message
    setTimeout(() => {
        if (!this.audioAllowed) {
            this.addToLog('💡 Click anywhere or roll dice to enable sounds!', 'info');
        }
    }, 2000);
}

playSound(soundName) {
    // Check if sound should play
    if (!this.audioEnabled || !this.audioAllowed || !this.sounds[soundName]) {
        return;
    }
    
    const sound = this.sounds[soundName];
    
    try {
        // Reset to beginning
        sound.currentTime = 0;
        
        // Play the sound
        const playPromise = sound.play();
        
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                console.warn(`Audio play failed for ${soundName}:`, error);
                
                // If error is due to user interaction requirement, try to enable audio
                if (error.name === 'NotAllowedError') {
                    this.audioAllowed = false;
                    console.log('🔇 Audio requires user interaction');
                    
                    // Show help message
                    this.addToLog('Click anywhere to enable sounds!', 'info');
                }
            });
        }
        
    } catch (error) {
        console.warn(`Error playing sound ${soundName}:`, error);
    }
}
    // setupSounds() {
    //     this.sounds = {
    //         diceRoll: document.getElementById('dice-roll-sound'),
    //         move: document.getElementById('move-sound'),
    //         capture: document.getElementById('capture-sound'),
    //         win: document.getElementById('win-sound')
    //     };
        
    //     // Preload sounds
    //     Object.values(this.sounds).forEach(sound => {
    //         sound.load();
    //     });
    // }

    // playSound(soundName) {
    //     if (this.soundEnabled && this.sounds[soundName]) {
    //         this.sounds[soundName].currentTime = 0;
    //         this.sounds[soundName].play().catch(e => {
    //             console.log('Audio playback failed:', e);
    //         });
    //     }
    // }

    /* ================= 4. GAME BOARD RENDERING ================= */
    renderBoard() {
        this.uiElements.board.innerHTML = '';
        
        // Add center goal
        const goal = document.createElement('div');
        goal.className = 'center-goal';
        this.uiElements.board.appendChild(goal);
        
        // Create grid cells
        for (let r = 0; r < 15; r++) {
            for (let c = 0; c < 15; c++) {
                // Skip base areas and center
                if ((r < 6 && c < 6) || (r < 6 && c > 8) || 
                    (r > 8 && c < 6) || (r > 8 && c > 8) || 
                    (r >= 6 && r <= 8 && c >= 6 && c <= 8)) continue;
                
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.r = r;
                cell.dataset.c = c;
                cell.style.gridRowStart = r + 1;
                cell.style.gridColumnStart = c + 1;
                
                // Add cell number
                const number = document.createElement('div');
                number.className = 'cell-number';
                number.textContent = `${r},${c}`;
                cell.appendChild(number);
                
                // Mark safe cells
                if (SAFE_CELLS.some(s => s[0] === r && s[1] === c)) {
                    cell.classList.add('safe-cell');
                }
                
                // Color home strips
                this.players.forEach(player => {
                    if (HOME_STRIPS[player.id].some(h => h[0] === r && h[1] === c)) {
                        cell.classList.add('home-strip');
                        cell.classList.add(`${player.color}-home`);
                    }
                });
                
                this.uiElements.board.appendChild(cell);
            }
        }
        
        // Add arrows
        this.addArrows();
        
        // Add goal triangles (no text)
        this.renderGoalTriangles();
        
        // Add bases
        this.renderBases();
    }

    addArrows() {
        // Create SVG container for all arrows
        const svgContainer = document.createElement('div');
        svgContainer.className = 'arrows-container';
        svgContainer.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 4;
        `;
        
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '100%');
        svg.setAttribute('viewBox', '0 0 1500 1500');
        
        // Add arrowhead marker definition
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'marker');
        marker.setAttribute('id', 'arrowhead');
        marker.setAttribute('markerWidth', '10');
        marker.setAttribute('markerHeight', '7');
        marker.setAttribute('refX', '9');
        marker.setAttribute('refY', '3.5');
        marker.setAttribute('orient', 'auto');
        
        const polygon = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
        polygon.setAttribute('points', '0 0, 10 3.5, 0 7');
        polygon.setAttribute('fill', '#00b894');
        
        marker.appendChild(polygon);
        defs.appendChild(marker);
        svg.appendChild(defs);
        
        // Helper function to convert grid coordinates to SVG coordinates
        const gridToSvg = (row, col) => {
            // Each cell is approximately 100x100 in SVG coordinates
            // Board starts at grid position (0,0) which is SVG (50,50)
            const x = col * 100 + 50;  // Center of cell horizontally
            const y = row * 100 + 50;  // Center of cell vertically
            return { x, y };
        };
        
        // Draw corner arrows
        ARROW_CONFIG.cornerArrows.forEach(arrow => {
            // const from = gridToSvg(arrow.from[0.5], arrow.from[1]);
            // const to = gridToSvg(arrow.to[0.5], arrow.to[1]);
                
                let offsetX = 0;
                let offsetY = 0;
    
                // Determine which corner and adjust outward
                if (arrow.from[0] > 7 && arrow.from[1] < 7) {
                // Top-right corner (green) - offset right and up
                 offsetX = 0.5;
                    offsetY = -0.5;
                } else if (arrow.from[0] < 7 && arrow.from[1] < 7) {
                 // Top-left corner (blue) - offset left and up
                 offsetX = -0.5;
                 offsetY = -0.5;
                } else if (arrow.from[0] < 7 && arrow.from[1] > 7) {
                    // Bottom-left corner (red) - offset left and down
                    offsetX = -0.5;
                    offsetY = 0.5;
                } else if (arrow.from[0] > 7 && arrow.from[1] > 7) {
                    // Bottom-right corner (yellow) - offset right and down
                    offsetX = 0.5;
                               offsetY = 0.5;
                 }
    
                const from = gridToSvg(arrow.from[0] + offsetX, arrow.from[1] + offsetY);
                const to = gridToSvg(arrow.to[0], arrow.to[1]);
            
            // Create straight arrow from center to center
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', `M ${from.x} ${from.y} L ${to.x} ${to.y}`);
            path.setAttribute('stroke', '#00b894');
            path.setAttribute('stroke-width', '4');
            path.setAttribute('fill', 'none');
            path.setAttribute('marker-end', 'url(#arrowhead)');
            path.setAttribute('stroke-dasharray', '5,3');
            
            svg.appendChild(path);
        });
        
        // Draw home entry curved arrows
        ARROW_CONFIG.homeEntryArrows.forEach(arrow => {
            const from = gridToSvg(arrow.from[0], arrow.from[1]);
            const to = gridToSvg(arrow.to[0], arrow.to[1]);
            
            let color;
            switch(arrow.player) {
                case 'red': color = '#ff4757'; break;
                case 'blue': color = '#3742fa'; break;
                case 'green': color = '#2ed573'; break;
                case 'yellow': color = '#ffa502'; break;
            }
            
            // Create curved arrow with control points
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            
            // // Different curves for different arrows
            // let d = '';
            // if (arrow.player === 'green') {
            //     // Green: (13,8) → (13,7) with curve through (10,10)
            //     const c1 = gridToSvg(5, 1);
            //     d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
            // } else if (arrow.player === 'blue') {
            //     // Blue: (1,6) → (1,7) with curve through (7,7)
            //     const c1 = gridToSvg(7, 7);
            //     d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
            //     // d = `M ${from.x} ${from.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${to.x} ${to.y} `;
            // } else if (arrow.player === 'red') {
            //     // Red: (8,1) → (7,1) with slight curve
            //     const c1 = gridToSvg(7.5, 0.5);
            //     d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
            // } else if (arrow.player === 'yellow') {
            //     // Yellow: (6,13) → (7,13) with curve through (4,9)
            //     const c1 = gridToSvg(4, 9);
            //     d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
            // }

                // Different curves for different arrows
            let d = '';
            if (arrow.player === 'green') {
             // Green: (13,8) → (13,7) - curved to the right
             const c1 = gridToSvg(15, 7.5);
              d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
             } else if (arrow.player === 'blue') {
            // Blue: (1,6) → (1,7) - curved to the left
            const c1 = gridToSvg(-1, 6.5);
            d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
            } else if (arrow.player === 'red') {
                // Red: (8,1) → (7,1) - curved downward
                const c1 = gridToSvg(7.5, -1.2);
                d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
            } else if (arrow.player === 'yellow') {
            // Yellow: (6,13) → (7,13) - curved upward
         const c1 = gridToSvg(6.5, 15);
         d = `M ${from.x} ${from.y} Q ${c1.x} ${c1.y} ${to.x} ${to.y}`;
            }
            
            path.setAttribute('d', d);
            path.setAttribute('stroke', color);
            path.setAttribute('stroke-width', '4');
            path.setAttribute('fill', 'none');
            path.setAttribute('marker-end', 'url(#arrowhead)');
            path.setAttribute('stroke-dasharray', '5,3');
            
            svg.appendChild(path);
        });
        
        svgContainer.appendChild(svg);
        this.uiElements.board.appendChild(svgContainer);
        
        // Also mark the cells that have arrows
        [...ARROW_CONFIG.cornerArrows, ...ARROW_CONFIG.homeEntryArrows].forEach(arrow => {
            const cell = this.uiElements.board.querySelector(
                `.cell[data-r="${arrow.from[0]}"][data-c="${arrow.from[1]}"]`
            );
            if (cell) {
                if (arrow.type === 'corner') {
                    cell.classList.add('arrow-cell');
                } else {
                    cell.classList.add('u-arrow-cell');
                }
            }
        });
    }

    renderGoalTriangles() {
        const goal = this.uiElements.board.querySelector('.center-goal');
        
        // Add only triangles, no text
        const triangles = [
            { class: 'triangle-red' },
            { class: 'triangle-blue' },
            { class: 'triangle-green' },
            { class: 'triangle-yellow' }
        ];
        
        triangles.forEach(triangle => {
            const tri = document.createElement('div');
            tri.className = `goal-triangle ${triangle.class}`;
            goal.appendChild(tri);
        });
    }

    renderBases() {
        const bases = [
            { color: 'red', position: 'top-left', startPos: '(6,1)' },
            { color: 'blue', position: 'top-right', startPos: '(1,8)' },
            { color: 'green', position: 'bottom-left', startPos: '(13,6)' },
            { color: 'yellow', position: 'bottom-right', startPos: '(8,13)' }
        ];
        
        bases.forEach(base => {
            const baseDiv = document.createElement('div');
            baseDiv.className = `base ${base.color}`;
            
            const inner = document.createElement('div');
            inner.className = 'base-inner';
            
            for (let i = 0; i < 4; i++) {
                const spot = document.createElement('div');
                spot.className = 'base-spot';
                spot.dataset.color = base.color;
                spot.dataset.spot = i;
                inner.appendChild(spot);
            }
            
            baseDiv.appendChild(inner);
            this.uiElements.board.appendChild(baseDiv);
        });
    }

    /* ================= 5. DICE IMPLEMENTATION ================= */
    createDiceFace(number) {
        const diceFace = document.createElement('div');
        diceFace.className = 'dice-face';
        
        // Dice dot positions for each number
        const dotPositions = {
            1: ['center'],
            2: ['top-left', 'bottom-right'],
            3: ['top-left', 'center', 'bottom-right'],
            4: ['top-left', 'top-right', 'bottom-left', 'bottom-right'],
            5: ['top-left', 'top-right', 'center', 'bottom-left', 'bottom-right'],
            6: ['top-left', 'top-right', 'middle-left', 'middle-right', 'bottom-left', 'bottom-right']
        };
        
        const positions = dotPositions[number] || [];
        
        positions.forEach(pos => {
            const dot = document.createElement('div');
            dot.className = `dice-dot ${pos}`;
            diceFace.appendChild(dot);
        });
        
        return diceFace;
    }

    updateDiceFace(number) {
        const dice = this.uiElements.dice;
        dice.innerHTML = '';
        
        if (number === '?') {
            // Show question mark
            const question = document.createElement('div');
            question.className = 'dice-question';
            question.textContent = '?';
            question.style.cssText = `
                width: 100%;
                height: 100%;
                display: flex;
                justify-content: center;
                align-items: center;
                font-size: 2rem;
                font-weight: bold;
                color: #2c3e50;
            `;
            dice.appendChild(question);
        } else {
            // Create proper dice face
            const diceFace = this.createDiceFace(number);
            dice.appendChild(diceFace);
        }
        
        // Also update the dice result display
        this.uiElements.diceResult.innerHTML = `<span>${number}</span>`;
    }

    createKnight(playerColor, knightNumber) {
        const knight = document.createElement('div');
        knight.className = `knight ${playerColor}`;
        knight.dataset.color = playerColor;
        knight.dataset.number = knightNumber;
        
        const body = document.createElement('div');
        body.className = 'knight-body';
        
        // Colored helmet with crest
        const helmet = document.createElement('div');
        helmet.className = 'knight-helmet';
        
        const crest = document.createElement('div');
        crest.className = 'knight-crest';
        helmet.appendChild(crest);
        body.appendChild(helmet);
        
        // Knight head with face
        const head = document.createElement('div');
        head.className = 'knight-head';
        
        const face = document.createElement('div');
        face.className = 'knight-face';
        
        const leftEye = document.createElement('div');
        leftEye.className = 'knight-eye left';
        
        const rightEye = document.createElement('div');
        rightEye.className = 'knight-eye right';
        
        const mouth = document.createElement('div');
        mouth.className = 'knight-mouth';
        
        face.appendChild(leftEye);
        face.appendChild(rightEye);
        face.appendChild(mouth);
        head.appendChild(face);
        body.appendChild(head);
        
        // Knight armor
        const armor = document.createElement('div');
        armor.className = 'knight-armor';
        body.appendChild(armor);
        
        // Knight shield with number
        const shield = document.createElement('div');
        shield.className = 'knight-shield';
        shield.textContent = knightNumber;
        body.appendChild(shield);
        
        // Knight sword
        const sword = document.createElement('div');
        sword.className = 'knight-sword';
        body.appendChild(sword);
        
        // Knight legs
        const legs = document.createElement('div');
        legs.className = 'knight-legs';
        
        const leg1 = document.createElement('div');
        leg1.className = 'knight-leg';
        
        const leg2 = document.createElement('div');
        leg2.className = 'knight-leg';
        
        legs.appendChild(leg1);
        legs.appendChild(leg2);
        body.appendChild(legs);
        
        knight.appendChild(body);
        
        // Click handler with debouncing
        knight.addEventListener('click', (e) => {
            e.stopPropagation();
            this.handleKnightClick(playerColor, knightNumber - 1);
        });
        
        return knight;
    }

    drawKnights() {
        // Remove existing knights
        document.querySelectorAll('.knight').forEach(k => k.remove());
        
        this.players.forEach(player => {
            player.tokens.forEach((position, index) => {
                const knight = this.createKnight(player.color, index + 1);
                
                if (position === -1) {
                    // Knight is in base
                    const baseSpot = this.uiElements.board.querySelector(
                        `.base-spot[data-color="${player.color}"][data-spot="${index}"]`
                    );
                    if (baseSpot) {
                        baseSpot.appendChild(knight);
                    }
                } else if (position >= 0 && position <= 56) {
                    // Knight is on board
                    const coords = this.getCoordinates(player.id, position);
                    if (coords) {
                        const cell = this.uiElements.board.querySelector(
                            `.cell[data-r="${coords[0]}"][data-c="${coords[1]}"]`
                        );
                        if (cell) {
                            // Handle stacking
                            const existingKnights = cell.querySelectorAll('.knight');
                            if (existingKnights.length > 0) {
                                const offset = existingKnights.length * 5;
                                knight.style.position = 'absolute';
                                knight.style.top = `${offset}px`;
                                knight.style.left = `${offset}px`;
                            }
                            cell.appendChild(knight);
                        } else {
                            console.warn(`No cell found at coordinates [${coords}] for ${player.color} knight ${index + 1}`);
                        }
                    } else {
                        console.warn(`No coordinates for position ${position} for ${player.color} knight ${index + 1}`);
                    }
                }
            });
        });
    }

    /* ================= 6. GAME LOGIC ================= */
    getCurrentPlayer() {
        return this.players[this.currentPlayerIndex];
    }

   rollDice() {
            if (!this.gameActive || this.hasRolled || this.isProcessingMove) return;

            // Lock roll
            this.hasRolled = true;

            // Add rolling animation
            this.uiElements.dice.classList.add('rolling');
            this.uiElements.rollBtn.disabled = true;
            this.updateDiceFace('?');

            // Play dice roll sound
            this.playSound('diceRoll');

            // Simulate dice roll animation
            let rollCount = 0;
            const maxRolls = 8;

            const rollInterval = setInterval(() => {
                this.diceValue = Math.floor(Math.random() * 6) + 1;
                this.updateDiceFace(this.diceValue);
                rollCount++;

                if (rollCount >= maxRolls) {
                    clearInterval(rollInterval);

                    setTimeout(() => {
                        this.uiElements.dice.classList.remove('rolling');

                        // 🔔 Finalize roll (UI / logs etc.)
                        this.finalizeRoll();

                        // 🤖 IMPORTANT: If AI, immediately proceed to MOVE phase
                        const player = this.getCurrentPlayer();
                        if (
                            currentGameMode === GAME_MODE.HUMAN_VS_AI &&
                            player.color === AI_PLAYER_COLOR
                        ) {
                            setTimeout(() => this.runAITurn(), 400);
                        }

                    }, 300);
                }
            }, 100);
        }


    finalizeRoll() {
        this.hasRolled = true;
        const player = this.getCurrentPlayer();
        
        this.addToLog(`${player.name} rolled a ${this.diceValue}`, 'dice');
        
        // Check if any moves are possible
        if (this.canPlayerMove(player)) {
            this.highlightMovableTokens(player);
            this.uiElements.rollBtn.disabled = false;
            this.addToLog(`Select a knight to move ${this.diceValue} spaces`, 'info');
        } else {
            this.addToLog(`${player.name} has no moves available`, 'warning');
            setTimeout(() => this.nextTurn(), 1500);
        }
    }

    canPlayerMove(player) {
            if (
            currentGameMode === GAME_MODE.HUMAN_VS_AI &&
            (player.color === "blue" || player.color === "green")
            ) {
            return false;
            }

        return player.tokens.some((position, index) => {
            return this.canTokenMove(player, position, index);
        });
    }

    canTokenMove(player, position, tokenIndex) {

        if (!isPlayerActive(player.color)) {
            return false;
            }
        if (position === -1) {
            // Knight in base - needs 6 to exit
            return this.diceValue === 6;
        } else if (position >= 51) {
            // Knight in home strip - needs exact number to reach home
            const stepsToHome = 56 - position;
            return stepsToHome === this.diceValue;
        } else {
            // Knight on main path - can move if not exceeding board
            return position + this.diceValue <= 56;
        }
    }

    highlightMovableTokens(player) {
        // Remove previous highlights
        document.querySelectorAll('.knight.movable').forEach(k => {
            k.classList.remove('movable');
        });
        
        document.querySelectorAll('.token-icon.active').forEach(icon => {
            icon.classList.remove('active');
        });
        
        // Highlight movable knights on board
        player.tokens.forEach((position, index) => {
            if (this.canTokenMove(player, position, index)) {
                // Highlight knight on board
                const knight = document.querySelector(
                    `.knight[data-color="${player.color}"][data-number="${index + 1}"]`
                );
                if (knight) {
                    knight.classList.add('movable');
                }
                
                // Highlight token icon
                const icon = this.uiElements.tokenIcons[player.color][index];
                if (icon) {
                    icon.classList.add('active');
                }
            }
        });
    }

    handleKnightClick(playerColor, tokenIndex) {
        if (!this.hasRolled || !this.gameActive || this.isProcessingMove) return;
        
        const player = this.getCurrentPlayer();
        if (player.color !== playerColor) {
            this.addToLog(`Not your turn! It's ${player.name}'s turn.`, 'warning');
            return;
        }
        
        // Prevent multiple clicks
        this.isProcessingMove = true;
        
        const position = player.tokens[tokenIndex];
        
        if (!this.canTokenMove(player, position, tokenIndex)) {
            this.addToLog('This knight cannot move with current dice roll', 'warning');
            this.isProcessingMove = false;
            return;
        }
        
        this.selectedToken = { playerId: player.id, tokenIndex };
        this.moveToken(player.id, tokenIndex);
    }

    moveToken(playerId, tokenIndex) {
        const player = this.players.find(p => p.id === playerId);
        let position = player.tokens[tokenIndex];   // ✅ NUMBER
        let newPosition;
        
        // Remove highlights
        document.querySelectorAll('.knight.movable').forEach(k => {
            k.classList.remove('movable');
        });
        
        document.querySelectorAll('.token-icon.active').forEach(icon => {
            icon.classList.remove('active');
        });

        if (position !== -1 && position + this.diceValue > 56) {
        this.isProcessingMove = false;
        return;
        }
        // Calculate new position
        if (position === -1) {
            // Knight exiting base
            newPosition = 0;
            this.addToLog(`${player.name} knight ${tokenIndex + 1} exited the base!`, 'move');
        } else if (position >= 51) {
            // Knight in home strip
            newPosition = position + this.diceValue;
            if (newPosition === 56) {
                this.addToLog(`${player.name} knight ${tokenIndex + 1} reached home!`, 'success');
            }
        } else {
            // Knight on main path
            newPosition = position + this.diceValue;
            
            // Check if new position exceeds board
            if (newPosition > 56) {
                console.log(`Invalid move: position ${newPosition} exceeds 56`);
                this.isProcessingMove = false;
                return;
            }
            
            // Get coordinates of where knight will land
            const targetCoords = this.getCoordinates(playerId, newPosition);
            
            if (targetCoords) {
                // Check for corner arrows at landing position
                ARROW_CONFIG.cornerArrows.forEach(arrow => {
                    if (targetCoords[0] === arrow.from[0] && targetCoords[1] === arrow.from[1]) {
                        console.log(`Landed on corner arrow at ${targetCoords}`);
                        
                        // Find arrow destination in GLOBAL_PATH
                        const arrowIndex = GLOBAL_PATH.findIndex(coord => 
                            coord[0] === arrow.to[0] && coord[1] === arrow.to[1]
                        );
                        
                        if (arrowIndex !== -1) {
                            // Calculate position based on arrow destination
                            let offset = arrowIndex - START_OFFSETS[playerId];
                            if (offset < 0) offset += 52;
                            
                            newPosition = offset;
                            this.addToLog(`${player.name} used corner arrow!`, 'arrow');
                            console.log(`Arrow activated! Moved to position ${newPosition}`);
                        }
                    }
                });
                
                // Check for home entry arrows
                ARROW_CONFIG.homeEntryArrows.forEach(arrow => {
                    if (targetCoords[0] === arrow.from[0] && 
                        targetCoords[1] === arrow.from[1] &&
                        arrow.player === player.color) {
                        
                        // Enter home strip
                        newPosition = 51; // Start of home strip
                        this.addToLog(`${player.name} knight entered home strip!`, 'home');
                        console.log(`Home entry arrow activated for ${player.color}!`);
                    }
                });
            }
        }
        
        // Update position
        player.tokens[tokenIndex] = newPosition;
        
        // Check for capture
        if (newPosition >= 0 && newPosition < 51) {
            this.checkCapture(playerId, tokenIndex, newPosition);
        }
        
        // Check for home completion
        if (newPosition === 56) {
            player.homeCount++;
            this.updateHomeCount(player.color);
            this.addToLog(`${player.name} now has ${player.homeCount}/4 knights home`, 'info');
            
            // Check for win
            if (player.homeCount === 4) {
                this.declareWinner(player);
                this.isProcessingMove = false;
                return;
            }
        }
        
        // Play move sound
        this.playSound('move');
        
        // Redraw knights
        this.drawKnights();
        
        // Check for bonus roll
        // Check for bonus roll
            if (this.diceValue === 6 && player.homeCount < 4) {
                this.addToLog(`${player.name} gets another turn!`, 'bonus');
                this.hasRolled = false;
                this.diceValue = 0;
                this.updateDiceFace('?');
                this.updateUI();

                // 🤖 If AI, continue automatically
                if (
                    currentGameMode === GAME_MODE.HUMAN_VS_AI &&
                    player.color === AI_PLAYER_COLOR
                ) {
                    setTimeout(() => this.runAITurn(), 700);
                }

            } else {
                this.nextTurn();
            }

        
        this.isProcessingMove = false;
    }

    getCoordinates(playerId, position) {
        if (position === -1) return null;
        
        if (position >= 51 && position <= 56) {
            const homeIndex = position - 51;
            const homeStrip = HOME_STRIPS[playerId];
            if (homeStrip && homeStrip[homeIndex]) {
                return homeStrip[homeIndex];
            }
            return null;
        }
        
        // Ensure position is within bounds
        if (position < 0 || position >= 51) {
            console.error(`Invalid position: ${position} for player ${playerId}`);
            return null;
        }
        
        const index = (START_OFFSETS[playerId] + position) % 52;
        if (index < 0 || index >= GLOBAL_PATH.length) {
            console.error(`Invalid index: ${index} for position ${position}, player ${playerId}`);
            return null;
        }
        
        return GLOBAL_PATH[index];
    }

    checkCapture(playerId, tokenIndex, position) {
        const player = this.players.find(p => p.id === playerId);
        const playerCoords = this.getCoordinates(playerId, position);
        
        if (!playerCoords) {
            console.error(`No coordinates for position ${position}`);
            return;
        }
        
        // Check if landed on safe cell
        const isSafeCell = SAFE_CELLS.some(cell => 
            cell[0] === playerCoords[0] && cell[1] === playerCoords[1]
        );
        
        if (isSafeCell) {
            console.log(`Landed on safe cell at ${playerCoords}, no capture`);
            return;
        }
        
        // Check other players' knights
        this.players.forEach(otherPlayer => {
            if (otherPlayer.id === playerId) return;
            
            otherPlayer.tokens.forEach((otherPos, otherIndex) => {
                if (otherPos === -1 || otherPos >= 51) return;
                
                const otherCoords = this.getCoordinates(otherPlayer.id, otherPos);
                if (!otherCoords) return;
                
                // Check if positions match exactly
                if (playerCoords[0] === otherCoords[0] && playerCoords[1] === otherCoords[1]) {
                    // Capture!
                    console.log(`Capture! ${player.name} at ${playerCoords} captures ${otherPlayer.name} at ${otherCoords}`);
                    
                    otherPlayer.tokens[otherIndex] = -1; // Send back to base
                    this.addToLog(`${player.name} captured ${otherPlayer.name}'s knight!`, 'capture');
                    this.playSound('capture');
                    
                    // Animation for captured knight
                    const capturedKnight = document.querySelector(
                        `.knight[data-color="${otherPlayer.color}"][data-number="${otherIndex + 1}"]`
                    );
                    if (capturedKnight) {
                        capturedKnight.style.animation = 'none';
                        setTimeout(() => {
                            capturedKnight.style.animation = 'captureAnimation 0.5s forwards';
                        }, 10);
                    }
                }
            });
        });
    }

        nextTurn() {
            do {
                this.currentPlayerIndex =
                (this.currentPlayerIndex + 1) % this.players.length;
            } while (
                !isPlayerActive(this.getCurrentPlayer().color)
            );

            this.hasRolled = false;
            this.diceValue = 0;
            this.selectedToken = null;
            this.updateUI();

            const player = this.getCurrentPlayer();
            this.addToLog(`${player.name}'s turn`, 'turn');

            // 🤖 AI hook
            if (
                currentGameMode === GAME_MODE.HUMAN_VS_AI &&
                player.color === AI_PLAYER_COLOR
            ) {
                setTimeout(() => this.runAITurn(), 800);
            }
            }
        

        //     runAITurn() {
        // if (!this.gameActive || this.hasRolled) return;

        // // 1️⃣ Roll dice
        // this.rollDice();

        // // 2️⃣ Wait for dice animation
        // setTimeout(() => {
        //     const player = this.getCurrentPlayer();

        //     // If no move possible → skip
        //     if (!this.canPlayerMove(player)) {
        //     this.nextTurn();
        //     return;
        //     }

        //     // 3️⃣ Pick FIRST valid token (safe, simple AI)
        //     for (let i = 0; i < player.tokens.length; i++) {
        //     if (this.canTokenMove(player, player.tokens[i], i)) {
        //         this.moveToken(player.id, i);
        //         break;
        //     }
        //     }
        // }, 1200);
        // }


    /* ================= 7. UI UPDATES & UTILITIES ================= */
    updateUI() {
        const player = this.getCurrentPlayer();
        
        // Update turn indicator
        this.uiElements.turnIndicator.innerHTML = `
            <i class="fas fa-flag-checkered"></i> 
            <span>${player.name}'s Turn ${this.hasRolled ? `(Rolled: ${this.diceValue})` : ''}</span>
        `;
        
        // Update player cards
        Object.keys(this.uiElements.playerCards).forEach(color => {
            const card = this.uiElements.playerCards[color];
            if (color === player.color) {
                card.classList.add('active');
                card.querySelector('.status-text').textContent = 'Your Turn';
            } else {
                card.classList.remove('active');
                card.querySelector('.status-text').textContent = 'Waiting';
            }
        });
        
        // Update dice button
        this.uiElements.rollBtn.disabled = this.hasRolled || !this.gameActive;
        this.uiElements.rollBtn.innerHTML = this.hasRolled ? 
            `<i class="fas fa-hand-pointer"></i> SELECT KNIGHT` : 
            `<i class="fas fa-dice"></i> ROLL DICE`;
    }

    updateHomeCount(playerColor) {
        const player = this.players.find(p => p.color === playerColor);
        if (player && this.uiElements.homeCounts[playerColor]) {
            this.uiElements.homeCounts[playerColor].textContent = `${player.homeCount}/4`;
            
            // Update token icons
            this.uiElements.tokenIcons[playerColor].forEach((icon, index) => {
                if (player.tokens[index] === 56) {
                    icon.classList.add('home');
                    icon.innerHTML = '<span>🏠</span>';
                }
            });
        }
    }

    addToLog(message, type = 'info') {
        const logEntry = document.createElement('p');
        logEntry.textContent = `[${this.getCurrentTime()}] ${message}`;
        
        // Add type-based styling
        switch(type) {
            case 'dice':
                logEntry.style.color = '#6c5ce7';
                logEntry.style.fontWeight = '600';
                break;
            case 'move':
                logEntry.style.color = '#2ecc71';
                break;
            case 'capture':
                logEntry.style.color = '#e74c3c';
                logEntry.style.fontWeight = '600';
                break;
            case 'success':
                logEntry.style.color = '#27ae60';
                logEntry.style.fontWeight = '600';
                break;
            case 'warning':
                logEntry.style.color = '#f39c12';
                break;
            case 'victory':
                logEntry.style.color = '#9b59b6';
                logEntry.style.fontWeight = '700';
                logEntry.style.fontSize = '1.1em';
                break;
            case 'arrow':
                logEntry.style.color = '#00b894';
                break;
            case 'home':
                logEntry.style.color = '#3498db';
                break;
            case 'bonus':
                logEntry.style.color = '#f1c40f';
                break;
            case 'turn':
                logEntry.style.color = '#9b59b6';
                logEntry.style.fontWeight = '600';
                break;
        }
        
        this.uiElements.gameLog.appendChild(logEntry);
        this.uiElements.gameLog.scrollTop = this.uiElements.gameLog.scrollHeight;
        
        // Add to move history
        this.moveHistory.push({
            time: new Date(),
            message,
            type,
            player: this.getCurrentPlayer().name,
            diceValue: this.diceValue
        });
    }

    getCurrentTime() {
        const now = new Date();
        return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    }

    declareWinner(player) {
        this.gameActive = false;
        this.uiElements.rollBtn.disabled = true;
        
        // Play win sound
        this.playSound('win');
        
        // Create victory message
        const victoryModal = document.createElement('div');
        victoryModal.className = 'modal active';
        victoryModal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header" style="background: linear-gradient(to right, 
                    ${player.color === 'red' ? '#ff4757' : 
                      player.color === 'blue' ? '#3742fa' : 
                      player.color === 'green' ? '#2ed573' : '#ffa502'}, 
                    ${player.color === 'red' ? '#c0392b' : 
                      player.color === 'blue' ? '#2980b9' : 
                      player.color === 'green' ? '#27ae60' : '#e67e22'})">
                    <h3><i class="fas fa-trophy"></i> VICTORY!</h3>
                    <button class="btn-close" id="close-victory">&times;</button>
                </div>
                <div class="modal-body" style="text-align: center; padding: 40px;">
                    <div class="victory-content">
                        <div class="victory-knight" style="margin: 0 auto 30px; width: 120px; height: 150px;">
                            <div class="knight ${player.color}">
                                <div class="knight-body">
                                    <div class="knight-helmet">
                                        <div class="knight-crest"></div>
                                    </div>
                                    <div class="knight-head">
                                        <div class="knight-face">
                                            <div class="knight-eye left"></div>
                                            <div class="knight-eye right"></div>
                                            <div class="knight-mouth"></div>
                                        </div>
                                    </div>
                                    <div class="knight-armor"></div>
                                    <div class="knight-shield">🏆</div>
                                    <div class="knight-sword"></div>
                                    <div class="knight-legs">
                                        <div class="knight-leg"></div>
                                        <div class="knight-leg"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <h2 style="color: ${player.color === 'red' ? '#ff4757' : 
                                      player.color === 'blue' ? '#3742fa' : 
                                      player.color === 'green' ? '#2ed573' : '#ffa502'};
                             margin-bottom: 20px;">
                            ${player.name.toUpperCase()} WINS!
                        </h2>
                        <p style="font-size: 1.2rem; margin-bottom: 30px; color: #7f8c8d;">
                            All 4 knights reached home safely!
                        </p>
                        <button class="btn btn-roll" id="play-again" style="background: linear-gradient(to right, #2ed573, #27ae60);">
                            <i class="fas fa-play"></i> Play Again
                        </button>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(victoryModal);
        
        // Add event listeners for victory modal
        document.getElementById('close-victory').addEventListener('click', () => {
            victoryModal.remove();
        });
        
        document.getElementById('play-again').addEventListener('click', () => {
            victoryModal.remove();
            this.resetGame();
        });
        
        // Close on outside click
        victoryModal.addEventListener('click', (e) => {
            if (e.target === victoryModal) {
                victoryModal.remove();
            }
        });
        
        this.addToLog(`${player.name} WINS THE GAME! 🎉`, 'victory');
    }

    /* ================= 8. GAME CONTROLS ================= */
    resetGame() {
        // Reset game state
        this.players = [
            { 
                id: 1, 
                color: 'red', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Red',
                startCell: [6,1],
                turnOrder: 1
            },
            { 
                id: 3, 
                color: 'blue', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Blue',
                startCell: [1,8],
                turnOrder: 2
            },
            { 
                id: 4, 
                color: 'yellow', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Yellow',
                startCell: [8,13],
                turnOrder: 3
            },
            { 
                id: 2, 
                color: 'green', 
                tokens: [-1, -1, -1, -1], 
                homeCount: 0,
                name: 'Green',
                startCell: [13,6],
                turnOrder: 4
            }
        ];
        
        this.currentPlayerIndex = 0;
        this.diceValue = 0;
        this.hasRolled = false;
        this.gameActive = true;
        this.selectedToken = null;
        this.moveHistory = [];
        this.isProcessingMove = false;
        
        // Clear game log
        this.uiElements.gameLog.innerHTML = '<p>Game started! Red player begins.</p>';
        
        // Reset UI
        this.updateUI();
        this.updateDiceFace('?');
        
        // Reset home counts
        Object.keys(this.uiElements.homeCounts).forEach(color => {
            this.uiElements.homeCounts[color].textContent = '0/4';
        });
        
        // Reset token icons
        Object.values(this.uiElements.tokenIcons).forEach(icons => {
            icons.forEach(icon => {
                icon.classList.remove('home');
                icon.innerHTML = `<span>${icon.dataset.token + 1}</span>`;
            });
        });
        
        // Redraw knights
        this.drawKnights();
        
        this.addToLog('Game reset! Starting fresh.', 'info');
    }

    // toggleSound() {
    //     this.soundEnabled = !this.soundEnabled;
    //     const soundBtn = this.uiElements.soundBtn;
        
    //     if (this.soundEnabled) {
    //         soundBtn.innerHTML = '<i class="fas fa-volume-up"></i> SOUND ON';
    //         soundBtn.style.background = 'linear-gradient(to right, #2ed573, #27ae60)';
    //         soundBtn.style.color = 'white';
    //     } else {
    //         soundBtn.innerHTML = '<i class="fas fa-volume-mute"></i> SOUND OFF';
    //         soundBtn.style.background = '#bdc3c7';
    //         soundBtn.style.color = '#7f8c8d';
    //     }
        
    //     this.addToLog(`Sound ${this.soundEnabled ? 'enabled' : 'disabled'}`, 'info');
    // }
   toggleSound() {
    this.audioEnabled = !this.audioEnabled;
    const soundBtn = this.uiElements.soundBtn;
    
    if (this.audioEnabled) {
        soundBtn.innerHTML = '<i class="fas fa-volume-up"></i> SOUND ON';
        soundBtn.style.background = 'linear-gradient(to right, #2ed573, #27ae60)';
        soundBtn.style.color = 'white';
        
        // If audio was disabled but now enabled, try to play a test sound
        setTimeout(() => {
            if (this.audioAllowed) {
                this.playSound('move');
                this.addToLog('Sound enabled 🔊', 'info');
            }
        }, 100);
        
    } else {
        soundBtn.innerHTML = '<i class="fas fa-volume-mute"></i> SOUND OFF';
        soundBtn.style.background = '#bdc3c7';
        soundBtn.style.color = '#7f8c8d';
        this.addToLog('Sound muted 🔇', 'info');
    }
    }

    showRules() {
        this.uiElements.rulesModal.classList.add('active');
    }

    hideRules() {
        this.uiElements.rulesModal.classList.remove('active');
    }
}

/* ================= 9. INITIALIZE GAME ================= */
// Initialize game when page loads
document.addEventListener('DOMContentLoaded', () => {
    // Create game instance
    window.ludoGame = new LudoGame();
    document.getElementById("game-mode").addEventListener("change", e => {
  currentGameMode = e.target.value;
    window.ludoGame.resetGame(); // existing reset method
    });

    // Add capture animation CSS
    const style = document.createElement('style');
    style.textContent = `
        @keyframes captureAnimation {
            0% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.5); opacity: 0.5; }
            100% { transform: scale(0); opacity: 0; display: none; }
        }
        
        .knight.movable {
            animation: bounce 0.5s infinite alternate;
        }
        
        @keyframes bounce {
            from { transform: translateY(0); }
            to { transform: translateY(-5px); }
        }
    `;
    document.head.appendChild(style);
    
    console.log('✅ Ludo Game Fixed Version Loaded!');
    console.log('🔄 Turn Order: Red → Blue → Yellow → Green');
    console.log('🎲 Dice shows proper faces');
    console.log('⚡ Arrows work immediately');
    console.log('🛡️ Capture logic fixed');
});

function updatePlayerVisualState() {
  ["red","blue","yellow","green"].forEach(color => {
    const base = document.querySelector(`.base.${color}`);
    if (!base) return;

    if (isPlayerActive(color)) {
      base.classList.remove("inactive-player");
    } else {
      base.classList.add("inactive-player");
    }
  });
}

document.getElementById("game-mode").addEventListener("change", e => {
  currentGameMode = e.target.value;
  window.ludoGame.resetGame();
  updatePlayerVisualState();
});
