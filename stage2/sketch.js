/**
 * THE BLOODSTREAM SHOWCASE (Interactive Sound & 3D Environment)
 * - Junk Sound: COMM2754-2026-S1-A3w12-Cholesterol-designed-sound-09.wav
 * - Healthy Sound: COMM2754-2026-S1-A3w12-Cholesterol-designed-sound-08.wav
 */

// Assets
let cellImg, fatImg, tomatoImg, pizzaImg;
let junkSound, healthySound; 
let menuItems = [];

// 3D Environment Arrays
let bloodCells = [];
let plasmaSpecs = [];
let renderList = []; 

// Tunnel Math
let angleData = [];
let tunnelSegments = 25; 
let detail = 30;         

// Carousel Variables
let currentIndex = 0;
let currentScroll = 0;
let itemSpacing = 500;
let hasScrolledMenu = false;
let scrollGuideAlpha = 1;
let touchStartX = 0;
let touchStartY = 0;
let isTrackingTouch = false;

// Health ratio: one pizza creates the same health impact as ten tomato clicks.
const pizzaHealthImpact = 30;
const tomatoesPerPizza = 10;
const tomatoHealthRecovery = pizzaHealthImpact / tomatoesPerPizza;
const maxActiveCholesterol = 110;
const maxBloodCells = 70;
const tomatoVitalityBursts = 4;

// Particle Arrays
let burstParticles = [];

// Color Variables
let targetToxicity = 0;
let currentToxicity = 0;
let healthyBg, toxicBg;
let healthyInner, toxicInner;
let healthyOuter, toxicOuter;

let vignetteLayer;

// Preload the sounds so it will not have the delay
function preload() {
  cellImg = loadImage('bloodcell.png');
  fatImg = loadImage('cholesterol.png');
  tomatoImg = loadImage('tomato.png');
  pizzaImg = loadImage('pizza.png');
  junkSound = loadSound('COMM2754-2026-S1-A3w12-Cholesterol-designed-sound-09.wav');
  healthySound = loadSound('COMM2754-2026-S1-A3w12-Cholesterol-designed-sound-08.wav');
  
  menuItems = [
    { img: tomatoImg, type: 'healthy', name: 'Tomato' },
    { img: pizzaImg, type: 'junk', name: 'Pizza' }
  ];
}

// Set up a canvas to draw
function setup() {
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);
  textAlign(CENTER, CENTER);
  
  healthyBg = color(40, 5, 10);
  toxicBg = color(10, 0, 5);           
  healthyInner = color('#8D1839');
  toxicInner = color('#2D0510');       
  healthyOuter = color('#9E2C23');
  toxicOuter = color('#3A0A0C');       

  for (let a = 0; a <= TWO_PI + 0.1; a += TWO_PI / detail) {
    angleData.push({ c: cos(a), s: sin(a), nx: cos(a) + 1, ny: sin(a) + 1 });
  }

  for (let i = 0; i < 70; i++) {
    let cell = new BloodCell(true);
    bloodCells.push(cell);
    renderList.push(cell);
  }
  for (let i = 0; i < 60; i++) {
    let plasma = new PlasmaSpec(true);
    plasmaSpecs.push(plasma);
    renderList.push(plasma);
  }

  createVignette();
}

