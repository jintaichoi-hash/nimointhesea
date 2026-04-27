const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const playerScoreEl = document.getElementById('playerScore');
const krillCountEl = document.getElementById('krillCount');
const timerDisplayEl = document.getElementById('timerDisplay');
const restartButton = document.getElementById('restartButton');
const themeToggle = document.getElementById('themeToggle');
const soundToggle = document.getElementById('soundToggle');

// Sound Manager using Web Audio API
class SoundManager {
    constructor() {
        this.ctx = null;
        this.isMuted = localStorage.getItem('muted') === 'true';
        this.musicStarted = false;
        this.updateButton();
    }

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    updateButton() {
        soundToggle.textContent = this.isMuted ? '🔇' : '🔊';
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        localStorage.setItem('muted', this.isMuted);
        this.updateButton();
        if (this.isMuted) {
            this.stopMusic();
        } else if (gameStarted && gameActive) {
            this.startMusic();
        }
    }

    playJump() {
        if (this.isMuted) return;
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playEat() {
        if (this.isMuted) return;
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.05);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playGameOver() {
        if (this.isMuted) return;
        this.init();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.5);
    }

    startMusic() {
        if (this.isMuted || this.musicStarted) return;
        this.init();
        this.musicStarted = true;
        this.playMusicNote();
    }

    playMusicNote() {
        if (!this.musicStarted || this.isMuted) return;
        const notes = [261.63, 293.66, 329.63, 349.23, 392.00]; // C4, D4, E4, F4, G4
        const note = notes[Math.floor(Math.random() * notes.length)];
        
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note, this.ctx.currentTime);
        gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 1);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 1);
        
        this.musicTimeout = setTimeout(() => this.playMusicNote(), 500);
    }

    stopMusic() {
        this.musicStarted = false;
        if (this.musicTimeout) clearTimeout(this.musicTimeout);
    }
}

const sounds = new SoundManager();

soundToggle.addEventListener('click', () => sounds.toggleMute());

// Theme Management
let currentTheme = localStorage.getItem('theme') || 'light';
document.documentElement.setAttribute('data-theme', currentTheme);

themeToggle.addEventListener('click', () => {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('theme', currentTheme);
});

const screenWidth = 1800; 
const screenHeight = 1000; 
canvas.width = screenWidth;
canvas.height = screenHeight;

// Game properties
const nemoRadius = 40;
const sharkRadius = 70;
const squidRadius = 50;
const krillRadius = 15;
const dolphinRadius = 60;
const turtleRadius = 85;
const stingrayRadius = 60;
const gravity = 0.8;
const jumpForce = -14;
const gameTimeLimit = 180; // 3 minutes in seconds

let survivalTimePoints = 0;
let bonusPoints = 0;
let krillsEaten = 0;
let timeLeft = gameTimeLimit;
let gameActive = true;
let gameStarted = false; 
let startTime = 0;
let lastTick = 0;
let turtleSpawned = false;

let nemo = { 
    x: screenWidth / 2, 
    y: screenHeight / 2, 
    vy: 0, 
    radius: nemoRadius, 
    bounce: 1,
    facing: 1 // 1 for right, -1 for left
};
let sharks = [];
let dolphins = [];
let turtles = [];
let squids = [];
let stingrays = [];
let ripples = [];
let bubbles = [];
let crabs = [];
let krills = [];

function initBubbles() {
    bubbles = [];
    for (let i = 0; i < 30; i++) {
        bubbles.push({
            x: Math.random() * screenWidth,
            y: Math.random() * screenHeight,
            r: Math.random() * 4 + 1,
            speed: Math.random() * 2 + 1,
            opacity: Math.random() * 0.5 + 0.1
        });
    }
}

function initCrabs() {
    crabs = [];
    for (let i = 0; i < 4; i++) {
        crabs.push({
            x: Math.random() * screenWidth,
            y: screenHeight - 35,
            vx: (Math.random() - 0.5) * 4,
            r: 20,
            legAngle: 0
        });
    }
}

function initSharks() {
    sharks = [];
    for (let i = 0; i < 3; i++) { 
        const side = Math.random() > 0.5 ? 'left' : 'right';
        sharks.push({
            x: Math.random() * screenWidth,
            y: Math.random() * (screenHeight - 250) + 100,
            vx: (side === 'left' ? 1 : -1) * (Math.random() * 4 + 2),
            vy: (Math.random() - 0.5) * 3,
            radius: sharkRadius,
            oscillation: Math.random() * Math.PI * 2
        });
    }
}

