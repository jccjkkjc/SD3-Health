/**
 * PROJECT: HEALTH - SDG GOAL 3
 * Final Simplified UI: Centered Instructions + Full Sound/Interaction Logic
 */

let activeFoodObj = null; 
let clogSize = 40;      
let maxClog;            
let minClog = 10;       
let soundStarted = false; 
let healingParticles = []; 
let hasPlayedSuddenBig = false; 

// Assets
let bgVeinSound, bgWaterySound, selectFoodSound, magicSound;
let cholIncreaseBg, cholDecreaseBg, cholGrowVer2, clickSound, sparkleSound, suddenBigSound; 
let tomatoImg, pizzaImg, cholesterolImg, osc;

function preload() {
  bgVeinSound = loadSound('bloodvein_background.wav');
  bgWaterySound = loadSound('bloodvein_watery.wav');
  selectFoodSound = loadSound('select_food.wav'); 
  magicSound = loadSound('food_magic.wav'); 
  cholIncreaseBg = loadSound('chol_increase_bg.wav');
  cholDecreaseBg = loadSound('chol_decrease_bg.wav'); 
  cholGrowVer2 = loadSound('cholesterol_grow_ver2.wav'); 
  clickSound = loadSound('click.wav');
  sparkleSound = loadSound('sparkle.wav');
  suddenBigSound = loadSound('sudden_big.wav');
  tomatoImg = loadImage('tomato.png');
  pizzaImg = loadImage('pizza.png');
  cholesterolImg = loadImage('cholesterol.png');
}

function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('canvas-holder');
  maxClog = height * 0.25; 
  osc = new p5.Oscillator('triangle');
  osc.amp(0); 

  // Mixing
  bgVeinSound.setVolume(0.1); bgWaterySound.setVolume(0.4);   
  magicSound.setVolume(0.35); selectFoodSound.setVolume(1.0); 
  cholIncreaseBg.setVolume(0.85); cholDecreaseBg.setVolume(0.85); cholGrowVer2.setVolume(0.85);
  clickSound.setVolume(0.8); sparkleSound.setVolume(0.7);
  suddenBigSound.setVolume(1.0);
  
  bgVeinSound.loop(); bgVeinSound.pause();
  bgWaterySound.loop(); bgWaterySound.pause();

  select('#tomato-btn').mousePressed(() => spawnActiveFood('good'));
  select('#pizza-btn').mousePressed(() => spawnActiveFood('bad'));
}

function spawnActiveFood(type) {
  let intro = select('#intro-overlay');
  if (intro) intro.addClass('hidden');

  if (!soundStarted) {
    userStartAudio().then(() => {
      osc.start(); bgVeinSound.play(); bgWaterySound.play();
      soundStarted = true;
    });
  }
  clickSound.play();
  activeFoodObj = new DriftFood(type);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  maxClog = height * 0.25;
}

function draw() {
  background(60, 10, 15); 
  drawArtery(); 
  drawPlaque(); 

  for (let i = healingParticles.length - 1; i >= 0; i--) {
    healingParticles[i].update();
    healingParticles[i].display();
    if (healingParticles[i].isDead()) healingParticles.splice(i, 1);
  }

  if (activeFoodObj) {
    activeFoodObj.update();
    activeFoodObj.display();
    if (activeFoodObj.isDragging) {
      handleCholesterolInteraction(activeFoodObj);
    } else {
      stopInteractionSounds();
    }
  } else {
    stopInteractionSounds();
  }

  clogSize = constrain(clogSize, minClog, maxClog);

  if (clogSize >= maxClog && !hasPlayedSuddenBig) {
      suddenBigSound.play();
      hasPlayedSuddenBig = true;
  } else if (clogSize < maxClog) {
      hasPlayedSuddenBig = false;
  }

  handleAlertSystem();
}

function handleCholesterolInteraction(food) {
  let zoneStart = width / 2 - width * 0.15;
  let zoneEnd = width / 2 + width * 0.15;
  if (food.x > zoneStart && food.x < zoneEnd) {
    if (!magicSound.isLooping()) magicSound.loop();
    if (food.type === 'bad') {
      clogSize += 0.25; 
      if (!cholIncreaseBg.isLooping()) cholIncreaseBg.loop();
      if (!cholGrowVer2.isLooping()) cholGrowVer2.loop();
      cholDecreaseBg.stop();
      if (sparkleSound.isLooping()) sparkleSound.stop();
    } else {
      clogSize -= 0.1; 
      if (frameCount % 4 === 0) healingParticles.push(new Particle(food.x, food.y));
      if (!sparkleSound.isLooping()) sparkleSound.loop(); 
      if (!cholDecreaseBg.isLooping()) cholDecreaseBg.loop();
      if (!cholGrowVer2.isLooping()) cholGrowVer2.loop();
      cholIncreaseBg.stop();
    }
  } else { stopInteractionSounds(); }
}