function draw() {
  let activeFat = 0;
  for (let i = 0; i < burstParticles.length; i++) {
    if (burstParticles[i].isCholesterol && !burstParticles[i].isDying) activeFat++;
  }
  
  targetToxicity = constrain(activeFat / 60, 0, 1);
  currentToxicity = lerp(currentToxicity, targetToxicity, 0.02);
  background(lerpColor(healthyBg, toxicBg, currentToxicity)); 

  push();
  translate(width / 2, height / 2); 
  let baseScale = max(width, height) * 0.015; 
  let timeVar = frameCount * 0.01;
  let pulseTime = frameCount * 0.04;
  let currentInnerCol = lerpColor(healthyInner, toxicInner, currentToxicity);
  let currentOuterCol = lerpColor(healthyOuter, toxicOuter, currentToxicity);

  for (let i = tunnelSegments; i > 0; i--) {
    let z1 = i / tunnelSegments;
    let z2 = (i - 1) / tunnelSegments;
    let s1 = pow(2.0, (1 - z1) * 10) * baseScale;
    let s2 = pow(2.0, (1 - z2) * 10) * baseScale;
    let col = lerpColor(currentInnerCol, currentOuterCol, 1 - z1);
    let pulse1 = sin(pulseTime - i * 0.2) * (s1 * 0.05);
    let pulse2 = sin(pulseTime - (i - 1) * 0.2) * (s2 * 0.05);
    fill(col);
    noStroke();
    beginShape(TRIANGLE_STRIP);
    for (let j = 0; j < angleData.length; j++) {
      let ad = angleData[j];
      let n1 = noise(ad.nx, ad.ny, z1 + timeVar) * (s1 * 0.1);
      let n2 = noise(ad.nx, ad.ny, z2 + timeVar) * (s2 * 0.1);
      vertex(ad.c * (s1 + n1 + pulse1), ad.s * (s1 + n1 + pulse1));
      vertex(ad.c * (s2 + n2 + pulse2), ad.s * (s2 + n2 + pulse2));
    }
    endShape();

    if (i % 5 == 0) {
      noFill();
      let highlightAlpha = map(i, 0, tunnelSegments, 50, 0) * (1 - (currentToxicity * 0.5));
      stroke(255, 255, 255, highlightAlpha);
      strokeWeight(s1 * 0.01);
      beginShape();
      for (let j = 0; j < angleData.length - 1; j++) {
        let ad = angleData[j];
        let n1 = noise(ad.nx, ad.ny, z1 + timeVar) * (s1 * 0.1);
        vertex(ad.c * (s1 + n1 + pulse1), ad.s * (s1 + n1 + pulse1));
      }
      endShape(CLOSE);
    }
  }

  for (let i = renderList.length - 1; i >= 0; i--) {
    let obj = renderList[i];
    obj.update();
    if (obj.markedForDeath) {
      renderList.splice(i, 1);
      let bIndex = bloodCells.indexOf(obj);
      if (bIndex > -1) bloodCells.splice(bIndex, 1);
    }
  }

  renderList.sort((a, b) => b.z - a.z);
  for (let obj of renderList) obj.display();
  pop(); 

  image(vignetteLayer, width / 2, height / 2);

  for (let i = burstParticles.length - 1; i >= 0; i--) {
    burstParticles[i].update();
    if (burstParticles[i].isDead && burstParticles[i].isDead()) burstParticles.splice(i, 1);
  }

  noTint();
  for (let p of burstParticles) if (p.isCholesterol && p.z > 1.5) p.display();

  itemSpacing = getItemSpacing();
  let carouselCenterX = getCarouselCenterX();
  let carouselCenterY = getCarouselCenterY();
  let foodBaseSize = getFoodBaseSize();
  let targetScroll = currentIndex * itemSpacing;
  currentScroll = lerp(currentScroll, targetScroll, 0.1);

  for (let i = 0; i < menuItems.length; i++) {
    let item = menuItems[i];
    let yPos = carouselCenterY + (i * itemSpacing) - currentScroll;
    if (yPos > -300 && yPos < height + 300) {
      let distFromCenter = abs(carouselCenterY - yPos);
      let scaleMult = map(distFromCenter, 0, itemSpacing, 1, 0.5, true);
      let baseScale = foodBaseSize / max(item.img.width, item.img.height);
      let finalScale = baseScale * scaleMult * (1 + sin(frameCount * 0.05) * 0.03);
      let alpha = map(distFromCenter, 0, itemSpacing, 255, 0, true);
      if (alpha > 5) {
        push();
        drawingContext.globalAlpha = alpha / 255.0; 
        image(item.img, carouselCenterX, yPos, item.img.width * finalScale, item.img.height * finalScale);
        drawingContext.globalAlpha = 1.0; 
        pop();
      }
    }
  }

  for (let p of burstParticles) if (!p.isCholesterol || (p.isCholesterol && p.z <= 1.5)) p.display();

  drawCarouselArrows();
  drawScrollGuide();

  drawFoodRatioHint();
}

function isPortraitLayout() {
  return height > width;
}

function isShortLandscapeLayout() {
  return width > height && height < 560;
}

function getCarouselCenterX() {
  if (isShortLandscapeLayout()) return width * 0.58;
  return width / 2;
}

function getCarouselCenterY() {
  if (isPortraitLayout()) return constrain(height * 0.76, height * 0.62, height - 130);
  if (isShortLandscapeLayout()) return constrain(height * 0.54, 170, height - 88);
  return height / 2;
}

