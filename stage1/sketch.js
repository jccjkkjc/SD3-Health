/**
 * Wise Picky Eater - Generative Art for UN Goal 3. (A3 UPDATE - RESPONSIVE & HEALING)
 */

// --- AUDIO ASSETS ---
let soundEat, waterSound, foodWrapSound, retrySound, startSound; 
let heart1, heart2; 
let audioStarted = false;

// --- VOLUME CONTROL UX VARIABLES ---
let volSteps = 5;         
let currentVolStep = 3;   
let globalVolume = 0.6;   
let volUI_X, volUI_Y = 30; 

// --- GLOBAL ARRAYS ---
let foods = [];
let particles = [];
let ulcers = []; 
let ambientFats = []; 
let emitters = []; 

// --- CORE HEALTH METRICS ---
let cholesterolLevel = 50;
let targetLevel = 50;
let audioLipidLevel = 50; 
let hoveredFood = null;

// --- VISUAL DESIGN ASSETS ---
let paletteGood = ["#7A9D34", "#99C156", "#E2E23E", "#7D8D44", "#C2DB80"];
let paletteBad = ["#D64E1B", "#8A2019", "#E88126", "#DC4E3B", "#5B1F22", "#F2C12E"];
let faceState = "NORMAL";
let faceTimer = 0;
let cursorSize = 60;

// RESPONSIVE VARIABLES
let globalScale = 1;
let isMobile = false;

// PERFORMANCE FIX
let preRenderedGoodFat, preRenderedBadFat;

// --- TIMERS & DELAYS ---
let endTimer = 0; 

// --- INTERACTION MESSAGES ---
let goodMsgs = [
  "Clean energy unlocked. Slaying that deadline!",
  "Brain food secured. Let's go!",
  "Good fats hitting right. Keep cooking!",
  "Heart healthy, focus sharp."
];
let badMsgs = [
  "Midnight fast food? Arteries are crying!",
  "Cheap cravings... slowing your brain down!",
  "Trans fats absorbed... Expect a sugar crash!",
  "Toxins digested! That deadline just got harder."
];
let currentMsg = "";
let msgTimer = 0, msgX = 0, msgY = 0;
let msgColor = [255, 255, 255];

// --- STATE MACHINE ---
let gameState = "INFO_BOARD"; 
let imgTomato, imgPizza;
let currentDiet = ""; 
let btnTomatoX, btnTomatoY, btnPizzaX, btnPizzaY;
let btnRadius = 125; 

// Progress tracking flags
let playedHealthy = false;
let playedUnhealthy = false;

// --- RETRY BUTTON ---
let retryAlpha = 0; 
let btnRetryX, btnRetryY, btnRetryW, btnRetryH;

// ==========================================
// P5.JS LIFECYCLE: PRELOAD
// ==========================================
function preload() {
  imgTomato = loadImage('tomato.png');
  imgPizza = loadImage('pizza.png');

  soundEat = loadSound("eat3.wav");
  waterSound = loadSound("water.wav"); 
  foodWrapSound = loadSound("food_wrap.wav"); 
  heart1 = loadSound("heart_beat1.wav"); 
  heart2 = loadSound("heart_beat2.wav"); 
  retrySound = loadSound("retry.wav"); 
  startSound = loadSound("start.wav"); 
}

// ==========================================
// P5.JS LIFECYCLE: SETUP
// ==========================================
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1); 
  noCursor();  
  imageMode(CENTER);

  preRenderedGoodFat = createFatGraphic(true);
  preRenderedBadFat = createFatGraphic(false);
}

function createFatGraphic(isGood) {
  let pg = createGraphics(100, 100);
  let ctx = pg.drawingContext;
  let gradient = ctx.createRadialGradient(50, 50, 0, 50, 50, 50);
  if (isGood) {
    gradient.addColorStop(0, `rgba(255, 255, 255, 1)`); 
    gradient.addColorStop(0.3, `rgba(255, 230, 50, 0.8)`); 
    gradient.addColorStop(1, `rgba(200, 180, 20, 0)`);
  } else {
    gradient.addColorStop(0, `rgba(200, 200, 150, 1)`); 
    gradient.addColorStop(0.4, `rgba(160, 140, 40, 0.9)`); 
    gradient.addColorStop(1, `rgba(100, 80, 20, 0)`);
  }
  ctx.fillStyle = gradient; 
  ctx.beginPath(); 
  ctx.arc(50, 50, 50, 0, TWO_PI); 
  ctx.fill();
  return pg;
}

