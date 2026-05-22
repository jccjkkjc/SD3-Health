/**
 * PROJECT: HEALTH - SDG GOAL 3
 * Background Art Logic
 */

let clogSize = 40;      
let maxClog;            
let soundStarted = false; 

// Audio & Images
let bgVeinSound, bgWaterySound, cholesterolImg;

function preload() {
  bgVeinSound = loadSound('bloodvein_background.wav');
  bgWaterySound = loadSound('bloodvein_watery.wav');
  cholesterolImg = loadImage('cholesterol.png');
}

function setup() {
  // Canvas cố định làm nền cho cả website
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent('canvas-holder');
  maxClog = height * 0.25; 

  bgVeinSound.setVolume(0.1); 
  bgWaterySound.setVolume(0.4);   
  
  bgVeinSound.loop(); bgVeinSound.pause();
  bgWaterySound.loop(); bgWaterySound.pause();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  maxClog = height * 0.25;
}

function draw() {
  clear(); // Làm sạch canvas để hiện màu nền CSS
  
  // Vẽ hệ thống mạch máu làm nền nghệ thuật
  drawArtery(); 
  drawPlaque(); 
  
  // Kích hoạt âm thanh sau lần click đầu tiên
  if (!soundStarted && mouseIsPressed) {
      userStartAudio().then(() => {
          bgVeinSound.play(); bgWaterySound.play();
          soundStarted = true;
      });
  }
}

function drawArtery() {
  noStroke(); fill(130, 25, 35); let wallH = height * 0.18;
  beginShape(); vertex(0, 0); vertex(width, 0); vertex(width, wallH); bezierVertex(width * 0.7, wallH + 50, width * 0.3, wallH - 50, 0, wallH); endShape(CLOSE);
  beginShape(); vertex(0, height); vertex(width, height); vertex(width, height - wallH); bezierVertex(width * 0.7, height - wallH - 50, width * 0.3, height - wallH + 50, 0, height - wallH); endShape(CLOSE);
}

function drawPlaque() {
  let wallH = height * 0.18; let pWidth = width * 0.35; let pHeight = clogSize * 3.5; imageMode(CENTER);
  push(); translate(width / 2, wallH - 10); image(cholesterolImg, 0, pHeight / 4, pWidth, pHeight); pop();
  push(); translate(width / 2, height - wallH + 10); scale(1, -1); image(cholesterolImg, 0, pHeight / 4, pWidth, pHeight); pop();
}

function scrollToPage(id) {
    document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
}