function getScrollGuideY() {
  if (isPortraitLayout()) return constrain(height * 0.67 - 10, 250, height - 175);
  return constrain(getCarouselCenterY(), 155, height - 155);
}

function getItemSpacing() {
  if (isPortraitLayout()) return constrain(height * 0.34, 230, 360);
  if (isShortLandscapeLayout()) return constrain(height * 0.72, 230, 330);
  return constrain(height * 0.56, 420, 560);
}

function getFoodBaseSize() {
  if (isPortraitLayout()) return constrain(width * 0.58, 150, min(280, height * 0.3));
  if (isShortLandscapeLayout()) return constrain(height * 0.58, 150, 290);
  return constrain(min(width, height) * 0.48, 280, 460);
}

function getClickRadius() {
  return constrain(getFoodBaseSize() * 0.72, 120, 300);
}

function drawCarouselArrows() {
  let arrowAlpha = 175 + sin(frameCount * 0.08) * 45;
  let centerX = getCarouselCenterX();
  let centerY = getCarouselCenterY();
  let arrowSize = constrain(min(width, height) * 0.04, 22, 32);
  let arrowDistance = constrain(getItemSpacing() * 0.42, 92, height * 0.32);
  let topArrowY = max(58, centerY - arrowDistance);
  let bottomArrowY = min(height - 72, centerY + arrowDistance);

  push();
  drawingContext.shadowColor = 'rgba(0, 0, 0, 0.65)';
  drawingContext.shadowBlur = 12;
  if (currentIndex > 0) drawChevron(centerX, topArrowY, arrowSize, -1, arrowAlpha);
  if (currentIndex < menuItems.length - 1) drawChevron(centerX, bottomArrowY, arrowSize, 1, arrowAlpha);
  drawingContext.shadowBlur = 0;
  pop();
}

function drawScrollGuide() {
  scrollGuideAlpha = hasScrolledMenu ? lerp(scrollGuideAlpha, 0, 0.04) : lerp(scrollGuideAlpha, 1, 0.08);
  if (scrollGuideAlpha < 0.02) return;

  let guideScale = constrain(min(width, height) / 760, 0.72, 1);
  let x = isPortraitLayout() ? width - constrain(width * 0.14, 44, 64) : constrain(width * 0.76, width / 2 + 120, width - 120);
  let y = getScrollGuideY();
  let bob = sin(frameCount * 0.08) * 4;

  push();
  translate(x, y);
  scale(guideScale);
  drawingContext.globalAlpha = scrollGuideAlpha;
  drawingContext.shadowColor = 'rgba(0, 0, 0, 0.65)';
  drawingContext.shadowBlur = 14;

  stroke(241, 221, 190, 220);
  strokeWeight(2.5);
  strokeCap(ROUND);
  noFill();
  rectMode(CENTER);
  rect(0, 0, 30, 48, 15);
  line(0, -13, 0, -4);

  drawChevron(0, -42 + bob, 20, -1, 210);
  drawChevron(0, 42 - bob, 20, 1, 210);

  noStroke();
  fill(241, 221, 190, 225);
  textFont('Lexend Deca');
  textStyle(BOLD);
  textSize(12);
  textAlign(CENTER, CENTER);
  text(isPortraitLayout() && width < 700 ? 'SWIPE' : 'SCROLL', 0, 68);

  drawingContext.globalAlpha = 1.0;
  drawingContext.shadowBlur = 0;
  pop();
}

function drawChevron(x, y, size, direction, alphaValue) {
  noFill();
  stroke(241, 221, 190, alphaValue);
  strokeWeight(3);
  strokeCap(ROUND);
  strokeJoin(ROUND);
  beginShape();
  vertex(x - size / 2, y - direction * size * 0.28);
  vertex(x, y + direction * size * 0.28);
  vertex(x + size / 2, y - direction * size * 0.28);
  endShape();
}