// ==========================================
// P5.JS LIFECYCLE: DRAW
// ==========================================
function draw() {
  hoveredFood = null;

  // --- RESPONSIVE MATH ---
  globalScale = constrain(width / 1440, 0.4, 1.2);
  isMobile = width < height; 
  
  volUI_X = width - (150 * constrain(globalScale, 0.6, 1)); 

  let minDim = min(width, height);
  btnRadius = constrain(minDim * 0.15, 50, 125);

  if (isMobile) {
    btnTomatoX = width / 2; 
    btnTomatoY = height * 0.35;
    btnPizzaX = width / 2;
    btnPizzaY = height * 0.65;
  } else {
    btnTomatoX = width * 0.35; 
    btnTomatoY = height / 2;
    btnPizzaX = width * 0.65;
    btnPizzaY = height / 2;
  }
  
  cholesterolLevel = lerp(cholesterolLevel, targetLevel, 0.05);
  audioLipidLevel = lerp(audioLipidLevel, targetLevel, 0.005);
  
  if (!audioStarted && getAudioContext().state === 'running' && heart1 && heart1.isLoaded() && heart2 && heart2.isLoaded()) {
    heart1.loop(); heart1.setVolume(0);
    heart2.loop(); heart2.setVolume(0);
    audioStarted = true;
  }
  
  if (audioStarted) manageHeartbeatAudio(audioLipidLevel);
  
  let intensity = map(constrain(cholesterolLevel, 30, 100), 30, 100, 0, 1);
  let pulseSpeed = map(intensity, 0, 1, 0.03, 0.12);
  let normalizedPulse = sin(frameCount * pulseSpeed);
  let pulseAmount = map(intensity, 0, 1, 0, 8);
  let heartPulse = normalizedPulse * pulseAmount;

  let hasBadFat = emitters.some(e => !e.isGood);
  if (gameState === "END_CTA") {
    drawingContext.filter = 'blur(10px)'; 
  } else if (hasBadFat && gameState === "PLAYING") {
    let blurVal = Math.floor(map(sin(frameCount * 0.08), -1, 1, 1, 4)); 
    drawingContext.filter = `blur(${blurVal}px)`; 
  } else {
    drawingContext.filter = 'none';
  }

  // 1. RENDER BACKGROUND ENVIRONMENT
  drawStomachBackground(intensity, normalizedPulse);
  drawStomachFolds(intensity, normalizedPulse); 
  drawUlcers(intensity); 

  // 2. APPLY CAMERA DRIFT FOR OBJECTS
  push();
  let camOffsetX = (noise(frameCount * 0.002) - 0.5) * 50;
  let camOffsetY = (noise(frameCount * 0.002 + 100) - 0.5) * 50;
  translate(width / 2 + camOffsetX, height / 2 + camOffsetY);
  scale(1 + (heartPulse * 0.0015));
  translate(-width / 2, -height / 2);

  // RENDER INTERACTIVE OBJECTS BASED ON STATE
  if (gameState === "PLAYING") {
    for (let f of foods) { f.update(intensity); f.separate(foods); }
    let isAnyFocused = (hoveredFood !== null);
    let drawFocusedLast = null;

    for (let i = foods.length - 1; i >= 0; i--) {
      let f = foods[i];
      if (f.state === "DEAD") { foods.splice(i, 1); continue; }
      let isFocused = (hoveredFood === f);
      if (isFocused) drawFocusedLast = f; 
      else f.display(intensity, false, isAnyFocused);
    }
    if (drawFocusedLast) drawFocusedLast.display(intensity, true, isAnyFocused);

    for (let e of emitters) {
      if (e.isGood) {
        if (frameCount % 8 === 0) ambientFats.push(new AmbientFat(e.x, e.y, true));
      } else {
        if (frameCount % 3 === 0) {
          ambientFats.push(new AmbientFat(e.x + random(-width/1.2, width/1.2), e.y + random(-height/1.2, height/1.2), false));
        }
      }
    }
    
    if (foods.length === 0 && currentDiet === "unhealthy") {
      if (frameCount % 2 === 0) {
        ambientFats.push(new AmbientFat(random(-width/2, width*1.5), random(-height/2, height*1.5), false));
      }
    }

    checkSequenceEnd(); 
  }

  if (gameState === "PLAYING" || gameState === "FORCE_NEXT" || gameState === "END_CTA") {
    
    let maxFats = (foods.length === 0 && currentDiet === "unhealthy") ? 150 : 60;
    while (ambientFats.length > maxFats) {
      ambientFats.shift(); 
    }
    
    for (let i = ambientFats.length - 1; i >= 0; i--) {
      let af = ambientFats[i]; 
      af.update(ambientFats); 
      af.display();
      if (af.isDead()) ambientFats.splice(i, 1);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      let p = particles[i]; p.update(); p.display();
      if (p.isDead()) particles.splice(i, 1);
    }
  }
  pop(); // END CAMERA DRIFT

  drawingContext.filter = 'none';

  // 3. RENDER UI & TRANSITION SCREENS
  if (gameState === "INFO_BOARD") {
    drawInfoBoard();
  } 
  else if (gameState === "START") {
    drawStartScreen();
  }
  else if (gameState === "PLAYING") {
    drawHealthVignette(intensity);
    drawMessages();
  }
  else if (gameState === "FORCE_NEXT") {
    drawHealthVignette(intensity);
    drawForceNextScreen();
  }
  else if (gameState === "END_CTA") {
    drawEndCTA();
  }
  
  if (gameState !== "INFO_BOARD") {
    drawMeter();
  }
  
  drawVolumeControl(); 
  drawCustomCursor();
}

