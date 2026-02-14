import { SUN_MASS, EARTH_MASS, MOON_MASS, SUN_RADIUS, EARTH_RADIUS, MOON_RADIUS, EARTH_ORBIT_RADIUS, MOON_ORBIT_RADIUS } from './constants.js';
import { calculateGravity, updatePosition } from './physics.js';
import { Renderer } from './renderer.js';

const canvas = document.getElementById('simCanvas');
const speedInput = document.getElementById('speed');
const statusDiv = document.getElementById('status');
const renderer = new Renderer(canvas);

let bodies = {
    sun: { x: 0, y: 0, vx: 0, vy: 0, mass: SUN_MASS, radius: SUN_RADIUS, fx: 0, fy: 0, color: 'yellow' },
    earth: { x: 0, y: 0, vx: 0, vy: 0, mass: EARTH_MASS, radius: EARTH_RADIUS, fx: 0, fy: 0, color: 'blue' },
    moon: { x: 0, y: 0, vx: 0, vy: 0, mass: MOON_MASS, radius: MOON_RADIUS, fx: 0, fy: 0, color: 'gray' }
};

function init() {
    renderer.resize();
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    bodies.sun.x = centerX;
    bodies.sun.y = centerY;

    // Initial Earth state (circular orbit approx)
    bodies.earth.x = centerX + EARTH_ORBIT_RADIUS;
    bodies.earth.y = centerY;
    // v = sqrt(GM/r)
    bodies.earth.vy = Math.sqrt((1.5 * SUN_MASS) / EARTH_ORBIT_RADIUS); 

    // Initial Moon state (relative to Earth)
    bodies.moon.x = bodies.earth.x + MOON_ORBIT_RADIUS;
    bodies.moon.y = bodies.earth.y;
    // Velocity is earth velocity + relative orbit velocity
    bodies.moon.vy = bodies.earth.vy + Math.sqrt((1.5 * EARTH_MASS) / MOON_ORBIT_RADIUS);
}

function checkEclipses() {
    const sun = bodies.sun;
    const earth = bodies.earth;
    const moon = bodies.moon;

    // Vectors
    const sunToEarth = { x: earth.x - sun.x, y: earth.y - sun.y };
    const earthToMoon = { x: moon.x - earth.x, y: moon.y - earth.y };
    const sunToMoon = { x: moon.x - sun.x, y: moon.y - sun.y };

    const distSE = Math.sqrt(sunToEarth.x ** 2 + sunToEarth.y ** 2);
    const distEM = Math.sqrt(earthToMoon.x ** 2 + earthToMoon.y ** 2);
    const distSM = Math.sqrt(sunToMoon.x ** 2 + sunToMoon.y ** 2);

    // Normalize
    const uSE = { x: sunToEarth.x / distSE, y: sunToEarth.y / distSE };
    const uEM = { x: earthToMoon.x / distEM, y: earthToMoon.y / distEM };

    // Dot product for alignment
    const dot = uSE.x * uEM.x + uSE.y * uEM.y;

    let isLunar = false;
    let isSolar = false;

    // Lunar Eclipse: Moon is behind Earth relative to Sun (dot product ~ 1)
    // Angular tolerance: Earth's radius / distance
    const toleranceLunar = Math.asin(EARTH_RADIUS / distEM);
    const angleDiff = Math.acos(Math.max(-1, Math.min(1, dot)));
    
    if (angleDiff < toleranceLunar && distSM > distSE) {
        isLunar = true;
    }

    // Solar Eclipse: Moon is between Sun and Earth (dot product ~ -1)
    const dotSolar = uSE.x * (-uEM.x) + uSE.y * (-uEM.y); // direction SE vs direction ME
    const toleranceSolar = Math.asin(MOON_RADIUS / distEM) * 1.5;
    const angleDiffSolar = Math.acos(Math.max(-1, Math.min(1, dotSolar)));

    if (angleDiffSolar < toleranceSolar && distSM < distSE) {
        isSolar = true;
    }

    return { isLunar, isSolar };
}

function loop() {
    const timeScale = parseFloat(speedInput.value);
    const dt = 0.5 * timeScale;

    // Physics passes
    for (let i = 0; i < 5; i++) { // Sub-stepping for stability
        // Gravity Earth-Sun
        const fES = calculateGravity(bodies.earth, bodies.sun);
        bodies.earth.fx += fES.fx;
        bodies.earth.fy += fES.fy;
        bodies.sun.fx -= fES.fx;
        bodies.sun.fy -= fES.fy;

        // Gravity Moon-Earth
        const fME = calculateGravity(bodies.moon, bodies.earth);
        bodies.moon.fx += fME.fx;
        bodies.moon.fy += fME.fy;
        bodies.earth.fx -= fME.fx;
        bodies.earth.fy -= fME.fy;

        // Gravity Moon-Sun (The Perturbation)
        const fMS = calculateGravity(bodies.moon, bodies.sun);
        bodies.moon.fx += fMS.fx;
        bodies.moon.fy += fMS.fy;
        bodies.sun.fx -= fMS.fx;
        bodies.sun.fy -= fMS.fy;

        updatePosition(bodies.sun, dt);
        updatePosition(bodies.earth, dt);
        updatePosition(bodies.moon, dt);
        
        // Keep sun at center for visual focus (ignoring sun's slight wobble for camera)
        const dx = (canvas.width / 2) - bodies.sun.x;
        const dy = (canvas.height / 2) - bodies.sun.y;
        bodies.sun.x += dx;
        bodies.sun.y += dy;
        bodies.earth.x += dx;
        bodies.earth.y += dy;
        bodies.moon.x += dx;
        bodies.moon.y += dy;
    }

    const { isLunar, isSolar } = checkEclipses();

    // Render
    renderer.clear();
    
    // Draw shadows first (underneath bodies)
    renderer.drawCastShadow(bodies.sun, bodies.earth, EARTH_RADIUS, 1000);
    renderer.drawCastShadow(bodies.sun, bodies.moon, MOON_RADIUS, 1000);

    renderer.drawSun(bodies.sun);
    renderer.drawEarth(bodies.earth, bodies.moon, bodies.sun);
    renderer.drawMoon(bodies.moon, bodies.earth, bodies.sun, isLunar);

    // UI Feedback
    if (isLunar) {
        statusDiv.innerHTML = '<span class="eclipse-red">LUNAR ECLIPSE</span>';
    } else if (isSolar) {
        statusDiv.innerHTML = '<span class="eclipse-solar">SOLAR ECLIPSE</span>';
    } else {
        statusDiv.innerHTML = '';
    }

    requestAnimationFrame(loop);
}

window.addEventListener('resize', () => renderer.resize());
init();
loop();