function drawFoodRatioHint() {
  let pizzaSize = constrain(min(width, height) * (isPortraitLayout() ? 0.075 : 0.07), 28, 58);
  let tomatoSize = pizzaSize * 0.36;
  let tomatoGap = tomatoSize * 0.3;
  let gridColumns = 5;
  let gridRows = 2;
  let tomatoGridWidth = (gridColumns * tomatoSize) + ((gridColumns - 1) * tomatoGap);
  let totalWidth = pizzaSize + 42 + tomatoGridWidth;
  let centerX = width - totalWidth / 2 - constrain(width * 0.04, 16, 34);
  let centerY = height - max(isPortraitLayout() ? 42 : 48, pizzaSize * 1.25);
  let pizzaX = centerX - totalWidth / 2 + pizzaSize / 2;
  let equalsX = pizzaX + pizzaSize / 2 + 22;
  let tomatoStartX = equalsX + 30;
  let tomatoStartY = centerY - (((gridRows - 1) * (tomatoSize + tomatoGap)) / 2);

  push();
  imageMode(CENTER);
  textAlign(CENTER, CENTER);
  drawingContext.globalAlpha = 0.82;
  drawingContext.shadowColor = 'rgba(0, 0, 0, 0.55)';
  drawingContext.shadowBlur = 12;
  noTint();

  image(pizzaImg, pizzaX, centerY, pizzaSize, pizzaSize);

  fill(255, 225);
  noStroke();
  textSize(constrain(pizzaSize * 0.65, 22, 34));
  text("=", equalsX, centerY);

  for (let i = 0; i < tomatoesPerPizza; i++) {
    let col = i % gridColumns;
    let row = floor(i / gridColumns);
    let tomatoX = tomatoStartX + col * (tomatoSize + tomatoGap);
    let tomatoY = tomatoStartY + row * (tomatoSize + tomatoGap);
    image(tomatoImg, tomatoX, tomatoY, tomatoSize, tomatoSize);
  }

  drawingContext.globalAlpha = 1.0;
  drawingContext.shadowBlur = 0;
  pop();
}

// We paint a soft shadow around the barn edges so the center looks like a deep, deep tunnel.
function createVignette() {
  vignetteLayer = createGraphics(width, height);
  let vignetteRadius = max(width, height) * 0.42;
  let radialGrad = vignetteLayer.drawingContext.createRadialGradient(width/2, height/2, 0, width/2, height/2, vignetteRadius);
  radialGrad.addColorStop(0, 'rgba(20, 0, 5, 0.95)');
  radialGrad.addColorStop(1, 'rgba(20, 0, 5, 0)');
  vignetteLayer.drawingContext.fillStyle = radialGrad;
  vignetteLayer.rect(0, 0, width, height);
}

// Scrolling function
function mouseWheel(event) {
  hasScrolledMenu = true;
  moveMenu(event.delta > 0 ? 1 : -1);
  return false;
}

function moveMenu(direction) {
  currentIndex = constrain(currentIndex + direction, 0, menuItems.length - 1);
}

function touchStarted() {
  touchStartX = mouseX;
  touchStartY = mouseY;
  isTrackingTouch = true;
  return false;
}

function touchMoved() {
  return false;
}

function touchEnded() {
  if (!isTrackingTouch) return false;

  let swipeX = mouseX - touchStartX;
  let swipeY = mouseY - touchStartY;
  let isVerticalSwipe = abs(swipeY) > 45 && abs(swipeY) > abs(swipeX) * 1.2;
  isTrackingTouch = false;

  if (isVerticalSwipe) {
    hasScrolledMenu = true;
    moveMenu(swipeY < 0 ? 1 : -1);
  } else {
    mousePressed();
  }

  return false;
}

// Pressing function
function mousePressed() {
  let d = dist(mouseX, mouseY, getCarouselCenterX(), getCarouselCenterY());
  if (d < getClickRadius()) {
    let activeItem = menuItems[currentIndex];
    
    if (activeItem.type === 'junk') {
      junkSound.play();
      let currentFatCount = 0;
      for (let i = 0; i < burstParticles.length; i++) if (burstParticles[i].isCholesterol && !burstParticles[i].isDying) currentFatCount++;
      for (let i = 0; i < pizzaHealthImpact; i++) {
        if (currentFatCount < maxActiveCholesterol) { 
          burstParticles.push(new CholesterolBurst());
          currentFatCount++;
          if (bloodCells.length > 5) {
            for (let j = bloodCells.length - 1; j >= 0; j--) {
              if (!bloodCells[j].isDying) { bloodCells[j].isDying = true; break; }
            }
          }
        }
      }
    } else {
      healthySound.play();
      let recoveredCholesterol = 0;
      for (let i = 0; i < burstParticles.length && recoveredCholesterol < tomatoHealthRecovery; i++) {
        if (burstParticles[i].isCholesterol && !burstParticles[i].isDying) {
          burstParticles[i].isDying = true;
          recoveredCholesterol++;
        }
      }
      for (let i = 0; i < tomatoVitalityBursts; i++) burstParticles.push(new VitalityBurst());
      let livingCells = 0;
      for (let i = 0; i < bloodCells.length; i++) if (!bloodCells[i].isDying) livingCells++;
      let cellsToRestore = min(tomatoHealthRecovery, maxBloodCells - livingCells); 
      for (let i = 0; i < cellsToRestore; i++) {
        let newCell = new BloodCell(false);
        newCell.z = 5; 
        bloodCells.push(newCell);
        renderList.push(newCell);
      }
    }
  }
}