// ==========================================
// MOUSE INTERACTION ROUTINES
// ==========================================
function mousePressed() {
  userStartAudio(); 

  let vScale = constrain(globalScale, 0.7, 1);
  if (mouseX >= volUI_X && mouseX <= volUI_X + 60*vScale && mouseY >= volUI_Y - 10 && mouseY <= volUI_Y + 20) {
    currentVolStep = 0; globalVolume = 0; return; 
  }
  for(let i = 1; i <= volSteps; i++) {
    let bx = volUI_X + (65 + (i-1)*15)*vScale; let by = volUI_Y - (5 + i*3)*vScale;
    let bw = 10*vScale; let bh = (10 + i*3)*vScale;
    if (mouseX >= bx - 5 && mouseX <= bx + bw + 5 && mouseY >= by - 10 && mouseY <= by + bh + 20) {
      currentVolStep = i; globalVolume = currentVolStep / volSteps; return; 
    }
  }

  if (gameState === "INFO_BOARD") {
    let boardW = min(width * 0.9, 700);
    let s = min(boardW / 700, min(height * 0.8, 450) / 450);
    let btnX = width/2; let btnY = height/2 + 160*s;
    let btnW = 160*s; let btnH = 50*s;

    if (mouseX > btnX - btnW/2 && mouseX < btnX + btnW/2 && mouseY > btnY - btnH/2 && mouseY < btnY + btnH/2) {
      gameState = "START";
      if (startSound && startSound.isLoaded()) { startSound.setVolume(globalVolume); startSound.play(); }
    }
  }
  else if (gameState === "START") {
    if (dist(mouseX, mouseY, btnTomatoX, btnTomatoY) < btnRadius) {
      startSequence("healthy"); playMenuEatSound(); 
    } else if (dist(mouseX, mouseY, btnPizzaX, btnPizzaY) < btnRadius) {
      startSequence("unhealthy"); playMenuEatSound(); 
    }
  } 
  else if (gameState === "PLAYING") {
    for (let i = foods.length - 1; i >= 0; i--) {
      let f = foods[i];
      if (f.state === "ALIVE" && f.isClicked(mouseX, mouseY)) {
        handleUserClick(f); break; 
      }
    }
  }
  else if (gameState === "FORCE_NEXT") {
    if (!playedHealthy && dist(mouseX, mouseY, width/2, height/2) < btnRadius) {
      startSequence("healthy"); playMenuEatSound(); 
    } else if (!playedUnhealthy && dist(mouseX, mouseY, width/2, height/2) < btnRadius) {
      startSequence("unhealthy"); playMenuEatSound(); 
    }
  }
  else if (gameState === "END_CTA") {
    if (mouseX > btnRetryX - btnRetryW/2 && mouseX < btnRetryX + btnRetryW/2 &&
        mouseY > btnRetryY - btnRetryH/2 && mouseY < btnRetryY + btnRetryH/2) {
        
        if (retrySound && retrySound.isLoaded()) {
          retrySound.setVolume(globalVolume); retrySound.play();
        }

        gameState = "START";
        targetLevel = 50; cholesterolLevel = 50; audioLipidLevel = 50;  
        ulcers = []; ambientFats = []; emitters = [];    
        playedHealthy = false; playedUnhealthy = false;
        endTimer = 0; 
        
        document.getElementById('cta-text').classList.add('hidden');
        gameState = "INFO_BOARD"; 
        return; 
    }
  }
}

// ==========================================
// SEQUENCE MANAGEMENT & AUDIO
// ==========================================
function playMenuEatSound() {
  if (soundEat && soundEat.isLoaded()) {
    soundEat.setVolume(globalVolume * 3.0); soundEat.play();
  }
}

function startSequence(type) {
  gameState = "PLAYING";
  currentDiet = type;
  foods = []; particles = []; 
  endTimer = 0; 
  
  if (type === "healthy") {
    playedHealthy = true;
    targetLevel = 30; cholesterolLevel = 30; 
    for (let i = 0; i < 10; i++) foods.push(new Food(random(150, width-200), random(150, height-150), true, imgTomato));
  } else {
    playedUnhealthy = true;
    targetLevel = 50; cholesterolLevel = 50; 
    foods.push(new Food(width/2, height/2, false, imgPizza));
  }
  audioLipidLevel = targetLevel;
}

function checkSequenceEnd() {
  if (foods.length === 0) {
    endTimer++; 
    let requiredDelay = (currentDiet === "unhealthy") ? 500 : 150;

    if (endTimer > requiredDelay) {
      if (playedHealthy && playedUnhealthy) {
        gameState = "END_CTA";
        retryAlpha = 0; 
        document.getElementById('cta-text').classList.remove('hidden');
      } else {
        gameState = "FORCE_NEXT";
      }
      endTimer = 0; 
    }
  }
}