function stopInteractionSounds() {
  if (magicSound.isLooping()) magicSound.stop();
  if (cholIncreaseBg.isLooping()) cholIncreaseBg.stop();
  if (cholDecreaseBg.isLooping()) cholDecreaseBg.stop();
  if (cholGrowVer2.isLooping()) cholGrowVer2.stop();
  if (sparkleSound.isLooping()) sparkleSound.stop();
}

function mousePressed() {
  if (activeFoodObj) {
    let d = dist(mouseX, mouseY, activeFoodObj.x, activeFoodObj.y);
    if (d < activeFoodObj.size * 0.75) {
      activeFoodObj.isDragging = true;
      selectFoodSound.play();
    }
  }
}

function mouseReleased() {
  if (activeFoodObj) {
    activeFoodObj.isDragging = false;
    activeFoodObj.vx = random([-6, -5, 5, 6]);
    activeFoodObj.vy = random(-3.5, 3.5);
  }
}

class Particle {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.vx = random(-2, 2); this.vy = random(-2, 2);
    this.alpha = 255;
  }
  update() { this.x += this.vx; this.y += this.vy; this.alpha -= 5; }
  display() { noStroke(); fill(255, 255, 180, this.alpha); ellipse(this.x, this.y, 4, 4); }
  isDead() { return this.alpha <= 0; }
}

class DriftFood {
  constructor(type) {
    this.type = type;
    this.x = width / 2; this.y = height / 2;
    this.isDragging = false;
    this.vx = random([-6.5, -5.5, 5.5, 6.5]); this.vy = random(-3, 3);
    this.angle = 0; this.size = width * 0.11;
    this.wallH = height * 0.18;
  }
  update() {
    if (this.isDragging) { this.x = mouseX; this.y = mouseY; }
    else {
      this.x += this.vx; this.y += this.vy; this.angle += 0.035;
      if (this.x < this.size/2 || this.x > width - this.size/2) this.vx *= -1; 
      let tL = this.wallH + this.size/2 + 5; let bL = height - this.wallH - this.size/2 - 5;
      if (this.y < tL || this.y > bL) this.vy *= -1;
    }
    this.x = constrain(this.x, this.size/2, width - this.size/2);
    this.y = constrain(this.y, this.wallH + this.size/2 + 5, height - this.wallH - this.size/2 - 5);
  }
  display() {
    push(); translate(this.x, this.y); rotate(this.angle); imageMode(CENTER);
    image((this.type === 'good') ? tomatoImg : pizzaImg, 0, 0, this.size, this.size);
    pop();
  }
}

function drawArtery() {
  noStroke(); fill(130, 25, 35); 
  let wallH = height * 0.18;
  beginShape();
  vertex(0, 0); vertex(width, 0); vertex(width, wallH);
  bezierVertex(width * 0.7, wallH + height*0.05, width * 0.3, wallH - height*0.05, 0, wallH);
  endShape(CLOSE);
  beginShape();
  vertex(0, height); vertex(width, height); vertex(width, height - wallH);
  bezierVertex(width * 0.7, height - wallH - height*0.05, width * 0.3, height - wallH + height*0.05, 0, height - wallH);
  endShape(CLOSE);
}

function drawPlaque() {
  let wallH = height * 0.18;
  let pWidth = width * 0.35;
  let pHeight = clogSize * 3.5; 
  imageMode(CENTER);
  push(); translate(width / 2, wallH - 10); image(cholesterolImg, 0, pHeight / 4, pWidth, pHeight); pop();
  push(); translate(width / 2, height - wallH + 10); scale(1, -1); image(cholesterolImg, 0, pHeight / 4, pWidth, pHeight); pop();
}

function handleAlertSystem() {
  if (clogSize > maxClog * 0.82) {
    let flashAlpha = map(sin(frameCount * 0.18), -1, 1, 0, 160); 
    noStroke(); fill(255, 0, 0, flashAlpha); rect(0, 0, width, height); 
    if (soundStarted) {
      let freq = map(sin(frameCount * 0.18), -1, 1, 350, 700); 
      osc.freq(freq, 0.08); osc.amp(0.25, 0.08); 
    }
  } else { if (soundStarted) osc.amp(0, 0.4); }
}

function keyPressed() { if (key === 'f' || key === 'F') fullscreen(!fullscreen()); }