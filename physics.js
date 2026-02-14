import { G } from './constants.js';

export function calculateGravity(body1, body2) {
    const dx = body2.x - body1.x;
    const dy = body2.y - body1.y;
    const distSq = dx * dx + dy * dy;
    const dist = Math.sqrt(distSq);
    
    // Softening parameter to prevent infinite force at zero distance
    const force = (G * body1.mass * body2.mass) / (distSq + 10);
    
    const fx = (force * dx) / dist;
    const fy = (force * dy) / dist;
    
    return { fx, fy };
}

export function updatePosition(body, dt) {
    body.vx += (body.fx / body.mass) * dt;
    body.vy += (body.fy / body.mass) * dt;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    
    // Reset forces for next frame
    body.fx = 0;
    body.fy = 0;
}