// ==========================================
// INTERACTION CONSEQUENCES
// ==========================================
function handleUserClick(f) {
  emitters.push({ x: f.x, y: f.y, isGood: f.isGood });

  if (f.isGood) {
    if (waterSound && waterSound.isLoaded()) { waterSound.setVolume(globalVolume * 3.0); waterSound.play(); }
    triggerMessage(f.x, f.y, random(goodMsgs), [100, 180, 40]);
    targetLevel = max(20, targetLevel - 15);
    faceState = "HAPPY"; faceTimer = 60; f.die(true); 

    // --- HEALING LOGIC: Shrink Ulcers & Dissolve Bad Fats ---
    for (let u of ulcers) {
      u.maxR -= 25; // Mỗi quả cà chua thu hẹp kích thước tối đa của vết loét
      if (u.maxR < 0) u.maxR = 0; 
    }
    for (let af of ambientFats) {
      if (!af.isGood) {
        af.life -= 40; // Thanh lọc mỡ xấu (trừ máu của mỡ xấu)
      }
    }

  } else {
    if (foodWrapSound && foodWrapSound.isLoaded()) {
      foodWrapSound.setVolume(globalVolume * 3.0); foodWrapSound.play();
      foodWrapSound.setVolume(0, 3.0); 
    }
    triggerMessage(f.x, f.y, random(badMsgs), [220, 50, 30]);
    targetLevel = min(100, targetLevel + 80); 
    faceState = "SAD"; faceTimer = 60; f.die(false); 
    
    for(let i = 0; i < 7; i++) {
      let r = random(80, 150);
      ulcers.push({ 
        x: random(150, width-250), 
        y: random(150, height-150), 
        maxR: r, 
        originalMaxR: r, // Lưu lại size ban đầu để tính toán độ trong suốt khi heal
        r: 0, 
        phase: random(TWO_PI) 
      });
    }
  }
}

// ==========================================
// UI SCREEN RENDERERS
// ==========================================

function drawInfoBoard() {
  push();
  rectMode(CENTER);
  
  let boardW = min(width * 0.9, 700);
  let boardH = min(height * 0.8, 450);
  let s = min(boardW / 700, boardH / 450); 
  
  fill(250, 235, 160, 240); 
  stroke(214, 78, 27); strokeWeight(6 * s); 
  rect(width/2, height/2, boardW, boardH, 20 * s);
  
  noStroke();
  
  fill(138, 32, 25); 
  textFont('Changa One'); textSize(36 * s); textAlign(CENTER, CENTER);
  text("STAGE 1: FOOD IN DIGESTIVE SYSTEM", width/2, height/2 - 160 * s);
  
  fill(80, 30, 20);
  textFont('Lexend Deca'); textSize(18 * s); textLeading(28 * s);
  let bodyText = "Food does not simply disappear after eating—it is transformed within our bloodstream and can have either positive or negative effects on long-term health. Unhealthy eating habits can lead to unhealthy cholesterol levels and increase the risk of cardiovascular diseases.";
  text(bodyText, width/2, height/2 - 50 * s, 600 * s, 150 * s);
  
  let imgY = height/2 + 70 * s;
  image(imgPizza, width/2 - 120 * s, imgY, 70 * s, 70 * s);
  fill(138, 32, 25); textFont('Changa One'); textSize(30 * s);
  text("=", width/2 - 40 * s, imgY);
  text("10 x ", width/2 + 30 * s, imgY);
  image(imgTomato, width/2 + 100 * s, imgY, 60 * s, 60 * s);

  let btnX = width/2; let btnY = height/2 + 160 * s;
  let btnW = 160 * s; let btnH = 50 * s;
  let hovering = mouseX > btnX - btnW/2 && mouseX < btnX + btnW/2 && mouseY > btnY - btnH/2 && mouseY < btnY + btnH/2;
  
  if (hovering) { scale(1.05); translate(-btnX * 0.05, -btnY * 0.05); cursor('pointer'); }
  
  fill(138, 32, 25);
  rect(btnX, btnY, btnW, btnH, 25 * s);
  fill(255); textFont('Changa One'); textSize(24 * s);
  text("START", btnX, btnY - (2*s));
  
  pop();
}

function drawStartScreen() {
  let pulse = sin(frameCount * 0.05) * 10;
  
  push();
  fill(255); textFont('Lexend Deca'); textSize(constrain(width * 0.03, 16, 24)); textStyle(BOLD); textAlign(CENTER, CENTER);
  stroke(138, 32, 25); strokeWeight(4);
  text("Press all the food on screen to see the effects!", width/2, (isMobile ? height*0.15 : height*0.25) + pulse);
  pop();

  push();
  translate(btnTomatoX, btnTomatoY);
  let hoverGood = dist(mouseX, mouseY, btnTomatoX, btnTomatoY) < btnRadius;
  if(hoverGood) scale(1.1);
  fill(255, 255, 255, 30); noStroke(); ellipse(0, 0, btnRadius * 2, btnRadius * 2);
  image(imgTomato, 0, 0, btnRadius * 1.44, btnRadius * 1.44); 
  pop();

  push();
  translate(btnPizzaX, btnPizzaY);
  let hoverBad = dist(mouseX, mouseY, btnPizzaX, btnPizzaY) < btnRadius;
  if(hoverBad) scale(1.1);
  fill(255, 255, 255, 30); noStroke(); ellipse(0, 0, btnRadius * 2, btnRadius * 2);
  image(imgPizza, 0, 0, btnRadius * 1.6, btnRadius * 1.6); 
  pop();
}