function spawnShark() {
    const side = Math.random() > 0.5 ? 'left' : 'right';
    sharks.push({
        x: side === 'left' ? -200 : screenWidth + 200,
        y: Math.random() * (screenHeight - 250) + 100,
        vx: (side === 'left' ? 1 : -1) * (Math.random() * 4 + 2),
        vy: (Math.random() - 0.5) * 3,
        radius: sharkRadius,
        oscillation: Math.random() * Math.PI * 2
    });
}

function initDolphins() {
    dolphins = [];
    for (let i = 0; i < 2; i++) {
        const side = Math.random() > 0.5 ? 'left' : 'right';
        dolphins.push({
            x: Math.random() * screenWidth,
            y: Math.random() * (screenHeight - 300) + 150,
            vx: (side === 'left' ? 1 : -1) * (Math.random() * 2 + 3),
            radius: dolphinRadius,
            oscillation: Math.random() * Math.PI * 2
        });
    }
}

function spawnTurtle() {
    const side = Math.random() > 0.5 ? 'left' : 'right';
    turtles.push({
        x: side === 'left' ? -200 : screenWidth + 200,
        y: Math.random() * (screenHeight - 400) + 200,
        vx: (side === 'left' ? 1 : -1) * 1.5,
        radius: turtleRadius,
        oscillation: 0
    });
    turtleSpawned = true;
}

function spawnSquid() {
    const side = Math.random() > 0.5 ? 'left' : 'right';
    squids.push({
        x: side === 'left' ? -100 : screenWidth + 100,
        y: Math.random() * (screenHeight - 200) + 100,
        vx: (side === 'left' ? 1 : -1) * (Math.random() * 3 + 4),
        radius: squidRadius,
        oscillation: 0,
        jetTimer: 0
    });
}

function spawnStingray() {
    const side = Math.random() > 0.5 ? 'left' : 'right';
    stingrays.push({
        x: side === 'left' ? -200 : screenWidth + 200,
        y: Math.random() * (screenHeight - 300) + 150,
        vx: (side === 'left' ? 1 : -1) * (Math.random() * 1.5 + 2),
        radius: stingrayRadius,
        oscillation: Math.random() * Math.PI * 2
    });
}

function spawnKrill() {
    const side = Math.random() > 0.5 ? 'left' : 'right';
    krills.push({
        x: side === 'left' ? -50 : screenWidth + 50,
        y: Math.random() * (screenHeight - 200) + 100,
        vx: (side === 'left' ? 1 : -1) * (Math.random() * 2 + 1),
        vy: (Math.random() - 0.5) * 1,
        radius: krillRadius,
        oscillation: Math.random() * Math.PI * 2
    });
}

function createRipple(x, y, color = 'rgba(255, 255, 255, 0.6)') {
    ripples.push({ x, y, r: 5, opacity: 0.6, color });
}

