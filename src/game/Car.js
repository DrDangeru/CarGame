// Car physics and rendering
export class Car {
  constructor(x, y, angle = 0) {
    this.x = x;
    this.y = y;
    this.angle = angle; // radians
    this.speed = 0;
    this.acceleration = 0;
    
    // Car dimensions
    this.width = 20;
    this.height = 40;
    
    // Physics constants
    this.maxSpeed = 400;
    this.maxReverseSpeed = -150;
    this.accelerationRate = 200;
    this.brakeRate = 400;
    this.friction = 100;
    this.turnSpeed = 3;
    this.driftFactor = 0.92;
    
    // Velocity components for drift
    this.velocityX = 0;
    this.velocityY = 0;
  }

  update(deltaTime, keys) {
    // Acceleration
    if (keys.up) {
      this.acceleration = this.accelerationRate;
    } else if (keys.down) {
      this.acceleration = -this.accelerationRate;
    } else {
      this.acceleration = 0;
    }

    // Apply acceleration
    this.speed += this.acceleration * deltaTime;

    // Apply friction
    if (this.acceleration === 0) {
      if (this.speed > 0) {
        this.speed = Math.max(0, this.speed - this.friction * deltaTime);
      } else if (this.speed < 0) {
        this.speed = Math.min(0, this.speed + this.friction * deltaTime);
      }
    }

    // Braking
    if (keys.brake) {
      if (this.speed > 0) {
        this.speed = Math.max(0, this.speed - this.brakeRate * deltaTime);
      } else if (this.speed < 0) {
        this.speed = Math.min(0, this.speed + this.brakeRate * deltaTime);
      }
    }

    // Clamp speed
    this.speed = Math.max(this.maxReverseSpeed, Math.min(this.maxSpeed, this.speed));

    // Steering (only when moving)
    if (Math.abs(this.speed) > 5) {
      const turnDirection = this.speed > 0 ? 1 : -1;
      const speedFactor = Math.min(1, Math.abs(this.speed) / 100);
      
      if (keys.left) {
        this.angle -= this.turnSpeed * deltaTime * turnDirection * speedFactor;
      }
      if (keys.right) {
        this.angle += this.turnSpeed * deltaTime * turnDirection * speedFactor;
      }
    }

    // Calculate target velocity based on car direction
    const targetVelocityX = Math.sin(this.angle) * this.speed;
    const targetVelocityY = -Math.cos(this.angle) * this.speed;

    // Apply drift (lerp between current and target velocity)
    this.velocityX = this.velocityX * this.driftFactor + targetVelocityX * (1 - this.driftFactor);
    this.velocityY = this.velocityY * this.driftFactor + targetVelocityY * (1 - this.driftFactor);

    // Update position
    this.x += this.velocityX * deltaTime;
    this.y += this.velocityY * deltaTime;
  }

  render(ctx, cameraX, cameraY) {
    const screenX = this.x - cameraX;
    const screenY = this.y - cameraY;

    ctx.save();
    ctx.translate(screenX, screenY);
    ctx.rotate(this.angle);

    // Car body
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);

    // Car roof (darker)
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-this.width / 3, -this.height / 4, this.width / 1.5, this.height / 2);

    // Windshield
    ctx.fillStyle = '#3498db';
    ctx.fillRect(-this.width / 3, -this.height / 4, this.width / 1.5, this.height / 6);

    // Headlights
    ctx.fillStyle = '#f1c40f';
    ctx.fillRect(-this.width / 2 + 2, -this.height / 2, 4, 3);
    ctx.fillRect(this.width / 2 - 6, -this.height / 2, 4, 3);

    // Taillights
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(-this.width / 2 + 2, this.height / 2 - 3, 4, 3);
    ctx.fillRect(this.width / 2 - 6, this.height / 2 - 3, 4, 3);

    ctx.restore();
  }

  getCorners() {
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const hw = this.width / 2;
    const hh = this.height / 2;

    return [
      { x: this.x + (-hw * cos - -hh * sin), y: this.y + (-hw * sin + -hh * cos) },
      { x: this.x + (hw * cos - -hh * sin), y: this.y + (hw * sin + -hh * cos) },
      { x: this.x + (hw * cos - hh * sin), y: this.y + (hw * sin + hh * cos) },
      { x: this.x + (-hw * cos - hh * sin), y: this.y + (-hw * sin + hh * cos) },
    ];
  }
}