function drawForceNextScreen() {
  let pulse = sin(frameCount * 0.05) * 10;
  
  push();
  fill(255); textFont('Lexend Deca'); textSize(constrain(width * 0.03, 16, 24)); textStyle(BOLD); textAlign(CENTER, CENTER);
  stroke(138, 32, 25); strokeWeight(4);
  text("Now, let's observe the other diet's effect...", width/2, height/4 + pulse);
  pop();

  push();
  translate(width/2, height/2);
  let hover = dist(mouseX, mouseY, width/2, height/2) < btnRadius;
  if(hover) scale(1.1);
  fill(255, 255, 255, 30); noStroke(); ellipse(0, 0, btnRadius * 2, btnRadius * 2);
  
  if (!playedHealthy) {
    image(imgTomato, 0, 0, btnRadius * 1.44, btnRadius * 1.44); 
  } else if (!playedUnhealthy) {
    image(imgPizza, 0, 0, btnRadius * 1.6, btnRadius * 1.6); 
  }
  pop();
}

function drawEndCTA() {
  fill(0, 0, 0, 100);
  noStroke();
  rect(0, 0, width, height);
  
  drawRetryButton();
  drawScrollPrompt(); 
}

function drawRetryButton() {
  btnRetryX = width / 2;
  btnRetryY = height / 2 + (isMobile ? 180 : 280); 
  
  let btnScale = constrain(globalScale, 0.7, 1);
  btnRetryW = 200 * btnScale; 
  btnRetryH = 60 * btnScale;

  retryAlpha = lerp(retryAlpha, 255, 0.05);

  push();
  translate(btnRetryX, btnRetryY);
  let hovering = mouseX > btnRetryX - btnRetryW/2 && mouseX < btnRetryX + btnRetryW/2 &&
                 mouseY > btnRetryY - btnRetryH/2 && mouseY < btnRetryY + btnRetryH/2;
  if (hovering) scale(1.05);

  rectMode(CENTER); noStroke();
  fill(255, 255, 255, (retryAlpha * 0.9)); rect(0, 0, btnRetryW, btnRetryH, 30 * btnScale);
  strokeWeight(2); stroke(255, retryAlpha); noFill(); rect(0, 0, btnRetryW, btnRetryH, 30 * btnScale);
  fill(180, 40, 40, retryAlpha); textFont('Lexend Deca'); textSize(22 * btnScale); textAlign(CENTER, CENTER); textStyle(BOLD); noStroke(); text("RETRY", 0, -2);
  pop();
}

function drawScrollPrompt() {
  push();
  let bounce = sin(frameCount * 0.1) * 5; 
  let promptScale = constrain(globalScale, 0.8, 1);
  
  if (width > 800) {
    translate(btnRetryX + 130 * promptScale, btnRetryY + bounce);
    textAlign(LEFT, CENTER);
  } else {
    translate(btnRetryX, btnRetryY + 60 * promptScale + bounce);
    textAlign(CENTER, CENTER);
  }

  fill(255, 255, 255, retryAlpha * 0.9);
  noStroke();
  textFont('Lexend Deca'); 
  textSize(16 * promptScale); 
  textStyle(BOLD);
  
  text("↓ SCROLL FOR STAGE 2", 0, 0);
  pop();
}

// ==========================================
// VOLUME CONTROL UX 
// ==========================================
function drawVolumeControl() {
  push();
  let vScale = constrain(globalScale, 0.7, 1); 
  
  translate(volUI_X, volUI_Y);
  scale(vScale);
  
  fill(currentVolStep === 0 ? 150 : 255); 
  textFont('Lexend Deca'); textSize(15); textStyle(BOLD); textAlign(LEFT, CENTER); text("AUDIO", 0, 0);

  for(let i = 1; i <= volSteps; i++) {
    let bx = 65 + (i-1) * 15; let bh = 5 + (i * 3); 
    let by = -(bh / 2); let bw = 8;
    if (i <= currentVolStep) fill(255, 80, 80); 
    else fill(255, 255, 255, 50); 
    
    let hovering = mouseX >= volUI_X + bx*vScale - 5 && mouseX <= volUI_X + (bx + bw)*vScale + 5 && 
                   mouseY >= volUI_Y + by*vScale - 10 && mouseY <= volUI_Y + (by + bh)*vScale + 10;
    if(hovering) fill(255, 120, 120);

    noStroke(); rect(bx, by, bw, bh, 3);
  }
  pop();
}

function manageHeartbeatAudio(level) {
  let v1 = 0, v2 = 0;
  let maxVol = 1.0 * globalVolume; 
  
  if (level <= 55) { v1 = maxVol; v2 = 0.0; } 
  else if (level > 55 && level <= 75) {
    v1 = map(level, 55, 75, maxVol, 0.0); v2 = map(level, 55, 75, 0.0, maxVol);
  } else { v1 = 0.0; v2 = maxVol; }
  
  if (heart1 && heart1.isLoaded()) heart1.setVolume(constrain(v1, 0, maxVol));
  if (heart2 && heart2.isLoaded()) {
    heart2.setVolume(constrain(v2, 0, maxVol));
    let heartSpeed = map(level, 50, 100, 1.0, 1.6); 
    heart2.rate(constrain(heartSpeed, 1.0, 1.6));
  }
}

// ==========================================
// VISUAL EFFECTS
// ==========================================

