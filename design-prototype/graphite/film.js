// Draw the three stills from the same landscape and flight path, entirely offline.
const film = (() => {
  const positions = [[.34,.57,.71],[.682,.34,1],[.585,.27,.68]];
  const W = 1800, H = 720;
  function makeCanvas() {
    const el = document.createElement('canvas');
    el.width = W;
    el.height = H;
    return el;
  }
  const base = makeCanvas();
  const ctx = base.getContext('2d');
  let seed = 122;
  function random() {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function gray(g) { return 'rgb(' + g + ' ' + g + ' ' + g + ')' }
  function shade(context,x,y,xx,yy,stops) {
    const gradient = context.createLinearGradient(x,y,xx,yy);
    stops.forEach((value,i) => gradient.addColorStop(i/(stops.length-1),gray(value)));
    return gradient;
  }
  function shape(context,color,points) {
    context.beginPath();
    points.forEach(([x,y]) => context.lineTo(x,y));
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }
  ctx.fillStyle = shade(ctx,0,-80,0,520,[93,155,209,247]);
  ctx.fillRect(0,0,W,H);
  const halo = ctx.createRadialGradient(1470,180,0,1470,180,460);
  halo.addColorStop(0,'#ffffff99');
  halo.addColorStop(1,'#ffffff00');
  ctx.fillStyle = halo;
  ctx.fillRect(0,0,W,H);
  ctx.fillStyle = '#fafafa';
  ctx.beginPath();
  ctx.arc(1470,176,83,0,2*Math.PI);
  ctx.fill();
  for (let band = 0; band < 34; band++) {
    const x = random()*W, y = 70 + random()*270;
    ctx.fillStyle = '#ffffff0b';
    for(let j = 0; j < 16; j++) {
      ctx.beginPath();
      ctx.ellipse(x + (random()-.5)*230,y + (random()-.5)*20,random()*178,random()*6,0,0,2*Math.PI);
      ctx.fill();
    }
  }

  // Fractal ridgelines separated by progressively darker layers of atmospheric perspective.
  function ridge(knots, roughness) {
    const points = [];
    function subdivide([x,y],[x2,y2]) {
      if(x2-x < 2) {
        points.push([x,y]);
        return;
      }
      const peak = [(x+x2)/2,(y+y2)/2 + (random()-.5)*roughness*(x2-x)**.81];
      subdivide([x,y],peak);
      subdivide(peak,[x2,y2]);
    }
    knots.slice(1).forEach((k,i)=>subdivide(knots[i],k));
    points.push(knots.at(-1));
    return points;
  }
  function mountain(knots,top,bottom,snow=false) {
    const edge = ridge(knots,.88);
    shape(ctx,shade(ctx,0,190,0,560,[top,bottom]),[...edge,[W,H],[0,H]]);
    if(!snow) return;
    let previous = edge[0];
    for(let i = 7; i < edge.length; i+=7) {
      const [x,y] = edge[i];
      if(y<340 && y-previous[1]>0) {
        const size = (360-y)*(.18+random());
        shape(ctx,'#ffffff75',[previous,[x,y],[x+size*.65,y+size*.7],[x+3,y+9],[x+size*.5,y+size]]);
      }
      previous=[x,y];
    }
  }
  mountain([[0,210],[200,87],[570,235],[752,200],[935,325],[1140,241],[1310,365],[1520,280],[1800,135]],132,238);
  mountain([[0,310],[320,180],[620,311],[811,277],[942,340],[1084,209],[1260,390],[1600,213],[1720,282],[1800,251]],102,225,true);
  mountain([[0,166],[370,307],[506,384],[737,338],[970,428],[1130,356],[1300,425],[1530,359],[1800,270]],48,185);
  mountain([[0,246],[270,361],[567,420],[801,462],[927,505],[1180,461],[1470,410],[1800,311]],26,142);
  ctx.fillStyle=shade(ctx,0,510,0,H,[217,154,90]);
  ctx.fillRect(0,510,W,210);
  for(let i=0;i<3000;i++) {
    ctx.fillStyle=random()>.4?'#ffffff33':'#00000020';
    ctx.fillRect(random()*W,510+random()*210,random()*64,1+random());
  }
  function pine(x,y,h,color) {
    ctx.fillStyle=color;
    ctx.fillRect(x-h*.018,y-h,h*.036,h*1.1);
    for(let i=1;i<=9;i++){
      const span=h*(.03+.015*i)*(.68+random()*.5);
      const baseY=y-h*(1-i*.096);
      shape(ctx,color,[[x-span,baseY],[x,baseY-h*.24],[x+span,baseY],[x,baseY-.04*h]]);
    }
  }
  function bank(knots,color,scale) {
    const edge=ridge(knots,.53);
    const bottom = Math.max(knots[0][1],knots.at(-1)[1]);
    shape(ctx,gray(color),[...edge,[knots.at(-1)[0],bottom],[knots[0][0],bottom]]);
    edge.forEach(([x,y],idx)=>{
      if(idx%2===0 && x>0 && x<W) pine(x,y,scale*(.15+random()**2),gray(color));
    });
  }
  bank([[0,290],[960,520]],73,17);
  bank([[1160,546],[1430,477],[1800,364]],61,28);
  bank([[0,375],[735,578]],48,60);
  bank([[1350,639],[1800,422]],36,77);
  bank([[0,488],[512,635],[912,733]],21,114);
  bank([[1190,730],[1800,610]],15,100);
  for(let i=0;i<44;i++) pine(random()*490,720,110+random()*410,'#111');
  for(let i=0;i<11;i++) pine(1580+random()*235,750,85+random()*225,'#101010');
  for(let i=0;i<9;i++) {
    const x=814+random()*250,y=85+random()*94,s=2+random()*6;
    ctx.beginPath();
    ctx.moveTo(x-s*1.5,y-s*.6);
    ctx.quadraticCurveTo(x-s*.4,y-s*.54,x,y);
    ctx.quadraticCurveTo(x+s*.55,y-s*.6,x+s*1.5,y-s*.7);
    ctx.strokeStyle='#252525'; ctx.lineWidth=1.7; ctx.stroke();
  }

  function balloon(g,[x,y,s]) {
    g.save(); g.translate(x*W,y*H); g.scale(s,s);
    g.fillStyle='#333';g.fillRect(-17,-152,34,12);
    // Curved panels join the crown at the top and taper toward the basket.
    function edge(t,reverse) {
      if(reverse) {
        g.bezierCurveTo(61*t,106,151*t,53,151*t,-35);
        g.bezierCurveTo(151*t,-114,85*t,-151,0,-151);
      } else {
        g.bezierCurveTo(85*t,-151,151*t,-114,151*t,-35);
        g.bezierCurveTo(151*t,53,61*t,106,37*t,165);
      }
    }
    const seams=[-1,-.93,-.74,-.46,-.12,.23,.56,.81,.955,1];
    for(let i=0;i<seams.length-1;i++) {
      g.beginPath();
      g.moveTo(0,-151);
      edge(seams[i],false);
      g.lineTo(37*seams[i+1],165);
      edge(seams[i+1],true);
      g.fillStyle=shade(g,-94,100,40,-165,i%2?[116,157,207,244,255]:[16,25,34,47,75]);
      g.fill();
      g.strokeStyle='#181818';g.lineWidth=1.6;g.stroke();
    }
    g.beginPath();g.moveTo(0,-151);edge(-1,false);g.lineTo(37,165);edge(1,true);g.closePath();
    g.save();g.clip();
    const shadow=g.createRadialGradient(95,-58,15,37,-42,205);
    shadow.addColorStop(0,'#ffffff16');shadow.addColorStop(.55,'#00000000');shadow.addColorStop(1,'#0000009a');
    g.fillStyle=shadow;g.fillRect(-170,-180,340,360);
    for(let n=0;n<20;n++) {
      const cy=-139+16*n;
      g.beginPath();g.moveTo(-160,cy);g.quadraticCurveTo(0,cy+26,160,cy);
      g.strokeStyle='#00000022';g.lineWidth=1;g.stroke();
    }
    g.restore();
    g.fillStyle='#1a1a1a';g.fillRect(-37,160,74,8);
    for(let t of [-1,-.55,.55,1]){
      g.beginPath();g.moveTo(t*34,166);g.lineTo(t*14,203);g.strokeStyle='#171717';g.lineWidth=2;g.stroke();
    }
    g.fillRect(-12,190,5,11);g.fillRect(6,192,5,10);
    g.fillRect(-16,199,32,5);
    shape(g,'#242424',[[-14,204],[14,204],[11,220],[-11,220]]);
    g.restore();
  }

  const shots=positions.map(position=>{
    const still=makeCanvas();
    const g=still.getContext('2d');
    g.drawImage(base,0,0);
    balloon(g,position);
    const pixels=g.getImageData(0,0,W,H);
    const data=pixels.data;
    for(let i=0;i<data.length;i+=4) {
      const n=data[i]+(random()+random()-1)*21;
      data[i]=data[i+1]=data[i+2]=n;
    }
    g.putImageData(pixels,0,0);
    return still;
  });
  function draw(canvas,index,zoom=1) {
    const source=shots[index];
    const w=Math.min(W,H*canvas.width/canvas.height)/zoom;
    const h=w*canvas.height/canvas.width;
    const x=Math.min(W-w,Math.max(0,W*positions[index][0]-w/2));
    const y=Math.min(H-h,Math.max(0,H*positions[index][1]-h*.43));
    const g=canvas.getContext('2d');
    g.imageSmoothingQuality='high';
    g.drawImage(source,x,y,w,h,0,0,canvas.width,canvas.height);
  }
  draw(document.getElementById('cover'),1);
  for(const canvas of document.querySelectorAll('[data-shot]')) draw(canvas,Number(canvas.dataset.shot));
  return {draw};
})();
