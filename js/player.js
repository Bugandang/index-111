class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 40;
        this.height = 40;
        this.speed = 5;
        this.health = 100;
        this.score = 0;
        this.velocityX = 0;
        this.velocityY = 0;
    }

    handleInput(keysPressed) {
        this.velocityX = 0;
        this.velocityY = 0;

        if (keysPressed['ArrowUp'] || keysPressed['w']) this.velocityY = -this.speed;
        if (keysPressed['ArrowDown'] || keysPressed['s']) this.velocityY = this.speed;
        if (keysPressed['ArrowLeft'] || keysPressed['a']) this.velocityX = -this.speed;
        if (keysPressed['ArrowRight'] || keysPressed['d']) this.velocityX = this.speed;
    }

    update(canvas) {
        this.x += this.velocityX;
        this.y += this.velocityY;

        // Boundary checking
        if (this.x < 0) this.x = 0;
        if (this.x + this.width > canvas.width) this.x = canvas.width - this.width;
        if (this.y < 0) this.y = 0;
        if (this.y + this.height > canvas.height) this.y = canvas.height - this.height;
    }

    draw(ctx) {
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        
        // Draw health bar
        ctx.fillStyle = '#ff0000';
        ctx.fillRect(this.x, this.y - 10, this.width, 5);
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(this.x, this.y - 10, (this.health / 100) * this.width, 5);
    }

    takeDamage(amount) {
        this.health -= amount;
    }

    heal(amount) {
        this.health = Math.min(this.health + amount, 100);
    }

    addScore(points) {
        this.score += points;
    }
}