function drawStomachFolds(intensity, normalizedPulse) {
  noFill();
  let pulse = normalizedPulse * 15;
  let healthyFold = color(255, 100, 120, 100);
  let toxicFold = color(120, 40, 50, 150);
  let foldColor = lerpColor(healthyFold, toxicFold, intensity);

  strokeWeight(25); stroke(foldColor);
  for (let y = -50; y < height + 100; y += 80) {
    beginShape();
    for (let x = 0; x <= width; x += 50) {
      let n = noise(x * 0.01, y * 0.01, frameCount * 0.005);
      let yOffset = map(n, 0, 1, -40, 40) + pulse;
      vertex(x, y + yOffset);
    }
    endShape();
  }
}

function drawUlcers(intensity) {
  for (let i = ulcers.length - 1; i >= 0; i--) {
    let u = ulcers[i];
    u.r = lerp(u.r, u.maxR, 0.05); // Lerp nhanh hơn chút để thấy hiệu ứng shrink mượt mà
    
    // Nếu bị chữa lành hoàn toàn (maxR về 0 và r đã co lại đủ nhỏ) thì dọn dẹp
    if (u.maxR <= 0 && u.r <= 1) {
      ulcers.splice(i, 1);
      continue;
    }
    
    if (u.r <= 0.5) continue;
    
    let glitch = intensity > 0.5 ? random(-1, 1) : 0; 
    let pulse = (u.r > u.maxR * 0.9 && u.maxR > 0) ? sin(frameCount * 0.05 + u.phase) * 5 : 0;
    let currentR = max(0.1, u.r + pulse);
    
    push(); translate(u.x + glitch, u.y + glitch);
    let ctx = drawingContext; 
    
    // Sử dụng size gốc để tính Alpha Fade một cách chuẩn xác, vết thương sẽ mờ dần khi co lại
    let alphaFade = constrain(map(u.r, 0, u.originalMaxR, 0, 1), 0, 1);
    
    let gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, currentR);
    gradient.addColorStop(0.0, `rgba(40, 0, 0, ${alphaFade})`); 
    gradient.addColorStop(0.2, `rgba(180, 10, 10, ${alphaFade})`); 
    gradient.addColorStop(0.5, `rgba(220, 70, 70, ${alphaFade * 0.8})`); 
    gradient.addColorStop(1.0, `rgba(200, 50, 50, 0)`); 
    
    ctx.fillStyle = gradient; ctx.beginPath(); ctx.arc(0, 0, currentR, 0, TWO_PI); ctx.fill();
    pop();
  }
}

function drawStomachBackground(intensity, normalizedPulse) {
  let healthyTopBase = color(255, 230, 235); let healthyBotBase = color(255, 190, 200);
  let toxicTopBase = color(250, 210, 150); let toxicBotBase = color(150, 40, 50);

  let bgTopBase = lerpColor(healthyTopBase, toxicTopBase, intensity);
  let bgBotBase = lerpColor(healthyBotBase, toxicBotBase, intensity);

  let fleshyDark = color(100, 20, 30);
  let darkenFactorTop = map(intensity, 0, 1, 0.1, 0.35);
  let darkenFactorBot = map(intensity, 0, 1, 0.2, 0.45);
  
  let bgTopDark = lerpColor(bgTopBase, fleshyDark, darkenFactorTop);
  let bgBotDark = lerpColor(bgBotBase, fleshyDark, darkenFactorBot);

  let pulseFactor = map(normalizedPulse, -1, 1, 0, 1);
  let bgTop = lerpColor(bgTopBase, bgTopDark, pulseFactor);
  let bgBot = lerpColor(bgBotBase, bgBotDark, pulseFactor);

  let ctx = drawingContext;
  let gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, bgTop.toString()); gradient.addColorStop(1, bgBot.toString());
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, width, height);
}

function triggerMessage(x, y, text, colorArr) {
  msgTimer = 250; msgX = x; msgY = y; currentMsg = text; msgColor = colorArr;
}

function drawHealthVignette(intensity) {
  if (intensity > 0.1) {
    push(); noFill();
    let edgeWidth = map(intensity, 0, 1, 15, 60);
    let alphaBase = map(intensity, 0, 1, 0, 180);
    for (let i = 0; i < 4; i++) {
      let alpha = map(i, 0, 4, alphaBase, 0);
      stroke(100, 20, 20, alpha); strokeWeight(i * edgeWidth); rect(0, 0, width, height, 40);
    }
    pop();
  }
}

function drawMessages() {
  if (msgTimer > 0) {
    push();
    let floatY = map(msgTimer, 250, 0, msgY - 50, msgY - 140);
    let tScale = constrain(globalScale, 0.8, 1.2);
    textFont('Lexend Deca'); textAlign(CENTER); textSize(15 * tScale); textStyle(BOLD);
    fill(255, map(msgTimer, 0, 40, 0, 255)); text(currentMsg, msgX + 2, floatY + 2);
    fill(msgColor[0], msgColor[1], msgColor[2], map(msgTimer, 0, 40, 0, 255)); text(currentMsg, msgX, floatY);
    pop();
    msgTimer--;
  }
}

