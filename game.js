
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;

const ui = {
    score: document.getElementById("score"),
    level: document.getElementById("level"),
    lives: document.getElementById("lives"),
    fuel: document.getElementById("fuelText"),
    fuelBar: document.getElementById("fuelBar"),
    overlay: document.getElementById("overlay"),
    title: document.getElementById("overlayTitle"),
    description: document.getElementById("overlayDescription"),
    start: document.getElementById("startButton")
};

let state = "menu";
let keys = {};
let score = 0;
let lives = 3;
let fuel = 100;
let level = 1;
let frame = 0;
let scroll = 0;
let lastTime = 0;
let spawnTimer = 0;
let fuelTimer = 0;

const player = {
    x: W / 2,
    y: H - 125,
    speed: 300,
    cooldown: 0,
    invincible: 0
};

let enemies = [];
let bullets = [];
let particles = [];
let pickups = [];
let scenery = [];

const rand = (min, max) =>
    Math.random() * (max - min) + min;

const clamp = (v, min, max) =>
    Math.max(min, Math.min(max, v));

function generateScenery() {
    scenery = [];

    for (let i = 0; i < 70; i++) {
        scenery.push({
            x: rand(0, W),
            y: rand(0, H),
            size: rand(5, 15)
        });
    }
}

function drawRiver() {
    ctx.fillStyle = "#193f36";
    ctx.fillRect(0, 0, W, H);

    let left = [];
    let right = [];

    for (let y = -30; y <= H + 40; y += 15) {
        const worldY = y + scroll;

        const center =
            W / 2 +
            Math.sin(worldY * 0.002) * 55 +
            Math.sin(worldY * 0.006) * 22;

        const width = 265 + Math.sin(worldY * 0.003) * 25;

        left.push({ x: center - width / 2, y });
        right.push({ x: center + width / 2, y });
    }

    ctx.beginPath();

    left.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
    });

    [...right].reverse().forEach(p => ctx.lineTo(p.x, p.y));

    ctx.closePath();

    const water = ctx.createLinearGradient(0, 0, W, 0);
    water.addColorStop(0, "#07516a");
    water.addColorStop(0.3, "#087d91");
    water.addColorStop(0.5, "#0c91a1");
    water.addColorStop(0.7, "#087d91");
    water.addColorStop(1, "#07516a");

    ctx.fillStyle = water;
    ctx.fill();

    // Reflexos da água
    for (let i = 0; i < 35; i++) {
        const y = (i * 83 + scroll * 1.8) % H;
        const x = W / 2 + Math.sin((y + scroll) * 0.002) * 50;

        ctx.strokeStyle = "rgba(150,255,255,0.16)";
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(x - 35, y);
        ctx.lineTo(x + 35, y);
        ctx.stroke();
    }

    // Margens
    [left, right].forEach(side => {
        ctx.beginPath();

        side.forEach((p, i) => {
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
        });

        ctx.strokeStyle = "#72b579";
        ctx.lineWidth = 5;
        ctx.stroke();
    });

    // Vegetação
    scenery.forEach(s => {
        const y = (s.y + scroll * 1.5) % (H + 30);

        if (s.x < 105 || s.x > W - 105) {
            ctx.fillStyle = "#347b4d";
            ctx.beginPath();
            ctx.arc(s.x, y, s.size, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#65ae69";
            ctx.beginPath();
            ctx.arc(s.x - 3, y - 3, s.size * 0.5, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}

function drawPlayer() {
    if (player.invincible > 0 &&
        Math.floor(frame / 5) % 2 === 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);

    // Propulsão
    const flame = 15 + Math.sin(frame * 0.4) * 5;

    const fire = ctx.createLinearGradient(0, 20, 0, 20 + flame);
    fire.addColorStop(0, "#b7fff9");
    fire.addColorStop(0.5, "#20dff5");
    fire.addColorStop(1, "transparent");

    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.moveTo(-7, 20);
    ctx.lineTo(0, 20 + flame);
    ctx.lineTo(7, 20);
    ctx.fill();

    // Asas
    const wings = ctx.createLinearGradient(-25, 0, 25, 0);
    wings.addColorStop(0, "#236a91");
    wings.addColorStop(0.5, "#d8ffff");
    wings.addColorStop(1, "#236a91");

    ctx.fillStyle = wings;
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-25, 17);
    ctx.lineTo(-20, 21);
    ctx.lineTo(0, 13);
    ctx.lineTo(20, 21);
    ctx.lineTo(25, 17);
    ctx.closePath();
    ctx.fill();

    // Fuselagem
    const body = ctx.createLinearGradient(-10, 0, 10, 0);
    body.addColorStop(0, "#4787a8");
    body.addColorStop(0.5, "#ffffff");
    body.addColorStop(1, "#38738f");

    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.moveTo(0, -29);
    ctx.lineTo(7, -8);
    ctx.lineTo(9, 19);
    ctx.lineTo(0, 24);
    ctx.lineTo(-9, 19);
    ctx.lineTo(-7, -8);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = "#0b344f";
    ctx.beginPath();
    ctx.ellipse(0, -12, 4, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8af8ff";
    ctx.beginPath();
    ctx.ellipse(-1, -15, 2, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Luzes
    ctx.fillStyle = "#40fff0";
    ctx.fillRect(-23, 15, 4, 3);

    ctx.fillStyle = "#ff4e70";
    ctx.fillRect(19, 15, 4, 3);

    ctx.restore();
}

function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    if (e.type === "ship") {
        ctx.fillStyle = "#263b4b";
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.lineTo(-23, -13);
        ctx.lineTo(23, -13);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#b5d2dc";
        ctx.fillRect(-12, -17, 24, 15);

        ctx.fillStyle = "#fa625f";
        ctx.fillRect(-3, -23, 6, 6);

    } else if (e.type === "heli") {
        ctx.strokeStyle = "#a7b8bd";
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(-23, -15);
        ctx.lineTo(23, -15);
        ctx.stroke();

        ctx.fillStyle = "#d0e2df";
        ctx.beginPath();
        ctx.ellipse(0, 0, 15, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#263d4d";
        ctx.fillRect(4, -6, 10, 9);

    } else {
        ctx.fillStyle = "#bb6065";
        ctx.beginPath();
        ctx.moveTo(0, -23);
        ctx.lineTo(17, 12);
        ctx.lineTo(0, 7);
        ctx.lineTo(-17, 12);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();
}

function shoot() {
    if (player.cooldown > 0) return;

    bullets.push({
        x: player.x,
        y: player.y - 25,
        speed: 600
    });

    player.cooldown = 0.19;
}

function drawBullets() {
    bullets.forEach(b => {
        ctx.shadowBlur = 15;
        ctx.shadowColor = "#65ffff";
        ctx.fillStyle = "#b8ffff";
        ctx.fillRect(b.x - 2, b.y - 9, 4, 17);
    });

    ctx.shadowBlur = 0;
}

function explode(x, y, color = "#ffb34c") {
    for (let i = 0; i < 18; i++) {
        const angle = rand(0, Math.PI * 2);
        const speed = rand(50, 220);

        particles.push({
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: rand(0.3, 0.8),
            maxLife: 0.8,
            size: rand(2, 6),
            color
        });
    }
}

function drawParticles(dt) {
    particles.forEach(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;

        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    });

    ctx.globalAlpha = 1;
    particles = particles.filter(p => p.life > 0);
}

function spawnEnemy() {
    const types = ["ship", "heli", "plane"];
    const type = types[Math.floor(rand(0, types.length))];

    enemies.push({
        x: rand(125, W - 125),
        y: -45,
        type,
        speed: rand(65, 115) + level * 9,
        size: type === "ship" ? 25 : 22,
        health: 1
    });
}

function spawnFuel() {
    pickups.push({
        x: rand(140, W - 140),
        y: -30,
        type: "fuel"
    });
}

function drawFuel() {
    pickups.forEach(p => {
        ctx.save();
        ctx.translate(p.x, p.y);

        ctx.shadowBlur = 18;
        ctx.shadowColor = "#9aff67";
        ctx.fillStyle = "#a8ff7b";

        ctx.beginPath();
        ctx.roundRect(-12, -15, 24, 30, 5);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#183d31";
        ctx.font = "bold 18px Arial";
        ctx.textAlign = "center";
        ctx.fillText("F", 0, 7);

        ctx.restore();
    });
}

function collision(a, b, radius) {
    return Math.hypot(a.x - b.x, a.y - b.y) < radius;
}

function loseLife() {
    if (player.invincible > 0 || state !== "playing") return;

    explode(player.x, player.y, "#40eaff");

    lives--;
    player.invincible = 2;

    if (lives <= 0 || fuel <= 0) {
        gameOver();
    }
}

function checkCollisions() {
    bullets.forEach(b => {
        enemies.forEach(e => {
            if (e.health > 0 && collision(b, e, e.size)) {
                e.health = 0;
                b.y = -100;

                explode(e.x, e.y, "#ff9b55");

                score += e.type === "ship" ? 150 : 100;
            }
        });
    });

    enemies.forEach(e => {
        if (e.health > 0 && collision(player, e, 27)) {
            e.health = 0;
            explode(e.x, e.y);
            loseLife();
        }
    });

    pickups.forEach(p => {
        if (collision(player, p, 27)) {
            fuel = Math.min(100, fuel + 35);
            p.y = H + 100;
            score += 50;
        }
    });
}

function updateHUD() {
    ui.score.textContent = String(score).padStart(6, "0");
    ui.level.textContent = String(level).padStart(2, "0");

    ui.lives.textContent =
        "♥ ".repeat(Math.max(0, lives)).trim();

    ui.fuel.textContent = Math.ceil(fuel) + "%";
    ui.fuelBar.style.width = fuel + "%";

    ui.fuelBar.style.background = fuel < 25
        ? "linear-gradient(90deg,#ff4545,#ffad5d)"
        : "linear-gradient(90deg,#24dca5,#d6ff7c)";
}

function update(dt) {
    if (state !== "playing") return;

    frame++;

    const worldSpeed = 180 + level * 18;

    scroll += worldSpeed * dt;
    fuel -= 2.5 * dt;

    if (fuel <= 0) {
        fuel = 0;
        gameOver();
        return;
    }

    // Movimento
    let dx = 0;
    let dy = 0;

    if (keys.ArrowLeft || keys.a) dx--;
    if (keys.ArrowRight || keys.d) dx++;
    if (keys.ArrowUp || keys.w) dy--;
    if (keys.ArrowDown || keys.s) dy++;

    if (dx && dy) {
        dx *= 0.707;
        dy *= 0.707;
    }

    player.x += dx * player.speed * dt;
    player.y += dy * player.speed * dt;

    player.x = clamp(player.x, 100, W - 100);
    player.y = clamp(player.y, 85, H - 65);

    player.cooldown -= dt;
    player.invincible = Math.max(0, player.invincible - dt);

    if (keys[" "] || keys.Enter || keys.fire) shoot();

    // Inimigos
    spawnTimer -= dt;

    if (spawnTimer <= 0) {
        spawnEnemy();
        spawnTimer = Math.max(0.55, 1.4 - level * 0.07);
    }

    // Combustível
    fuelTimer -= dt;

    if (fuelTimer <= 0) {
        spawnFuel();
        fuelTimer = rand(9, 14);
    }

    enemies.forEach(e => {
        e.y += (worldSpeed + e.speed) * dt;
    });

    bullets.forEach(b => {
        b.y -= b.speed * dt;
    });

    pickups.forEach(p => {
        p.y += worldSpeed * dt;
    });

    enemies = enemies.filter(e => e.y < H + 60 && e.health > 0);
    bullets = bullets.filter(b => b.y > -30);
    pickups = pickups.filter(p => p.y < H + 50);

    checkCollisions();

    level = Math.floor(score / 1200) + 1;

    updateHUD();
}

function render(dt) {
    ctx.clearRect(0, 0, W, H);

    drawRiver();
    drawFuel();

    enemies.forEach(drawEnemy);

    drawBullets();
    drawParticles(dt);

    if (state === "playing") {
        drawPlayer();
    }

    const vignette = ctx.createRadialGradient(
        W / 2, H / 2, 150,
        W / 2, H / 2, 460
    );

    vignette.addColorStop(0, "transparent");
    vignette.addColorStop(1, "rgba(0,10,20,.38)");

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
}

function gameOver() {
    if (state !== "playing") return;

    state = "gameover";

    ui.title.innerHTML = "GAME<br><span>OVER</span>";
    ui.description.innerHTML =
        `Missão encerrada!<br>Seu resultado: <strong>${score}</strong> pontos`;

    ui.start.innerHTML = "TENTAR NOVAMENTE ➜";
    ui.overlay.classList.remove("hidden");
}

function startGame() {
    score = 0;
    lives = 3;
    fuel = 100;
    level = 1;
    frame = 0;
    scroll = 0;

    player.x = W / 2;
    player.y = H - 125;
    player.cooldown = 0;
    player.invincible = 0;

    enemies = [];
    bullets = [];
    particles = [];
    pickups = [];

    spawnTimer = 0;
    fuelTimer = 5;

    state = "playing";

    ui.overlay.classList.add("hidden");

    updateHUD();
}

function togglePause() {
    if (state === "playing") {
        state = "paused";

        ui.title.innerHTML = "JOGO<br><span>PAUSADO</span>";
        ui.description.textContent = "Sua missão está em espera.";
        ui.start.textContent = "CONTINUAR ➜";

        ui.overlay.classList.remove("hidden");

    } else if (state === "paused") {
        state = "playing";
        ui.overlay.classList.add("hidden");
    }
}

// Teclado
window.addEventListener("keydown", e => {
    if ([
        "ArrowUp", "ArrowDown",
        "ArrowLeft", "ArrowRight", " "
    ].includes(e.key)) {
        e.preventDefault();
    }

    if (
        (e.key === "Escape" || e.key.toLowerCase() === "p") &&
        !e.repeat
    ) {
        togglePause();
    }

    keys[e.key] = true;
    keys[e.key.toLowerCase()] = true;
});

window.addEventListener("keyup", e => {
    keys[e.key] = false;
    keys[e.key.toLowerCase()] = false;
});

// Controles mobile
document.querySelectorAll("[data-key]").forEach(button => {
    const key = button.dataset.key;

    button.addEventListener("pointerdown", e => {
        e.preventDefault();
        keys[key] = true;
        button.setPointerCapture(e.pointerId);
    });

    const release = e => {
        e.preventDefault();
        keys[key] = false;
    };

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);

    button.addEventListener("lostpointercapture", () => {
        keys[key] = false;
    });
});

const mobileFire = document.getElementById("mobileFire");

mobileFire.addEventListener("pointerdown", e => {
    e.preventDefault();
    keys.fire = true;
    mobileFire.setPointerCapture(e.pointerId);
});

mobileFire.addEventListener("pointerup", e => {
    e.preventDefault();
    keys.fire = false;
});

mobileFire.addEventListener("pointercancel", () => {
    keys.fire = false;
});

mobileFire.addEventListener("lostpointercapture", () => {
    keys.fire = false;
});

// Botão iniciar / continuar
ui.start.addEventListener("click", () => {
    if (state === "paused") {
        togglePause();
    } else {
        startGame();
    }
});

// Inicialização
generateScenery();
updateHUD();
render(0);

requestAnimationFrame(function loop(timestamp) {
    const dt = Math.min((timestamp - lastTime) / 1000 || 0, 0.04);
    lastTime = timestamp;

    update(dt);
    render(dt);

    requestAnimationFrame(loop);
});