function drawNemo(ctx, x, y, radius, bounce, vy, facing) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(bounce * facing, bounce);
    ctx.rotate(Math.max(-0.4, Math.min(0.4, vy * 0.04 * facing)));

    const r = radius;

    // Tail
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.lineTo(-r * 1.5, -r * 0.7);
    ctx.lineTo(-r * 1.3, 0);
    ctx.lineTo(-r * 1.5, r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Body
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.3, r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White Stripes
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-r * 0.6, 0, r * 0.2, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.25, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(r * 0.5, 0, r * 0.15, r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // Eye
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(r * 0.8, -r * 0.2, r * 0.18, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(r * 0.85, -r * 0.2, r * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Fins
    ctx.fillStyle = '#FF8C00';
    ctx.beginPath();
    ctx.moveTo(r * 0.1, -r * 0.6);
    ctx.quadraticCurveTo(r * 0.1, -r * 1.1, -r * 0.4, -r * 0.6);
    ctx.fill(); ctx.stroke();

    ctx.restore();
}

function drawShark(ctx, shark) {
    ctx.save();
    ctx.translate(shark.x, shark.y);
    if (shark.vx < 0) ctx.scale(-1, 1);
    const r = shark.radius;
    const bite = Math.sin(shark.oscillation * 2) * 0.1;

    // Body Gradient
    const bodyGrad = ctx.createLinearGradient(0, -r, 0, r);
    bodyGrad.addColorStop(0, '#78909c'); // Top
    bodyGrad.addColorStop(0.6, '#546e7a'); // Middle
    bodyGrad.addColorStop(1, '#cfd8dc'); // Belly (lighter)

    // Main Body Shape
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.quadraticCurveTo(0, -r * 1.2, -r * 1.5, 0);
    ctx.quadraticCurveTo(0, r * 1.2, r * 1.2, 0);
    ctx.fill();

    // Body Stripes (Enhanced)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.quadraticCurveTo(0, -r * 1.2, -r * 1.5, 0);
    ctx.quadraticCurveTo(0, r * 1.2, r * 1.2, 0);
    ctx.clip();
    
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)'; // Darker and more visible
    ctx.lineWidth = r * 0.12;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
        const sx = -r * 1.2 + (i * r * 0.4);
        ctx.beginPath();
        ctx.moveTo(sx, -r);
        ctx.lineTo(sx - r * 0.4, r);
        ctx.stroke();
    }
    ctx.restore();

    // Belly Line (Separation)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, r * 0.1);
    ctx.quadraticCurveTo(0, r * 0.4, r * 0.8, r * 0.1);
    ctx.stroke();

    // Tail and Fins (Same body gradient)
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.moveTo(-r * 1.3, 0);
    ctx.lineTo(-r * 2.0, -r * 0.7);
    ctx.lineTo(-r * 1.7, 0);
    ctx.lineTo(-r * 2.0, r * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.5);
    ctx.lineTo(-r * 0.6, -r * 1.2);
    ctx.lineTo(-r * 0.8, -r * 0.4);
    ctx.fill();
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    ctx.moveTo(r * 0.6, r * 0.1);
    ctx.lineTo(r * 1.3, r * (0.4 + bite));
    ctx.lineTo(r * 0.8, 0);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 3; i++) {
        const tx = r * (0.8 + i * 0.15);
        const ty = r * (0.15 + bite * 0.5);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 5, ty + 10);
        ctx.lineTo(tx + 5, ty + 10);
        ctx.fill();
    }
    ctx.fillStyle = '#d32f2f';
    ctx.beginPath();
    ctx.arc(r * 0.8, -r * 0.3, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(r * 0.82, -r * 0.3, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawDolphin(ctx, dolphin) {
    ctx.save();
    ctx.translate(dolphin.x, dolphin.y);
    if (dolphin.vx < 0) ctx.scale(-1, 1);
    const r = dolphin.radius;
    const wave = Math.sin(dolphin.oscillation) * 0.2;

    // Body
    ctx.fillStyle = '#90caf9';
    ctx.beginPath();
    ctx.moveTo(r * 1.5, 0); // Snout
    ctx.bezierCurveTo(r * 0.5, -r * 1.2, -r * 1.0, -r * 0.8, -r * 2.0, r * 0.5); // Back
    ctx.bezierCurveTo(-r * 1.0, r * 1.2, r * 0.5, r * 0.5, r * 1.5, 0); // Belly
    ctx.fill();

    // Tail
    ctx.beginPath();
    ctx.moveTo(-r * 1.8, r * 0.3);
    ctx.lineTo(-r * 2.5, r * (0.8 + wave));
    ctx.lineTo(-r * 2.2, r * 0.4);
    ctx.lineTo(-r * 2.5, r * (0.1 - wave));
    ctx.closePath();
    ctx.fill();

    // Dorsal Fin
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, -r * 0.7);
    ctx.quadraticCurveTo(-r * 0.5, -r * 1.3, -r * 1.0, -r * 0.6);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#1a237e';
    ctx.beginPath();
    ctx.arc(r * 0.8, -r * 0.1, r * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawTurtle(ctx, turtle) {
    ctx.save();
    ctx.translate(turtle.x, turtle.y);
    if (turtle.vx < 0) ctx.scale(-1, 1);
    const r = turtle.radius;
    const paddle = Math.sin(turtle.oscillation) * 0.3;

    // Paddles (Fins)
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.ellipse(r * 0.3, -r * 0.6, r * 0.6, r * 0.3, paddle, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(r * 0.3, r * 0.6, r * 0.6, r * 0.3, -paddle, 0, Math.PI * 2);
    ctx.fill();

    // Shell
    const shellGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    shellGradient.addColorStop(0, '#558b2f');
    shellGradient.addColorStop(1, '#33691e');
    ctx.fillStyle = shellGradient;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b5e20';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Shell Pattern (Hexagons-ish)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * r * 0.8, Math.sin(angle) * r * 0.6);
        ctx.stroke();
    }

    // Head
    ctx.fillStyle = '#2e7d32';
    ctx.beginPath();
    ctx.ellipse(r * 0.9, 0, r * 0.35, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(r * 1.05, -r * 0.05, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(r * 1.08, -r * 0.05, r * 0.03, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawSquid(ctx, squid) {
    ctx.save();
    ctx.translate(squid.x, squid.y);
    if (squid.vx < 0) ctx.scale(-1, 1);
    const r = squid.radius;
    const jet = Math.sin(squid.oscillation * 4) * 0.2;

    // Mantle (Body)
    ctx.fillStyle = '#ff7043';
    ctx.beginPath();
    ctx.moveTo(r * 0.8, 0);
    ctx.quadraticCurveTo(0, -r * 0.6, -r * 1.0, 0);
    ctx.quadraticCurveTo(0, r * 0.6, r * 0.8, 0);
    ctx.fill();

    // Eyes Area
    ctx.beginPath();
    ctx.arc(r * 0.6, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(r * 0.7, -r * 0.12, r * 0.08, 0, Math.PI * 2);
    ctx.arc(r * 0.7, r * 0.12, r * 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(r * 0.72, -r * 0.12, r * 0.04, 0, Math.PI * 2);
    ctx.arc(r * 0.72, r * 0.12, r * 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Tentacles
    ctx.strokeStyle = '#ff7043';
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
        const angleOffset = (i - 2.5) * 4;
        const wave = Math.sin(squid.oscillation * 5 + i) * 10;
        ctx.beginPath();
        ctx.moveTo(-r * 0.5, angleOffset);
        ctx.quadraticCurveTo(-r * 1.5, angleOffset + wave, -r * 2.2, angleOffset + wave * 0.5);
        ctx.stroke();
    }

    ctx.restore();
}

function drawStingray(ctx, stingray) {
    ctx.save();
    ctx.translate(stingray.x, stingray.y);
    if (stingray.vx < 0) ctx.scale(-1, 1);
    const r = stingray.radius;
    const flap = Math.sin(stingray.oscillation) * 0.4;

    // Tail
    ctx.strokeStyle = '#546e7a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.quadraticCurveTo(-r * 1.5, Math.sin(stingray.oscillation) * 20, -r * 2.5, 0);
    ctx.stroke();

    // Body (Diamond shape)
    ctx.fillStyle = '#78909c';
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.quadraticCurveTo(0, -r * (0.8 + flap), -r * 0.8, 0);
    ctx.quadraticCurveTo(0, r * (0.8 + flap), r * 1.2, 0);
    ctx.fill();
    ctx.strokeStyle = '#455a64';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(r * 0.4, -r * 0.1, r * 0.05, 0, Math.PI * 2);
    ctx.arc(r * 0.4, r * 0.1, r * 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function drawKrill(ctx, krill) {
    ctx.save();
    ctx.translate(krill.x, krill.y);
    if (krill.vx < 0) ctx.scale(-1, 1);
    const r = krill.radius;
    const osc = Math.sin(krill.oscillation) * 5;
    ctx.fillStyle = 'rgba(255, 182, 193, 0.8)';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.2, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-r * 1.0, 0);
    ctx.lineTo(-r * 1.5, -r * 0.4 + osc * 0.1);
    ctx.lineTo(-r * 1.5, r * 0.4 - osc * 0.1);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 105, 180, 0.6)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-r * 0.5 + i * 5, r * 0.3);
        ctx.lineTo(-r * 0.5 + i * 5 + osc * 0.5, r * 0.8);
        ctx.stroke();
    }
    ctx.restore();
}

function drawCrab(ctx, crab) {
    ctx.save();
    ctx.translate(crab.x, crab.y);
    const r = crab.r;
    ctx.strokeStyle = '#d32f2f';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
        const angle = (i < 3 ? -1 : 1) * (0.5 + (i % 3) * 0.4) + Math.sin(crab.legAngle + i) * 0.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * r * 1.5, Math.sin(angle) * r * 1.5);
        ctx.stroke();
    }
    ctx.fillStyle = '#f44336';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.2, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-r * 0.4, -r * 0.6, r * 0.3, 0, Math.PI * 2);
    ctx.arc(r * 0.4, -r * 0.6, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(-r * 0.4, -r * 0.7, r * 0.1, 0, Math.PI * 2);
    ctx.arc(r * 0.4, -r * 0.7, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d32f2f';
    ctx.beginPath();
    ctx.arc(-r * 1.2, -r * 0.3, r * 0.5, 0, Math.PI * 2);
    ctx.arc(r * 1.2, -r * 0.3, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawBoard() {
    const gradient = ctx.createLinearGradient(0, 0, 0, screenHeight);
    if (currentTheme === 'light') {
        gradient.addColorStop(0, '#00d2ff');
        gradient.addColorStop(0.3, '#3a7bd5');
        gradient.addColorStop(1, '#004e92');
    } else {
        gradient.addColorStop(0, '#000428');
        gradient.addColorStop(1, '#004e92');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, screenWidth, screenHeight);

    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const offset = (Date.now() * 0.05 + i * 200) % screenWidth;
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset + 100, 0);
        ctx.lineTo(offset - 200, screenHeight);
        ctx.lineTo(offset - 400, screenHeight);
        ctx.closePath();
        ctx.fill();
    }
    ctx.restore();

    const floorY = screenHeight - 60;
    const sandColor = currentTheme === 'light' ? '#edc9af' : '#634e34';
    ctx.fillStyle = sandColor;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    for (let x = 0; x <= screenWidth; x += 50) {
        ctx.lineTo(x, floorY + Math.sin(x * 0.01) * 15);
    }
    ctx.lineTo(screenWidth, screenHeight);
    ctx.lineTo(0, screenHeight);
    ctx.fill();

    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let i = 0; i < 15; i++) {
        const sx = (i * 137) % screenWidth;
        const sh = 40 + (i * 23) % 60;
        ctx.beginPath();
        ctx.moveTo(sx, screenHeight - 20);
        ctx.quadraticCurveTo(sx + Math.sin(Date.now() * 0.002 + i) * 10, screenHeight - 20 - sh/2, sx, screenHeight - 20 - sh);
        ctx.stroke();
    }

    crabs.forEach(crab => drawCrab(ctx, crab));

    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    bubbles.forEach(b => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        b.y -= b.speed;
        b.x += Math.sin(b.y * 0.01) * 0.5;
        if (b.y < -10) { b.y = screenHeight + 10; b.x = Math.random() * screenWidth; }
    });

    ctx.lineWidth = 2;
    for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];
        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, ripple.r, 0, Math.PI * 2);
        ctx.strokeStyle = ripple.color || `rgba(255, 255, 255, ${ripple.opacity})`;
        ctx.stroke();
        ripple.r += 1.5;
        ripple.opacity -= 0.015;
        if (ripple.opacity <= 0) ripples.splice(i, 1);
    }

    if (!gameStarted && gameActive) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, screenWidth, screenHeight);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 60px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText("nimo!", screenWidth / 2, screenHeight / 2);
        ctx.font = '30px sans-serif';
        ctx.fillText('Dodge predators, eat Krill! Dolphins are friends!', screenWidth / 2, screenHeight / 2 + 60);
    }

    if (!gameActive) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, screenWidth, screenHeight);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 100px sans-serif';
        ctx.textAlign = 'center';
        
        const isWin = timeLeft <= 0;
        ctx.fillText(isWin ? "YOU WIN!" : 'GAME OVER', screenWidth / 2, screenHeight / 2 - 40);
        
        ctx.font = '40px sans-serif';
        ctx.fillText(`Survival Score: ${survivalTimePoints + bonusPoints}`, screenWidth / 2, screenHeight / 2 + 40);
        ctx.fillText(`Total Krill Eaten: 🦐 ${krillsEaten}`, screenWidth / 2, screenHeight / 2 + 100);
        
        restartButton.style.display = 'block';
    }
}