function drawMeter() {
  if (isMobile) return; 
  
  let meterW = 12; let meterH = height * 0.5;
  let meterX = width - 60; let meterY = (height - meterH) / 2;
  
  fill(255, 255, 255, 100); noStroke(); rect(meterX - meterW/2, meterY, meterW, meterH, 20);

  let levelColor = color(paletteGood[0]);
  if (cholesterolLevel >= 40 && cholesterolLevel < 75) levelColor = color(220, 160, 60);
  else if (cholesterolLevel >= 75) levelColor = color(paletteBad[0]);

  let fillHeight = map(cholesterolLevel, 0, 100, 0, meterH);
  
  push();
  if (cholesterolLevel > 75 && frameCount % 10 < 5) translate(random(-2, 2), random(-2, 2)); 
  fill(levelColor); rect(meterX - meterW/2, meterY + meterH - fillHeight, meterW, fillHeight, 20);
  fill(255); textFont('Lexend Deca'); textStyle(BOLD); textSize(12); textAlign(CENTER); text("LIPID", meterX, meterY - 15);
  pop();
}

function drawCustomCursor() {
  push(); translate(mouseX, mouseY);
  let isActive = hoveredFood != null || faceTimer > 0;
  
  if (gameState === "INFO_BOARD" && dist(mouseX, mouseY, width/2, height/2 + 160) < 60) isActive = true;
  if (gameState === "START" && (dist(mouseX,mouseY,btnTomatoX,btnTomatoY)<btnRadius || dist(mouseX,mouseY,btnPizzaX,btnPizzaY)<btnRadius)) isActive = true;
  if (gameState === "FORCE_NEXT" && dist(mouseX,mouseY,width/2,height/2)<btnRadius) isActive = true;
  if (gameState === "END_CTA" && mouseX > btnRetryX - btnRetryW/2 && mouseX < btnRetryX + btnRetryW/2 && mouseY > btnRetryY - btnRetryH/2 && mouseY < btnRetryY + btnRetryH/2) isActive = true;
  
  cursorSize = lerp(cursorSize, isActive ? 80 : 40, 0.2);
  noFill(); stroke(255, 200); strokeWeight(2); circle(0, 0, cursorSize); fill(255); noStroke(); circle(0, 0, 4);

  if (faceTimer > 0) {
    faceTimer--; fill(faceState === "HAPPY" ? paletteGood[0] : paletteBad[0]); noStroke(); circle(0, -cursorSize/2 - 10, 12);
  }
  pop();
}

// ==========================================
// CLASSES 
// ==========================================
class Food {
  constructor(x, y, isGood, img) {
    this.x = x; this.y = y; this.isGood = isGood; this.img = img;
    this.z = random(0.8, 1.1); 
    
    let sf = constrain(globalScale, 0.5, 1.2); 
    this.baseR = isGood ? (110 * sf * this.z) : (350 * sf * this.z); 
    this.r = this.baseR;
    
    this.state = "ALIVE"; this.alpha = 1.0; this.currentAlpha = 1.0;
    
    this.vx = random(-1.5, 1.5); this.vy = random(-1.5, 1.5); 
    this.rotation = random(TWO_PI); this.rotSpd = random(-0.003, 0.003); 
    this.noiseOffsetX = random(10000); this.noiseOffsetY = random(20000); this.wigglePhase = random(TWO_PI); 
  }
  separate(others) {
    if (this.state !== "ALIVE") return; 
    let desired = this.baseR * 0.8; let steerX = 0, steerY = 0, count = 0;
    for (let o of others) {
      if (o !== this && o.state === "ALIVE") {
        let d = dist(this.x, this.y, o.x, o.y);
        if (d > 0 && d < desired) {
          let diffX = (this.x - o.x) / d; let diffY = (this.y - o.y) / d;
          steerX += diffX; steerY += diffY; count++;
        }
      }
    }
    if (count > 0) { this.vx += (steerX / count) * 0.05; this.vy += (steerY / count) * 0.05; }
  }
  die(isGood) {
    this.state = "DEAD"; 
    if (isGood) for(let p = 0; p < 15; p++) particles.push(new HealthyBubble(this.x, this.y));
    else for(let p = 0; p < 25; p++) particles.push(new ToxinParticle(this.x, this.y));
  }
  update(intensity) {
    if (this.state === "ALIVE") {
      this.noiseOffsetX += 0.0015; this.noiseOffsetY += 0.0015; this.wigglePhase += 0.05;
      let angle = noise(this.noiseOffsetX, this.noiseOffsetY) * TWO_PI * 2;
      let driftForce = map(intensity, 0, 1, 0.04, 0.1); 
      this.vx += cos(angle) * driftForce; this.vy += sin(angle) * driftForce;

      let margin = this.baseR / 2 + 20;
      if (this.x < margin) this.vx += 0.1; if (this.x > width - margin) this.vx -= 0.1;
      if (this.y < margin) this.vy += 0.1; if (this.y > height - margin) this.vy -= 0.1;

      let d = dist(mouseX, mouseY, this.x, this.y); let targetR = this.baseR;
      if (d < this.baseR / 1.5) { hoveredFood = this; targetR = this.baseR * 1.15; }
      
      this.vx *= 0.96; this.vy *= 0.96; this.vx = constrain(this.vx, -3, 3); this.vy = constrain(this.vy, -3, 3);
      this.r = lerp(this.r, targetR, 0.1); this.x += this.vx; this.y += this.vy; this.rotation += this.rotSpd;
    } 
  }
  display(intensity, isFocused, isAnyFocused) {
    push();
    let wiggleX = sin(this.wigglePhase) * 2; let wiggleY = cos(this.wigglePhase * 0.8) * 2;
    translate(this.x + wiggleX, this.y + wiggleY); rotate(this.rotation);
    noStroke(); fill(0, 0, 0, 30); circle(5, 5, this.r * 0.9);

    let targetAlpha = isFocused ? this.alpha : (isAnyFocused ? 0.3 : this.alpha);
    this.currentAlpha = lerp(this.currentAlpha, targetAlpha, 0.1);
    
    let isDizzy = intensity > 0.4;
    if (isDizzy && !isFocused) {
      let offset = map(intensity, 0.4, 1, 0, 8); tint(255, this.currentAlpha * 255 * 0.3);
      image(this.img, offset, offset, this.r, this.r); image(this.img, -offset, -offset, this.r, this.r);
    }
    tint(255, this.currentAlpha * 255); image(this.img, 0, 0, this.r, this.r);
    pop();
  }
  isClicked(mx, my) { return dist(mx, my, this.x, this.y) < this.baseR / 1.5; }
}