// 3D Environment Classes
class BloodCell {
  // randomnize the
  constructor(randomizeZ = false) {
    this.reset();
    if (randomizeZ) this.z = random(0.1, 5);
  }
  // if the elements go outside the screen, it teleports back to the start
  reset() {
    let angle = random(TWO_PI);
    let radius3D = random(10, 140); 
    this.x = cos(angle) * radius3D;
    this.y = sin(angle) * radius3D;
    this.z = 5; 
    this.speed = random(0.015, 0.035);
    this.baseSize = random(40, 90); 
    this.rot = random(TWO_PI);
    this.rotSpeed = random(-0.04, 0.04);
    this.isDying = false;      
    this.scaleMult = 1.0;      
    this.markedForDeath = false; 
  }
  // elements's speed
  update() {
    this.z -= this.speed; 
    this.rot += this.rotSpeed; 
    if (this.isDying) {
      this.scaleMult -= 0.015;     
      this.rotSpeed *= 1.05;       
      if (this.scaleMult <= 0) this.markedForDeath = true; 
    } else if (this.z <= 0.05) {
      this.reset(); 
    }
  }
  
  display() {
    let screenX = (this.x / this.z) * (width * 0.01);
    let screenY = (this.y / this.z) * (height * 0.01);
    let currentScale = max(0, this.scaleMult);
    let scaleSize = (this.baseSize / this.z) * currentScale;
    let alphaTarget = map(this.z, 5, 0.1, 0, 1) * currentScale; 
    let toxicityDarken = map(currentToxicity, 0, 1, 0, 40);
    let darkness = floor(map(this.z, 5, 1, 50, 255) / 15) * 15 - toxicityDarken; 
    darkness = constrain(darkness, 10, 255);
    push();
    translate(screenX, screenY);
    rotate(this.rot); 
    drawingContext.globalAlpha = constrain(alphaTarget, 0, 1);
    tint(darkness); 
    image(cellImg, 0, 0, scaleSize, scaleSize);
    drawingContext.globalAlpha = 1.0; 
    pop();
  }
}

class PlasmaSpec {
  constructor(randomizeZ = false) {
    this.reset();
    if (randomizeZ) this.z = random(0.1, 5); 
  }
  // relocate position
  reset() {
    let angle = random(TWO_PI);
    let radius3D = random(10, 100); 
    this.x = cos(angle) * radius3D;
    this.y = sin(angle) * radius3D;
    this.z = 5; 
    this.speed = random(0.02, 0.06);
    this.baseSize = random(1.5, 4);
    this.markedForDeath = false; 
  }

  update() {
    this.z -= this.speed; 
    if (this.z <= 0.05) this.reset(); 
  }
  
  display() {
    let screenX = (this.x / this.z) * (width * 0.01);
    let screenY = (this.y / this.z) * (height * 0.01);
    let scaleSize = (this.baseSize / this.z);
    let alpha = map(this.z, 5, 0.1, 0, 200);
    fill(255, alpha);
    noStroke();
    ellipse(screenX, screenY, scaleSize);
  }
}

class CholesterolBurst {
  constructor() {
    this.isCholesterol = true; 
    this.mode = random() > 0.25 ? 'STRAIGHT' : 'ORBIT';
    this.alpha = 0; 
    this.isDying = false;
    this.scaleMult = 1.0;
    this.markedForDeath = false;
    this.reset(true); 
  }