function drawEntities() {
    krills.forEach(krill => drawKrill(ctx, krill));
    dolphins.forEach(dolphin => drawDolphin(ctx, dolphin));
    turtles.forEach(turtle => drawTurtle(ctx, turtle));
    squids.forEach(squid => drawSquid(ctx, squid));
    stingrays.forEach(stingray => drawStingray(ctx, stingray));
    sharks.forEach(shark => drawShark(ctx, shark));
    drawNemo(ctx, nemo.x, nemo.y, nemo.radius, nemo.bounce, nemo.vy, nemo.facing);
}

function updateGame() {
    if (!gameActive || !gameStarted) return;

    const now = Date.now();
    survivalTimePoints = Math.floor((now - startTime) / 1000);
    
    if (now - lastTick >= 1000) {
        timeLeft--;
        lastTick = now;
        if (timeLeft <= 0) { 
            timeLeft = 0; 
            gameActive = false; 
            sounds.playGameOver();
            sounds.stopMusic();
        }
        const m = Math.floor(timeLeft / 60);
        const s = (timeLeft % 60).toString().padStart(2, '0');
        timerDisplayEl.textContent = `${m}:${s}`;
    }

    playerScoreEl.textContent = survivalTimePoints + bonusPoints;

    if (survivalTimePoints >= 30 && !turtleSpawned) {
        spawnTurtle();
    }

    if (survivalTimePoints >= 60 && Math.random() < 0.01 && squids.length < 3) {
        spawnSquid();
    }

    if (survivalTimePoints >= 60 && Math.random() < 0.008 && stingrays.length < 2) {
        spawnStingray();
    }

    const targetSharkCount = 3 + Math.floor(survivalTimePoints / 60);
    if (sharks.length < targetSharkCount) {
        spawnShark();
    }

    if (nemo.bounce > 1) nemo.bounce -= 0.05;
    else nemo.bounce = 1;

    nemo.vy += gravity;
    nemo.y += nemo.vy;

    if (nemo.y + nemo.radius > screenHeight - 40) {
        nemo.y = screenHeight - 40 - nemo.radius;
        gameActive = false;
        sounds.playGameOver();
        sounds.stopMusic();
        createRipple(nemo.x, nemo.y);
        return;
    }

    if (nemo.y - nemo.radius < 0) { nemo.y = nemo.radius; nemo.vy = 0; }

    sharks.forEach(shark => {
        shark.x += shark.vx;
        shark.y += shark.vy + Math.sin(shark.oscillation) * 2;
        shark.oscillation += 0.05;
        if (shark.x < -200) shark.x = screenWidth + 200;
        else if (shark.x > screenWidth + 200) shark.x = -200;
        if (shark.y < 50 || shark.y > screenHeight - 150) shark.vy *= -1;
        const dist = Math.hypot(nemo.x - shark.x, nemo.y - shark.y);
        if (dist < (nemo.radius * 0.7 + shark.radius * 1.0)) { 
            gameActive = false; 
            sounds.playGameOver();
            sounds.stopMusic();
            createRipple(nemo.x, nemo.y); 
        }
    });

    squids.forEach((squid, idx) => {
        squid.jetTimer += 0.05;
        const speedMult = Math.abs(Math.sin(squid.jetTimer)) > 0.8 ? 2 : 0.5;
        squid.x += squid.vx * speedMult;
        squid.oscillation += 0.1;
        
        if (squid.x < -300 || squid.x > screenWidth + 300) {
            squids.splice(idx, 1);
            return;
        }
        const dist = Math.hypot(nemo.x - squid.x, nemo.y - squid.y);
        if (dist < (nemo.radius * 0.7 + squid.radius * 0.8)) {
            gameActive = false;
            sounds.playGameOver();
            sounds.stopMusic();
            createRipple(nemo.x, nemo.y);
        }
    });

    stingrays.forEach((stingray, idx) => {
        stingray.x += stingray.vx;
        stingray.oscillation += 0.05;
        if (stingray.x < -300 || stingray.x > screenWidth + 300) {
            stingrays.splice(idx, 1);
            return;
        }
        const dist = Math.hypot(nemo.x - stingray.x, nemo.y - stingray.y);
        if (dist < (nemo.radius * 0.7 + stingray.radius * 0.7)) {
            gameActive = false;
            sounds.playGameOver();
            sounds.stopMusic();
            createRipple(nemo.x, nemo.y);
        }
    });

    dolphins.forEach(dolphin => {
        dolphin.x += dolphin.vx;
        dolphin.y += Math.sin(dolphin.oscillation) * 4;
        dolphin.oscillation += 0.03;
        if (dolphin.x < -300) dolphin.x = screenWidth + 300;
        else if (dolphin.x > screenWidth + 300) dolphin.x = -300;
    });

    turtles.forEach(turtle => {
        turtle.x += turtle.vx;
        turtle.oscillation += 0.02;
        if (turtle.x < -400) turtle.x = screenWidth + 400;
        else if (turtle.x > screenWidth + 400) turtle.x = -400;
    });

    if (Math.random() < 0.015 && krills.length < 5) spawnKrill();
    for (let i = krills.length - 1; i >= 0; i--) {
        const k = krills[i];
        k.x += k.vx;
        k.y += k.vy + Math.sin(k.oscillation) * 1.5;
        k.oscillation += 0.08;
        if (k.x < -100 || k.x > screenWidth + 100) { krills.splice(i, 1); continue; }
        const dist = Math.hypot(nemo.x - k.x, nemo.y - k.y);
        if (dist < nemo.radius + k.radius) {
            bonusPoints += 5;
            krillsEaten++;
            krillCountEl.textContent = krillsEaten;
            sounds.playEat();
            createRipple(k.x, k.y, 'rgba(255, 182, 193, 0.8)');
            krills.splice(i, 1);
        }
    }

    crabs.forEach(crab => {
        crab.x += crab.vx;
        crab.legAngle += 0.2;
        if (crab.x < 0 || crab.x > screenWidth) crab.vx *= -1;
    });

    if (Math.random() < 0.01) createRipple(Math.random() * screenWidth, Math.random() * (screenHeight - 50));
}