class AmbientFat {
  constructor(x, y, isGood) {
    this.x = x; this.y = y; this.isGood = isGood;
    let angle = random(TWO_PI); let speed = isGood ? random(1, 3) : random(2, 6);
    this.vx = cos(angle) * speed; this.vy = sin(angle) * speed;
    
    let sf = constrain(globalScale, 0.5, 1);
    this.r = isGood ? random(15*sf, 35*sf) : random(20*sf, 50*sf);
    
    this.life = 255; this.decay = isGood ? random(2, 4) : random(3, 6); 
  }
  
  update(allFats) {
    this.x += this.vx; this.y += this.vy; this.vy -= 0.05; this.vx *= 0.98; this.vy *= 0.98; this.life -= this.decay;
    
    if (!this.isGood) {
      for (let other of allFats) {
        if (other.isGood && other.life > 0) {
          let d = dist(this.x, this.y, other.x, other.y);
          if (d < this.r + other.r) {
            other.life -= 25; 
            this.r = min(this.r + 0.3, 85 * globalScale); 
          }
        }
      }
    }
  }
  
  display() {
    push(); 
    translate(this.x, this.y); 
    
    tint(255, this.life); 
    if (this.isGood) {
      image(preRenderedGoodFat, 0, 0, this.r * 2, this.r * 2);
    } else {
      image(preRenderedBadFat, 0, 0, this.r * 2, this.r * 2);
    }
    pop();
  }
  isDead() { return this.life <= 0; }
}

class HealthyBubble {
  constructor(x, y) {
    this.x = x; this.y = y;
    let speed = random(2, 6); let angle = random(TWO_PI);
    this.vx = cos(angle) * speed; this.vy = sin(angle) * speed;
    this.life = 255; 
    let sf = constrain(globalScale, 0.5, 1);
    this.r = random(12*sf, 26*sf); 
    this.type = random(['crimson', 'ruby']);
  }
  update() {
    this.x += this.vx; this.y += this.vy; this.vx *= 0.95; this.vy *= 0.95; this.vy -= 0.03; this.r *= 0.985; this.life -= 4;  
  }
  display() {
    noStroke();
    if (this.type === 'crimson') fill(220, 20, 60, this.life * 0.9); else fill(255, 60, 80, this.life * 0.9); 
    circle(this.x, this.y, this.r); fill(255, 255, 255, this.life * 0.6); circle(this.x - this.r*0.2, this.y - this.r*0.2, this.r * 0.3);
  }
  isDead() { return this.life <= 0; }
}

class ToxinParticle {
  constructor(x, y) {
    this.x = x + random(-20, 20); this.y = y + random(-20, 20);
    let speed = random(10, 25); let angle = random(TWO_PI);
    this.vx = cos(angle) * speed; this.vy = sin(angle) * speed;
    this.life = 255; 
    let sf = constrain(globalScale, 0.5, 1);
    this.r = random(30*sf, 70*sf); 
    this.type = random(['purple', 'green']);
  }
  update() {
    this.x += this.vx; this.y += this.vy; this.vx *= 0.92; this.vy *= 0.92; this.vy -= 0.02; this.r *= 0.97; this.life -= 3.5; 
  }
  display() {
    noStroke();
    if (this.type === 'purple') fill(90, 40, 100, this.life * 0.85); else fill(140, 190, 40, this.life * 0.85); 
    circle(this.x, this.y, this.r); fill(255, 255, 255, this.life * 0.5); circle(this.x - this.r*0.2, this.y - this.r*0.2, this.r * 0.3);
  }
  isDead() { return this.life <= 0; }
}

function touchStarted() { if (touches.length > 0) { mouseX = touches[0].x; mouseY = touches[0].y; mousePressed(); } return false; }
function windowResized() { resizeCanvas(windowWidth, windowHeight); }
function keyPressed() { if (key === "f" || key === "F") fullscreen(!fullscreen()); }