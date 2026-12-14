// A woodcut-style panorama drawn locally. The five articles have different skies.
(() => {
  const colors = [
    ['#d9e6db','#fff0cc','#ebb06d','#aac5b6','#79a59b','#497d73','#235950','#113d39','#b0cfc0'],
    ['#f0d9b8','#fff0d0','#db7746','#dfbc94','#c69270','#a2614b','#723e38','#3f3130','#edc195'],
    ['#ded6e1','#fee0ca','#eaa380','#bfafbd','#968eab','#726987','#504860','#2e2c47','#c6b6c2'],
    ['#cedee5','#f8eed4','#f1c187','#9eb8c6','#7796ad','#466883','#2c5067','#1b3248','#a7c1c9'],
    ['#e7e6ce','#fff2cd','#e6a742','#c6c296','#a8ae81','#758760','#455c47','#233e37','#c6c89d']
  ];
  window.drawLandscape = function(canvas, index) {
    const p = colors[index % colors.length], c = canvas.getContext('2d');
    if (!c) return;
    let seed = 329786 + index * 35479;
    const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    const W = 1200, H = 250, scale = 2;
    canvas.width = W * scale; canvas.height = H * scale;
    c.scale(scale,scale);
    const fill = (color,x,y,w,h) => { c.fillStyle=color; c.fillRect(x,y,w,h); };
    const grad = (y0,y1,a,b) => {
      const g=c.createLinearGradient(0,y0,0,y1);
      g.addColorStop(0,a); g.addColorStop(1,b); return g;
    };
    const poly = (pts, color) => {
      c.beginPath(); for (let j=0;j<pts.length;j+=2) c.lineTo(pts[j],pts[j+1]);
      c.closePath(); c.fillStyle=color; c.fill();
    };
    const pine = (x,y,h,ink) => {
      const lean=(rand()-.5)*h*.06, w=h*(.13+rand()*.085);
      const path=[x-h*.012,y,x+lean,y-h,x+h*.012,y];
      poly(path,ink);
      const steps= Math.ceil(h/7)+4;
      for (let i=1;i<steps;i++) {
        const f=i/steps, top=y-h+f*h*.87, cx=x+lean*(1-f), span=w*Math.pow(f,.82);
        for(let side of [-1,1]) {
          const dx=side*span*(.6+.5*rand()), dy=h*(.08+f*.1)*(.7+.4*rand());
          poly([cx,top-h*.09,cx+dx*.45,top+dy*.17,cx+dx*.7,top+dy*.29,cx+dx*.64,top+dy*.4,cx+dx,top+dy*.75,cx+dx*.58,top+dy*.61,cx+dx*.67,top+dy*.82,cx,top+dy*.59],ink);
        }
      }
    };
    fill(grad(0,170,p[0],p[1]),0,0,W,H);
    const sunX=[802,520,718,845,480][index%5], sunY=69+rand()*19;
    c.fillStyle=p[2]; c.beginPath(); c.arc(sunX,sunY,42,0,Math.PI*2); c.fill();
    for(let i=0;i<44;i++) {
      const x=rand()*W, y=15+rand()*99, l=rand()*200;
      poly([x,y,x+l*.45,y-rand()*3,x+l,y+.7,x+l*.35,y+1.5],'#ffffee44');
    }
    // Midpoint displacement keeps the distant ridges jagged at multiple scales.
    function ridge(heights, rough, color, trees=0, bottom=H) {
      const line = [];
      function section(x1,y1,x2,y2,r) {
        if(x2-x1<=1) { line.push([x1,y1]);return; }
        const x=(x1+x2)/2, y=(y1+y2)/2+(rand()-.5)*r;
        section(x1,y1,x,y,r*.6); section(x,y,x2,y2,r*.6);
      }
      const interval=W/(heights.length-1);
      for(let i=1;i<heights.length;i++) section((i-1)*interval,heights[i-1],i*interval,heights[i],rough);
      c.beginPath(); c.moveTo(0,bottom); for(let [x,y] of line)c.lineTo(x,Math.min(y,bottom));
      c.lineTo(W,Math.min(heights.at(-1),bottom));c.lineTo(W,bottom);c.fillStyle=color;c.fill();
      if(trees) for (const [x,y] of line) {
        if (rand()<.31 && y<bottom-1) {
          const h=trees*(.12+rand()*.94);
          poly([x-h*.22,y+1.5,x,y-h,x+h*.22,y+1.5],color);
        }
      }
    }
    ridge([89,73,104,54,99,81,127,98,126,104,78,106,68],33,grad(65,176,p[3],p[1]));
    ridge([67,94,108,139,113,125,142,118,135,100,114,50,100],26,grad(66,184,p[4],p[3]));
    ridge([72,119,135,149,123,160,157,164,133,142,106,94,75],18,grad(94,186,p[5],p[4]),6);
    ridge([120,116,142,161,167,182,185,183,161,140,129,101,90],11,p[6],10,182);
    fill(grad(182,250,p[1],p[8]),0,182,W,68);
    for(let i=0;i<1000;i++) {
      const x=rand()*W,y=182+rand()*69, bright=Math.abs(x-sunX)<rand()*121;
      fill(bright?'#fff6d9ab':p[5]+'3c',x,y,rand()*43,rand()*1.2+.2);
    }
    ridge([128,152,160,182,190,209,221,216,193,171,159,139,119],7,p[6],17,198);
    ridge([163,170,195,205,221,241,275,274,258,218,199,182,158],6,p[7],11);
    for (const side of [0,1]) {
      for (let i=0;i<58;i++) {
        const d=rand()*366, h=(1-d/400)*(35+rand()*89);
        pine(side?W-d:d,199+d*.15,h,p[7]);
      }
    }
    for(const [x,y,h] of [[4,214,236],[42,193,156],[101,220,193],[156,221,130],[193,227,89],[262,240,110],[309,253,72],[961,240,68],[1060,214,119],[1135,209,166],[1179,211,222]]) pine(x,y,h,p[7]);
    for (const [x,y,s] of [[516,56,1.1],[547,39,.8],[573,62,.7],[615,49,.5],[485,42,.56]]) {
      c.beginPath();c.moveTo(x-10*s,y-4*s);c.quadraticCurveTo(x-4*s,y-4*s,x,y);
      c.quadraticCurveTo(x+2*s,y-5*s,x+9*s,y-7*s);c.quadraticCurveTo(x+4*s,y-3*s,x,y+3*s);
      c.closePath();c.fillStyle=p[7];c.fill();
    }
    const pixels=c.getImageData(0,0,canvas.width,canvas.height);
    for (let i=0;i<pixels.data.length;i+=4) {
      const noise=(rand()+rand()-1)*21;
      for(let j=0;j<3;j++) pixels.data[i+j]+=noise;
    }
    c.putImageData(pixels,0,0);
  };
})();
