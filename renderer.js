import { SUN_RADIUS, EARTH_RADIUS, MOON_RADIUS, TIDAL_BULGE_FACTOR } from './constants.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.stars = this.generateStars();
    }

    generateStars() {
        const stars = [];
        for (let i = 0; i < 200; i++) {
            stars.push({
                x: Math.random(),
                y: Math.random(),
                size: Math.random() * 1.5,
                opacity: Math.random()
            });
        }
        return stars;
    }

    resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    clear() {
        this.ctx.fillStyle = '#050508';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw stars
        this.ctx.fillStyle = 'white';
        this.stars.forEach(s => {
            this.ctx.globalAlpha = s.opacity;
            this.ctx.beginPath();
            this.ctx.arc(s.x * this.canvas.width, s.y * this.canvas.height, s.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        this.ctx.globalAlpha = 1.0;
    }

    drawSun(sun) {
        const grad = this.ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, SUN_RADIUS * 2.5);
        grad.addColorStop(0, '#fff5b1');
        grad.addColorStop(0.2, '#ffcc00');
        grad.addColorStop(0.5, 'rgba(255, 100, 0, 0.3)');
        grad.addColorStop(1, 'transparent');
        
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.arc(sun.x, sun.y, SUN_RADIUS * 2.5, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.fillStyle = '#ffdf00';
        this.ctx.beginPath();
        this.ctx.arc(sun.x, sun.y, SUN_RADIUS, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawEarth(earth, moon, sun) {
        const dx = moon.x - earth.x;
        const dy = moon.y - earth.y;
        const angleToMoon = Math.atan2(dy, dx);
        
        this.ctx.save();
        this.ctx.translate(earth.x, earth.y);
        this.ctx.rotate(angleToMoon);
        
        // Draw Tidal Bulge (Ellipse)
        // Bulge is on both sides towards and away from moon
        const bulgeWidth = EARTH_RADIUS * (1 + TIDAL_BULGE_FACTOR);
        const bulgeHeight = EARTH_RADIUS * (1 - TIDAL_BULGE_FACTOR * 0.5);
        
        this.ctx.fillStyle = '#2b82c9'; // Ocean
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, bulgeWidth, bulgeHeight, 0, 0, Math.PI * 2);
        this.ctx.fill();

        // Simple green continents
        this.ctx.fillStyle = '#4caf50';
        this.ctx.beginPath();
        this.ctx.ellipse(0, 0, bulgeWidth * 0.7, bulgeHeight * 0.4, 0.5, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.beginPath();
        this.ctx.ellipse(-bulgeWidth * 0.3, bulgeHeight * 0.2, bulgeWidth * 0.4, bulgeHeight * 0.3, -0.8, 0, Math.PI * 2);
        this.ctx.fill();

        this.ctx.restore();

        // Draw shadow on Earth from Sun
        this.drawBodyShadowOverlay(earth, sun, EARTH_RADIUS);
    }

    drawMoon(moon, earth, sun, isLunarEclipse) {
        this.ctx.save();
        
        if (isLunarEclipse) {
            // Blood Moon
            this.ctx.fillStyle = '#8b0000';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowColor = '#ff0000';
        } else {
            this.ctx.fillStyle = '#b0b0b0';
            this.ctx.shadowBlur = 0;
        }

        this.ctx.beginPath();
        this.ctx.arc(moon.x, moon.y, MOON_RADIUS, 0, Math.PI * 2);
        this.ctx.fill();
        this.ctx.restore();

        // Shadow side of the moon
        this.drawBodyShadowOverlay(moon, sun, MOON_RADIUS);
    }

    drawBodyShadowOverlay(body, lightSource, radius) {
        const angleToLight = Math.atan2(lightSource.y - body.y, lightSource.x - body.x);
        this.ctx.save();
        this.ctx.translate(body.x, body.y);
        this.ctx.rotate(angleToLight + Math.PI); // Opposite to light
        
        this.ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        this.ctx.beginPath();
        this.ctx.arc(0, 0, radius + 0.5, -Math.PI/2, Math.PI/2);
        this.ctx.fill();
        this.ctx.restore();
    }

    drawCastShadow(source, blocker, blockerRadius, length) {
        const dx = blocker.x - source.x;
        const dy = blocker.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        
        this.ctx.save();
        this.ctx.translate(blocker.x, blocker.y);
        this.ctx.rotate(angle);
        
        const grad = this.ctx.createLinearGradient(0, 0, length, 0);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.4)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        this.ctx.fillStyle = grad;
        this.ctx.beginPath();
        this.ctx.moveTo(0, -blockerRadius);
        this.ctx.lineTo(length, -blockerRadius * 1.5);
        this.ctx.lineTo(length, blockerRadius * 1.5);
        this.ctx.lineTo(0, blockerRadius);
        this.ctx.closePath();
        this.ctx.fill();
        
        this.ctx.restore();
    }
}