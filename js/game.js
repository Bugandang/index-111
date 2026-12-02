const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    generateDirt();
});

// ──────────────────────────────────────────
// DATA
// ──────────────────────────────────────────
const CARS = [
    { name: 'Старая Лада',     color: '#8B0000', roof: '#6B0000', win: '#5a3e2e', reward: 10,   cost: 0,    owned: true  },
    { name: 'Toyota Camry',    color: '#1a3a6a', roof: '#122850', win: '#3a6090', reward: 30,   cost: 50,   owned: false },
    { name: 'BMW 5 Series',    color: '#111111', roof: '#0a0a0a', win: '#1a2a3a', reward: 100,  cost: 200,  owned: false },
    { name: 'Ferrari 458',     color: '#cc0000', roof: '#990000', win: '#2a4a6a', reward: 300,  cost: 600,  owned: false },
    { name: 'Lamborghini',     color: '#e8c700', roof: '#b09800', win: '#1a3050', reward: 800,  cost: 1500, owned: false },
];

let money        = 0;
let carIdx       = 0;
let gameState    = 'WASHING'; // 'WASHING' | 'DONE' | 'SHOP'
let dirtSpots    = [];
let totalInitial = 0;
let washProgress = 0;
let bubbles      = [];
let confetti     = [];
let mouseX       = 0;
let mouseY       = 0;
let mouseDown    = false;
let spongeAngle  = 0;
let camShake     = 0;

// ──────────────────────────────────────────
// LAYOUT HELPERS
// ──────────────────────────────────────────
function carBox() {
    const cx = canvas.width  / 2;
    const cy = canvas.height / 2 + 30;
    const w  = Math.min(560, canvas.width * 0.65);
    const h  = w * 0.36;
    return { cx, cy, x: cx - w/2, y: cy - h/2, w, h };
}

// ──────────────────────────────────────────
// DIRT
// ──────────────────────────────────────────
function generateDirt() {
    const b = carBox();
    dirtSpots = [];
    const n = 22 + Math.floor(Math.random() * 10);
    for (let i = 0; i < n; i++) {
        const zone = Math.random();
        let x, y;
        if (zone < 0.6) {
            // body
            x = b.x + 15 + Math.random() * (b.w - 30);
            y = b.y + 10 + Math.random() * (b.h - 20);
        } else {
            // roof area
            const rw = b.w * 0.55;
            x = b.cx - rw/2 + Math.random() * rw;
            y = b.y - b.h * 0.55 + Math.random() * (b.h * 0.5);
        }
        const op = 0.65 + Math.random() * 0.35;
        dirtSpots.push({
            x, y,
            r:    14 + Math.random() * 22,
            op,
            col:  Math.random() < 0.55 ? '#5a3510' : '#3e3e3e',
            seed: Math.random() * 10,
        });
    }
    totalInitial = dirtSpots.reduce((s, d) => s + d.op, 0);
    washProgress = 0;
    bubbles      = [];
    confetti     = [];
}

// ──────────────────────────────────────────
// EFFECTS
// ──────────────────────────────────────────
function spawnBubbles(x, y) {
    for (let i = 0; i < 4; i++) {
        bubbles.push({
            x: x + (Math.random() - .5) * 50,
            y: y + (Math.random() - .5) * 50,
            r:  2 + Math.random() * 7,
            vx: (Math.random() - .5) * 2.5,
            vy: -1 - Math.random() * 2.5,
            life: 1,
        });
    }
}

function spawnConfetti() {
    for (let i = 0; i < 80; i++) {
        confetti.push({
            x:  Math.random() * canvas.width,
            y: -10 - Math.random() * 200,
            vx: (Math.random() - .5) * 4,
            vy: 3 + Math.random() * 5,
            r:  4 + Math.random() * 6,
            col: `hsl(${Math.random()*360},90%,60%)`,
            rot: Math.random() * Math.PI * 2,
            rv:  (Math.random() - .5) * 0.15,
        });
    }
}

