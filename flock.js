const flock = document.querySelector('#birds');
const toggle = document.querySelector('button');
const pointer = { x: -1000, y: -1000 };
let width, height, unit;
function measure() {
    unit = flock.getScreenCTM().a;
    width = innerWidth / unit;
    height = innerHeight / unit;
}
measure();
window.addEventListener('resize', () => {
    const previousWidth = width;
    const previousHeight = height;
    measure();
    for (const bird of birds) {
        bird.x *= width / previousWidth;
        bird.y *= height / previousHeight;
    }
});

window.addEventListener('pointermove', track);
window.addEventListener('pointerdown', track);
function track(event) {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
}
function leave() {
    pointer.x = -1000;
}
document.documentElement.addEventListener('pointerleave', leave);
window.addEventListener('blur', leave);
window.addEventListener('pointercancel', leave);
window.addEventListener('pointerup', event => {
    if (event.pointerType !== 'mouse') leave();
});

const birdCount = innerWidth < 600 ? 33 : 55;
const birds = Array.from({ length: birdCount }, (_, i) => {
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    flock.append(shape);
    const t = i / birdCount;
    return {
        shape, size: .6 + Math.random() * .65, phase: Math.random() * Math.PI * 2,
        x: width * (.22 + .41 * t), y: height * (.38 + .036 * Math.sin(t * 7)) + (Math.random() - .5) * 102,
        vx: 75, vy: Math.random() * 20 - 10
    };
});

let elapsed = 0;
function steer(bird) {
    let count = 0, dx = 0, dy = 0, vx = 0, vy = 0, repelX = 0, repelY = 0;
    for (const other of birds) {
        if (bird === other) continue;
        const x = other.x - bird.x, y = other.y - bird.y;
        const distance = Math.hypot(x, y);
        if (distance > 105) continue;
        count++;
        dx += x;
        dy += y;
        vx += other.vx;
        vy += other.vy;
        const spacing = 24 + 10 * (bird.size + other.size);
        if (distance < spacing) {
            const force = 10 * (spacing - distance) / Math.max(distance, .1);
            repelX -= x * force;
            repelY -= y * force;
        }
    }
    if (count) {
        repelX += dx / count * .84 + (vx / count - bird.vx) * 1.8;
        repelY += dy / count * 1.1 + (vy / count - bird.vy) * 1.8;
    }

    // Combine broad crossings with shorter climbs and dives.
    const targetX = width * (.5 + .36 * Math.sin(elapsed * 158 / width));
    const targetY = height * (.414 + .085 * Math.sin(elapsed * .73) + .035 * Math.sin(elapsed * 1.23));
    repelY += 41 * Math.sin(elapsed * 1.8 + bird.x / 68 + bird.size);
    repelX += 43 * Math.cos(elapsed * bird.size + bird.y / 45);
    const x = bird.x - pointer.x / unit, y = bird.y - pointer.y / unit;
    const distance = Math.hypot(x, y);
    const fear = Math.max(0, 1 - distance / 195);
    bird.ax = repelX + (targetX - bird.x) * .32 - bird.vx * .35 + x * fear * 12;
    bird.ay = repelY + (targetY - bird.y) * .78 - bird.vy * .65 + y * fear * 12;
    bird.ax += 6 * (Math.max(0, 95 - bird.x) - Math.max(0, bird.x - width + 95));
    bird.ay += 7 * (Math.max(0, height * .29 - bird.y) - Math.max(0, bird.y - height * .54));
}

function draw(bird) {
    const wing = 4 + 4.5 * Math.sin(bird.phase);
    const bank = Math.max(-32, Math.min(32, bird.vy * .36)) * Math.sign(bird.vx);
    bird.shape.setAttribute('transform', `translate(${bird.x} ${bird.y}) rotate(${bank}) scale(${bird.size * Math.max(1, .52 / unit)})`);
    bird.shape.setAttribute('d', `M0 0 Q-4 ${-wing} -12 ${-wing} Q-5 ${2-wing} -1 2 L0 3 L1 2 Q5 ${2-wing} 12 ${-wing} Q4 ${-wing} 0 0`);
}

let frame, previous;
function fly(now) {
    const dt = Math.min((now - previous) / 1000, .04);
    previous = now;
    elapsed += dt;
    birds.forEach(steer);
    for (const bird of birds) {
        bird.vx += bird.ax * dt;
        bird.vy += bird.ay * dt;
        const limit = Math.max(1, Math.hypot(bird.vx, bird.vy) / 180);
        bird.vx /= limit;
        bird.vy /= limit;
        bird.x += bird.vx * dt;
        bird.y += bird.vy * dt;
        bird.phase += dt * (6 + 2 / bird.size);
        draw(bird);
    }
    frame = requestAnimationFrame(fly);
}

function pause(paused) {
    cancelAnimationFrame(frame);
    toggle.classList.toggle('paused', paused);
    toggle.setAttribute('aria-label', paused ? 'Lejátszás' : 'Szünet');
    if (!paused) {
        previous = performance.now();
        frame = requestAnimationFrame(fly);
    }
}
birds.forEach(draw);
toggle.hidden = false;
toggle.onclick = () => pause(!toggle.classList.contains('paused'));
pause(matchMedia('(prefers-reduced-motion: reduce)').matches);