function resetGame() {
    survivalTimePoints = 0;
    bonusPoints = 0;
    krillsEaten = 0;
    timeLeft = gameTimeLimit;
    gameActive = true;
    gameStarted = false;
    turtleSpawned = false;
    ripples = [];
    krills = [];
    turtles = [];
    squids = [];
    stingrays = [];
    playerScoreEl.textContent = '0';
    krillCountEl.textContent = '0';
    timerDisplayEl.textContent = '3:00';
    restartButton.style.display = 'none';
    nemo.x = screenWidth / 2;
    nemo.y = screenHeight / 2;
    nemo.vy = 0;
    nemo.bounce = 1;
    nemo.facing = 1;
    initSharks();
    initDolphins();
    initBubbles();
    initCrabs();
    sounds.stopMusic();
}

function triggerJump() {
    if (!gameActive) return;
    if (!gameStarted) { 
        gameStarted = true; 
        startTime = Date.now(); 
        lastTick = startTime; 
        sounds.startMusic();
    }
    nemo.vy = jumpForce;
    nemo.bounce = 1.4;
    sounds.playJump();
    createRipple(nemo.x, nemo.y);
}

function updateInput(x) {
    if (!gameActive) return;
    if (x > nemo.x + 5) nemo.facing = 1;
    else if (x < nemo.x - 5) nemo.facing = -1;
    nemo.x = x;
}

function getMousePos(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: (clientX - rect.left) * (canvas.width / rect.width), y: (clientY - rect.top) * (canvas.height / rect.height) };
}

canvas.addEventListener('mousemove', e => updateInput(getMousePos(e).x));
canvas.addEventListener('mousedown', e => triggerJump());
canvas.addEventListener('touchmove', e => { e.preventDefault(); updateInput(getMousePos(e).x); }, { passive: false });
canvas.addEventListener('touchstart', e => { e.preventDefault(); updateInput(getMousePos(e).x); triggerJump(); }, { passive: false });
restartButton.addEventListener('click', e => { e.stopPropagation(); resetGame(); });

function gameLoop() {
    ctx.clearRect(0, 0, screenWidth, screenHeight);
    drawBoard();
    updateGame();
    drawEntities();
    requestAnimationFrame(gameLoop);
}

initSharks();
initDolphins();
initBubbles();
initCrabs();
gameLoop();