// ──────────────────────────────────────────
// DRAW — BACKGROUND
// ──────────────────────────────────────────
function drawBg() {
    const fy = canvas.height * 0.72;

    // wall
    const wg = ctx.createLinearGradient(0, 0, 0, fy);
    wg.addColorStop(0, '#9ab5cc');
    wg.addColorStop(1, '#6e95b2');
    ctx.fillStyle = wg;
    ctx.fillRect(0, 0, canvas.width, fy);

    // wall tiles
    ctx.strokeStyle = 'rgba(255,255,255,0.13)';
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 100) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, fy); ctx.stroke(); }
    for (let y = 0; y < fy; y += 80)             { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }

    // ceiling lamp glow
    const lg = ctx.createRadialGradient(canvas.width/2, 0, 0, canvas.width/2, 0, 450);
    lg.addColorStop(0, 'rgba(255,255,200,0.45)');
    lg.addColorStop(1, 'rgba(255,255,200,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // floor
    const fg = ctx.createLinearGradient(0, fy, 0, canvas.height);
    fg.addColorStop(0, '#4a4a4a');
    fg.addColorStop(1, '#252525');
    ctx.fillStyle = fg;
    ctx.fillRect(0, fy, canvas.width, canvas.height - fy);

    // floor perspective lines
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < canvas.width; x += 90) {
        ctx.beginPath(); ctx.moveTo(x, fy);
        ctx.lineTo(canvas.width/2 + (x - canvas.width/2)*3, canvas.height + 200);
        ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
        const py = fy + (canvas.height - fy) * (i / 5);
        ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(canvas.width, py); ctx.stroke();
    }

    // wet floor reflection
    ctx.fillStyle = 'rgba(100,160,220,0.08)';
    ctx.fillRect(0, fy, canvas.width, canvas.height - fy);
}

// ──────────────────────────────────────────
// DRAW — CAR
// ──────────────────────────────────────────
function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