  reset(isFirstSpawn = false) {
    this.z = isFirstSpawn ? random(4.5, 5.5) : 5.0; 
    this.angle = random(TWO_PI);
    this.baseSize = random(40, 90); 
    this.rot = random(TWO_PI);
    this.rotSpeed = random(-0.05, 0.05);
    if (!isFirstSpawn) this.alpha = 0; 
    if (this.mode === 'ORBIT') {
      this.orbitRadius = random(20, 60); 
      this.orbitSpeed = random(0.02, 0.05) * (random() > 0.5 ? 1 : -1);
      this.approachSpeed = random(0.02, 0.05); 
      this.zOrbitOffset = 0;
      this.orbitDepth = random(0.3, 0.8); 
      this.state = 'APPROACH'; 
    } else {
      let radius3D = random(10, 140); 
      this.x = cos(this.angle) * radius3D;
      this.y = sin(this.angle) * radius3D;
      this.speedZ = random(0.015, 0.035);
    }
  }

  update() {
    this.rot += this.rotSpeed;
    if (this.isDying) {
      this.scaleMult -= 0.015;  
      this.alpha -= 10;         
      this.rotSpeed *= 1.05;    
      if (this.scaleMult <= 0 || this.alpha <= 0) this.markedForDeath = true; 
    } else if (this.alpha < 255) {
      this.alpha += 8; 
      if (this.alpha > 255) this.alpha = 255;
    }
    if (this.mode === 'STRAIGHT') {
      this.z -= this.speedZ;
      if (this.z <= 0.05 && !this.isDying) this.reset(); 
    } else if (this.mode === 'ORBIT') {
      this.angle += this.orbitSpeed;
      if (this.state === 'APPROACH') {
        this.z -= this.approachSpeed;
        let progress = map(this.z, 5.0, 1.5, 0, 1);
        progress = constrain(progress, 0, 1);
        this.x = cos(this.angle) * (this.orbitRadius * progress);
        this.y = sin(this.angle) * (this.orbitRadius * 0.7 * progress); 
        if (this.z <= 1.5) {
          this.state = 'ORBIT';
          this.zOrbitOffset = this.angle; 
        }
      } else if (this.state === 'ORBIT') {
        this.x = cos(this.angle) * this.orbitRadius;
        this.y = sin(this.angle) * (this.orbitRadius * 0.7);
        this.zOrbitOffset += this.orbitSpeed; 
        this.z = 1.5 + cos(this.zOrbitOffset) * this.orbitDepth; 
      }
    }
  }

  display() {
    let screenX = (this.x / this.z) * (width * 0.01) + width / 2;
    let screenY = (this.y / this.z) * (height * 0.01) + height / 2;
    let currentScale = max(0, this.scaleMult);
    let scaleSize = (this.baseSize / this.z) * currentScale;
    let darkness = floor(map(this.z, 5, 0.5, 20, 255) / 15) * 15;
    push();
    translate(screenX, screenY);
    rotate(this.rot);
    drawingContext.globalAlpha = constrain(this.alpha / 255.0, 0, 1); 
    tint(darkness); 
    image(fatImg, 0, 0, scaleSize, scaleSize);
    drawingContext.globalAlpha = 1.0; 
    pop();
  }
  
  isDead() { return this.markedForDeath; }
}

class VitalityBurst {
  
  constructor() {
    this.isCholesterol = false;
    this.x = getCarouselCenterX() + random(-100, 100);
    this.y = getCarouselCenterY() + random(-100, 100);
    this.vx = random(-5, 5);
    this.vy = random(-15, -5);
    this.size = random(10, 40);
    this.alpha = 255;
    this.col = random() > 0.5 ? color(0, 255, 200) : color(100, 255, 100);
  }
  
  update() {
    this.x += this.vx; this.y += this.vy;
    this.vx *= 0.95; this.vy *= 0.95;
    this.y -= 2; 
    this.x += sin(frameCount * 0.1 + this.size) * 2;
    this.alpha -= 4;
  }
  
  display() {
    noStroke();
    fill(this.col.levels[0], this.col.levels[1], this.col.levels[2], this.alpha * 0.2);
    ellipse(this.x, this.y, this.size * 2); 
    fill(this.col.levels[0], this.col.levels[1], this.col.levels[2], this.alpha);
    ellipse(this.x, this.y, this.size);
    fill(255, this.alpha);
    ellipse(this.x, this.y, this.size * 0.4);
  }
  
  isDead() { return this.alpha <= 0; }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  createVignette(); 
}

// --- This code is AI-generated. Please verify all information before use. ---