function drawCar(car) {
    const { cx, cy, x, y, w, h } = carBox();

    // ── shadow ──
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, canvas.height * 0.72 - 4, w * 0.46, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // ── body ──
    ctx.fillStyle = car.color;
    rr(x, y, w, h, 22);
    ctx.fill();

    const bodyShine = ctx.createLinearGradient(x, y, x, y + h);
    bodyShine.addColorStop(0,   'rgba(255,255,255,0.38)');
    bodyShine.addColorStop(0.4, 'rgba(255,255,255,0.04)');
    bodyShine.addColorStop(1,   'rgba(0,0,0,0.22)');
    ctx.fillStyle = bodyShine;
    rr(x, y, w, h, 22);
    ctx.fill();

    // ── roof ──
    const rw  = w * 0.56;
    const rh  = h * 0.85;
    const rx  = cx - rw / 2;
    const ry  = y - rh + 12;
    ctx.fillStyle = car.roof;
    ctx.beginPath();
    ctx.moveTo(rx + 30, ry);
    ctx.lineTo(rx + rw - 30, ry);
    ctx.lineTo(rx + rw + 22, ry + rh);
    ctx.lineTo(rx - 22, ry + rh);
    ctx.closePath();
    ctx.fill();

    const roofShine = ctx.createLinearGradient(rx, ry, rx, ry + rh);
    roofShine.addColorStop(0,   'rgba(255,255,255,0.3)');
    roofShine.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    roofShine.addColorStop(1,   'rgba(0,0,0,0.15)');
    ctx.fillStyle = roofShine;
    ctx.beginPath();
    ctx.moveTo(rx + 30, ry);
    ctx.lineTo(rx + rw - 30, ry);
    ctx.lineTo(rx + rw + 22, ry + rh);
    ctx.lineTo(rx - 22, ry + rh);
    ctx.closePath();
    ctx.fill();

    // ── windshield ──
    ctx.fillStyle = car.win + 'cc';
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rx + 36, ry + 5);
    ctx.lineTo(rx + rw - 36, ry + 5);
    ctx.lineTo(rx + rw + 14, ry + rh - 6);
    ctx.lineTo(rx - 14, ry + rh - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // windshield glare
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(rx + 42, ry + 10);
    ctx.lineTo(rx + rw * 0.4, ry + 10);
    ctx.lineTo(rx + rw * 0.25, ry + rh - 10);
    ctx.lineTo(rx - 10, ry + rh - 10);
    ctx.closePath();
    ctx.fill();

    // ── headlights ──
    drawHeadlight(x + 22, y + 18, w * 0.15, h * 0.19);
    drawHeadlight(x + w - 22 - w * 0.15, y + 18, w * 0.15, h * 0.19);

    // ── grill ──
    ctx.fillStyle = '#111';
    rr(cx - w * 0.16, y + h * 0.36, w * 0.32, h * 0.34, 8);
    ctx.fill();
    ctx.strokeStyle = '#2a2a2a';
    ctx.lineWidth = 2;
    for (let gx = cx - w*0.14; gx < cx + w*0.14; gx += 18) {
        ctx.beginPath(); ctx.moveTo(gx, y + h*0.38); ctx.lineTo(gx, y + h*0.68); ctx.stroke();
    }
    for (let gy = y + h*0.44; gy < y + h*0.68; gy += 14) {
        ctx.beginPath(); ctx.moveTo(cx - w*0.15, gy); ctx.lineTo(cx + w*0.15, gy); ctx.stroke();
    }

    // logo
    ctx.beginPath();
    ctx.arc(cx, y + h * 0.5, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#c0c0c0';
    ctx.fill();
    ctx.strokeStyle = '#888'; ctx.lineWidth = 2; ctx.stroke();

    // ── bumper ──
    ctx.fillStyle = '#7a7a7a';
    rr(x + 12, y + h - 22, w - 24, 28, 8);
    ctx.fill();
    const bs = ctx.createLinearGradient(x + 12, y + h - 22, x + 12, y + h + 6);
    bs.addColorStop(0, 'rgba(255,255,255,0.38)');
    bs.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = bs;
    rr(x + 12, y + h - 22, w - 24, 28, 8);
    ctx.fill();

    // ── wheels ──
    const wr = w * 0.085;
    const wy = canvas.height * 0.72 + 2;
    drawWheel(x + w * 0.15, wy, wr);
    drawWheel(x + w * 0.85, wy, wr);
}

function drawHeadlight(lx, ly, lw, lh) {
    ctx.shadowColor = '#ffff99';
    ctx.shadowBlur  = 18;
    ctx.fillStyle   = '#fff8c0';
    rr(lx, ly, lw, lh, 7);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle  = '#ffffff';
    rr(lx + lw*0.12, ly + lh*0.15, lw*0.76, lh*0.7, 5);
    ctx.fill();
    // DRL strip
    ctx.fillStyle = 'rgba(255,255,220,0.7)';
    rr(lx + lw*0.1, ly + lh*0.78, lw*0.8, lh*0.14, 3);
    ctx.fill();
}

function drawWheel(wx, wy, r) {
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.ellipse(wx, wy, r, r * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b0b0b0';
    ctx.beginPath();
    ctx.ellipse(wx, wy, r * 0.68, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    const rg = ctx.createRadialGradient(wx - r*0.2, wy - r*0.1, 0, wx, wy, r * 0.68);
    rg.addColorStop(0, 'rgba(255,255,255,0.55)');
    rg.addColorStop(1, 'rgba(80,80,80,0.25)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(wx, wy, r * 0.68, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#666';
    ctx.beginPath();
    ctx.ellipse(wx, wy, r * 0.13, r * 0.05, 0, 0, Math.PI * 2);
    ctx.fill();
}

// ──────────────────────────────────────────
// DRAW — DIRT
// ──────────────────────────────────────────
function drawDirt() {
    dirtSpots.forEach(d => {
        if (d.op <= 0) return;
        ctx.globalAlpha = d.op;
        ctx.fillStyle   = d.col;
        ctx.beginPath();
        const steps = 10;
        for (let i = 0; i <= steps; i++) {
            const a     = (i / steps) * Math.PI * 2;
            const noise = 1 + 0.3 * Math.sin(a * 3.7 + d.seed) + 0.18 * Math.cos(a * 5.1 + d.seed * 2);
            const px    = d.x + Math.cos(a) * d.r * noise;
            const py    = d.y + Math.sin(a) * d.r * noise * 0.75;
            i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// ──────────────────────────────────────────
// DRAW — BUBBLES
// ──────────────────────────────────────────
function drawBubbles() {
    bubbles.forEach(b => {
        ctx.globalAlpha  = b.life * 0.75;
        ctx.strokeStyle  = 'rgba(180,220,255,0.9)';
        ctx.lineWidth    = 1.2;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle    = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.arc(b.x - b.r*0.3, b.y - b.r*0.35, b.r * 0.32, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.globalAlpha = 1;
}

// ──────────────────────────────────────────
// DRAW — CONFETTI
// ──────────────────────────────────────────
function drawConfetti() {
    confetti.forEach(c => {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.col;
        ctx.fillRect(-c.r/2, -c.r/4, c.r, c.r/2);
        ctx.restore();
    });
}

// ──────────────────────────────────────────
// DRAW — SPONGE CURSOR
// ──────────────────────────────────────────
function drawSponge() {
    spongeAngle += mouseDown ? 0.22 : 0.04;
    ctx.save();
    ctx.translate(mouseX, mouseY);

    // outer glow ring — always visible
    ctx.shadowColor = mouseDown ? '#00cfff' : '#ffffff';
    ctx.shadowBlur  = 18;
    ctx.strokeStyle = mouseDown ? 'rgba(0,200,255,0.9)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth   = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.rotate(spongeAngle);

    const sw = 30, sh = 22;
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur  = 8;
    ctx.fillStyle   = mouseDown ? '#d4a000' : '#f4c030';
    rr(-sw, -sh, sw*2, sh*2, 7);
    ctx.fill();
    ctx.shadowBlur  = 0;

    // border
    ctx.strokeStyle = mouseDown ? '#8a6000' : '#b08800';
    ctx.lineWidth   = 2;
    rr(-sw, -sh, sw*2, sh*2, 7);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    for (let i = -1; i <= 1; i++) {
        for (let j = -1; j <= 1; j++) {
            if ((i+j) % 2 === 0) {
                ctx.beginPath();
                ctx.arc(i*10, j*8, 4, 0, Math.PI*2);
                ctx.fill();
            }
        }
    }

    if (mouseDown) {
        ctx.strokeStyle = 'rgba(100,200,255,0.75)';
        ctx.lineWidth   = 1.5;
        for (let i = 0; i < 4; i++) {
            const a  = (i / 4) * Math.PI * 2 + spongeAngle * 2;
            const ox = Math.cos(a) * (42 + Math.random()*8);
            const oy = Math.sin(a) * (42 + Math.random()*8);
            ctx.beginPath();
            ctx.arc(ox, oy, 3 + Math.random()*5, 0, Math.PI*2);
            ctx.stroke();
        }
    }
    ctx.restore();
}

// ──────────────────────────────────────────
// DRAW — HUD
// ──────────────────────────────────────────
function drawHUD() {
    const car = CARS[carIdx];

    // money
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    rr(16, 16, 180, 58, 10); ctx.fill();
    ctx.fillStyle   = '#ffd700'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'left';
    ctx.fillText('ДЕНЬГИ', 30, 36);
    ctx.font = 'bold 26px Arial';
    ctx.fillText(`$${money}`, 30, 64);

    // car name
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    rr(canvas.width/2 - 110, 16, 220, 58, 10); ctx.fill();
    ctx.fillStyle   = '#fff'; ctx.font = 'bold 12px Arial'; ctx.textAlign = 'center';
    ctx.fillText('АВТОМОБИЛЬ', canvas.width/2, 35);
    ctx.font = 'bold 19px Arial';
    ctx.fillText(car.name, canvas.width/2, 62);

    // reward
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    rr(canvas.width - 196, 16, 180, 58, 10); ctx.fill();
    ctx.fillStyle   = '#6eff6e'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'right';
    ctx.fillText('НАГРАДА', canvas.width - 30, 36);
    ctx.font = 'bold 26px Arial';
    ctx.fillText(`+$${car.reward}`, canvas.width - 30, 64);

    // progress bar
    const bw = Math.min(420, canvas.width * 0.5);
    const bx = canvas.width/2 - bw/2;
    const by = canvas.height - 66;

    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    rr(bx - 12, by - 28, bw + 24, 68, 10); ctx.fill();

    ctx.fillStyle = '#2a2a2a';
    rr(bx, by, bw, 22, 11); ctx.fill();

    const p   = washProgress;
    const bcol = p < 0.5 ? '#e74c3c' : p < 0.8 ? '#f39c12' : '#2ecc71';
    ctx.fillStyle = bcol;
    if (p > 0) { rr(bx, by, bw * p, 22, 11); ctx.fill(); }

    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
    ctx.fillText(`ЧИСТОТА: ${Math.floor(p * 100)}%`, canvas.width/2, by - 8);

    // shop button
    ctx.fillStyle = '#2980b9';
    ctx.shadowColor = '#1a5a8a'; ctx.shadowBlur = 6;
    rr(canvas.width - 126, canvas.height - 56, 110, 38, 8); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle   = '#fff'; ctx.font = 'bold 15px Arial'; ctx.textAlign = 'center';
    ctx.fillText('МАГАЗИН', canvas.width - 71, canvas.height - 31);

    // tip
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '13px Arial'; ctx.textAlign = 'center';
    ctx.fillText('Зажми кнопку мыши и три машину!', canvas.width/2, canvas.height - 82);
}

// ──────────────────────────────────────────
// DRAW — DONE SCREEN
// ──────────────────────────────────────────
function drawDoneScreen() {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const pw = 400, ph = 240;
    const px = canvas.width/2 - pw/2;
    const py = canvas.height/2 - ph/2;

    ctx.fillStyle   = '#0f2a0f';
    ctx.strokeStyle = '#2ecc71';
    ctx.lineWidth   = 3;
    rr(px, py, pw, ph, 18); ctx.fill(); ctx.stroke();

    ctx.fillStyle   = '#2ecc71';
    ctx.font        = 'bold 34px Arial';
    ctx.textAlign   = 'center';
    ctx.fillText('МАШИНА ЧИСТАЯ! ✓', canvas.width/2, py + 60);

    ctx.fillStyle = '#ffd700';
    ctx.font      = 'bold 30px Arial';
    ctx.fillText(`+$${CARS[carIdx].reward}`, canvas.width/2, py + 105);

    ctx.fillStyle = '#aaa';
    ctx.font      = '16px Arial';
    ctx.fillText(`Итого: $${money}`, canvas.width/2, py + 138);

    ctx.fillStyle = '#27ae60';
    rr(canvas.width/2 - 140, py + 158, 280, 64, 12); ctx.fill();
    ctx.strokeStyle = '#5eff5e'; ctx.lineWidth = 2;
    rr(canvas.width/2 - 140, py + 158, 280, 64, 12); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Arial';
    ctx.fillText('▶  СЛЕДУЮЩАЯ МАШИНА', canvas.width/2, py + 197);
}

// ──────────────────────────────────────────
// DRAW — SHOP
// ──────────────────────────────────────────
function drawShop() {
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#fff'; ctx.font = 'bold 38px Arial'; ctx.textAlign = 'center';
    ctx.fillText('АВТОСАЛОН', canvas.width/2, 62);
    ctx.fillStyle = '#ffd700'; ctx.font = 'bold 20px Arial';
    ctx.fillText(`Ваши деньги: $${money}`, canvas.width/2, 96);

    const cardW  = 178;
    const cardH  = 250;
    const gap    = 18;
    const total  = CARS.length * cardW + (CARS.length - 1) * gap;
    const startX = canvas.width/2 - total/2;
    const startY = canvas.height/2 - cardH/2 - 20;

    CARS.forEach((car, i) => {
        const cx  = startX + i * (cardW + gap);
        const isCur = i === carIdx;
        const canBuy = !car.owned && money >= car.cost;

        ctx.fillStyle   = car.owned ? (isCur ? '#143514' : '#0f200f') : (canBuy ? '#0f1e2d' : '#1e0f0f');
        ctx.strokeStyle = car.owned ? (isCur ? '#2ecc71' : '#1e7e3e') : (canBuy ? '#3498db' : '#444');
        ctx.lineWidth   = isCur ? 3 : 2;
        rr(cx, startY, cardW, cardH, 12); ctx.fill(); ctx.stroke();

        // mini car preview
        ctx.fillStyle = car.roof;
        rr(cx + 30, startY + 14, cardW - 60, 28, 6); ctx.fill();
        ctx.fillStyle = car.color;
        rr(cx + 16, startY + 34, cardW - 32, 50, 8); ctx.fill();
        const bodyS = ctx.createLinearGradient(cx+16, startY+34, cx+16, startY+84);
        bodyS.addColorStop(0, 'rgba(255,255,255,0.35)');
        bodyS.addColorStop(1, 'rgba(0,0,0,0.2)');
        ctx.fillStyle = bodyS;
        rr(cx + 16, startY + 34, cardW - 32, 50, 8); ctx.fill();

        // wheels mini
        ctx.fillStyle = '#111';
        ctx.beginPath(); ctx.ellipse(cx + 36,  startY + 88, 14, 6, 0, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + cardW - 36, startY + 88, 14, 6, 0, 0, Math.PI*2); ctx.fill();

        ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Arial'; ctx.textAlign = 'center';
        ctx.fillText(car.name, cx + cardW/2, startY + 114);

        ctx.fillStyle = '#2ecc71'; ctx.font = '12px Arial';
        ctx.fillText(`Награда: $${car.reward}`, cx + cardW/2, startY + 135);

        if (car.owned) {
            if (isCur) {
                ctx.fillStyle = '#2ecc71'; ctx.font = 'bold 13px Arial';
                ctx.fillText('✓ ТЕКУЩАЯ', cx + cardW/2, startY + 175);
            } else {
                ctx.fillStyle = '#27ae60';
                rr(cx + 18, startY + 195, cardW - 36, 36, 8); ctx.fill();
                ctx.fillStyle = '#fff'; ctx.font = 'bold 14px Arial';
                ctx.fillText('ВЫБРАТЬ', cx + cardW/2, startY + 219);
            }
        } else {
            ctx.fillStyle = canBuy ? '#2980b9' : '#444';
            rr(cx + 18, startY + 160, cardW - 36, 60, 8); ctx.fill();
            ctx.fillStyle = canBuy ? '#fff' : '#777'; ctx.font = 'bold 14px Arial';
            ctx.fillText('КУПИТЬ', cx + cardW/2, startY + 185);
            ctx.font = '13px Arial';
            ctx.fillText(`$${car.cost}`, cx + cardW/2, startY + 207);
            if (!canBuy) {
                ctx.fillStyle = '#e74c3c'; ctx.font = '11px Arial';
                ctx.fillText(`Не хватает $${car.cost - money}`, cx + cardW/2, startY + 226);
            }
        }
    });

    ctx.fillStyle = '#c0392b';
    rr(canvas.width/2 - 85, canvas.height - 76, 170, 44, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 17px Arial'; ctx.textAlign = 'center';
    ctx.fillText('ЗАКРЫТЬ', canvas.width/2, canvas.height - 47);
}

// ──────────────────────────────────────────
// UPDATE
// ──────────────────────────────────────────
function update() {
    // washing
    if (mouseDown && gameState === 'WASHING') {
        const sr = 34;
        let scrubbed = false;
        dirtSpots.forEach(d => {
            if (d.op <= 0) return;
            const dx = d.x - mouseX, dy = d.y - mouseY;
            if (Math.sqrt(dx*dx + dy*dy) < sr + d.r) {
                d.op = Math.max(0, d.op - 0.028);
                scrubbed = true;
            }
        });
        if (scrubbed) spawnBubbles(mouseX, mouseY);
        camShake = Math.min(camShake + 0.5, 3);

        const cur = dirtSpots.reduce((s, d) => s + d.op, 0);
        washProgress = totalInitial > 0 ? 1 - cur / totalInitial : 1;

        if (washProgress >= 0.98) {
            gameState = 'DONE';
            money    += CARS[carIdx].reward;
            spawnConfetti();
        }
    } else {
        camShake *= 0.85;
    }

    // bubbles
    for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        b.x += b.vx; b.y += b.vy;
        b.life -= 0.022;
        if (b.life <= 0) bubbles.splice(i, 1);
    }

    // confetti
    confetti.forEach(c => {
        c.x += c.vx; c.y += c.vy;
        c.rot += c.rv;
        c.vy  += 0.08;
    });
    for (let i = confetti.length - 1; i >= 0; i--) {
        if (confetti[i].y > canvas.height + 20) confetti.splice(i, 1);
    }
}

// ──────────────────────────────────────────
// RENDER
// ──────────────────────────────────────────
function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const sx = (Math.random() - .5) * camShake;
    const sy = (Math.random() - .5) * camShake;
    ctx.save();
    ctx.translate(sx, sy);

    drawBg();
    if (gameState !== 'SHOP') {
        drawCar(CARS[carIdx]);
        drawDirt();
        drawBubbles();
        drawConfetti();
        drawHUD();
        if (gameState === 'WASHING') drawSponge();
        if (gameState === 'DONE')    { drawDoneScreen(); drawConfetti(); }
    } else {
        drawShop();
    }

    ctx.restore();
}

// ──────────────────────────────────────────
// INPUT
// ──────────────────────────────────────────
canvas.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });
canvas.addEventListener('mousedown', e => {
    mouseDown = true;
    handleClick(e.clientX, e.clientY);
});
canvas.addEventListener('mouseup',   () => { mouseDown = false; });
canvas.addEventListener('click', e => { handleClick(e.clientX, e.clientY); });

canvas.addEventListener('touchstart', e => {
    e.preventDefault();
    mouseDown = true;
    mouseX = e.touches[0].clientX; mouseY = e.touches[0].clientY;
    handleClick(mouseX, mouseY);
}, { passive: false });
canvas.addEventListener('touchmove', e => {
    e.preventDefault();
    mouseX = e.touches[0].clientX; mouseY = e.touches[0].clientY;
}, { passive: false });
canvas.addEventListener('touchend', () => { mouseDown = false; });

function nextCar() {
    gameState = 'WASHING';
    generateDirt();
}

function handleClick(cx, cy) {
    if (gameState === 'DONE') {
        const py   = canvas.height/2 - 120;
        const btnX = canvas.width/2 - 140;
        const btnY = py + 158;
        if (cx >= btnX && cx <= btnX + 280 && cy >= btnY && cy <= btnY + 64) {
            nextCar();
        }
        return;
    }

    if (gameState === 'WASHING') {
        if (cx >= canvas.width - 126 && cx <= canvas.width - 16 &&
            cy >= canvas.height - 56 && cy <= canvas.height - 18) {
            gameState = 'SHOP';
            return;
        }
    }

    if (gameState === 'SHOP') {
        // cards
        const cardW = 178, cardH = 250, gap = 18;
        const total  = CARS.length * cardW + (CARS.length-1) * gap;
        const startX = canvas.width/2 - total/2;
        const startY = canvas.height/2 - cardH/2 - 20;
        CARS.forEach((car, i) => {
            const cardX = startX + i * (cardW + gap);
            if (cx >= cardX && cx <= cardX + cardW && cy >= startY && cy <= startY + cardH) {
                if (car.owned && i !== carIdx) {
                    carIdx = i; gameState = 'WASHING'; generateDirt();
                } else if (!car.owned && money >= car.cost) {
                    car.owned = true; money -= car.cost;
                    carIdx = i; gameState = 'WASHING'; generateDirt();
                }
            }
        });
        // close
        if (cx >= canvas.width/2 - 85 && cx <= canvas.width/2 + 85 &&
            cy >= canvas.height - 76  && cy <= canvas.height - 32) {
            gameState = 'WASHING';
        }
    }
}

// ──────────────────────────────────────────
// LOOP
// ──────────────────────────────────────────
function loop() {
    update();
    render();
    requestAnimationFrame(loop);
}

generateDirt();
loop();
