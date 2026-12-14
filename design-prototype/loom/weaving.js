// Схема вышивки. Единица координат соответствует одной петле.
(() => {
  const canvas = document.querySelector('#tapestry');
  const ctx = canvas.getContext('2d');
  const w = 125, h = 168, scale = 10;
  const ink = '#1b3455', deep = '#142b4b', blue = '#32618a', mint = '#96d7bf',
    jade = '#36aa9b', gold = '#ffbf52', yellow = '#ffe197', red = '#f25945',
    cherry = '#ae3344', cream = '#fff2d2', pink = '#ff9a77';
  const cells = Array.from({length: h}, () => Array(w).fill(ink));
  function point(x, y, color) {
    if (cells[y] && x >= 0 && x < w) cells[y][x] = color;
  }
  function rect(x, y, width, height, color) {
    for (let j = y; j < y + height; j++)
      for (let i = x; i < x + width; i++) point(i, j, color);
  }
  function band(y, height, color) {
    rect(0, y, w, height, color);
  }
  function poly(color, ...coords) {
    ctx.beginPath();
    for (let i = 0; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i+1]);
    ctx.closePath();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (ctx.isPointInPath(x + .5, y + .5)) point(x, y, color);
  }
  function dot(x, y, radius, color) {
    for (let i = -radius; i <= radius; i++)
      for (let j = -radius; j <= radius; j++)
        if (i*i + j*j <= radius*radius) point(x+i,y+j,color);
  }
  function lozenge(x,y,n,color) {
    for(let i=-n; i<=n; i++)
      rect(x-n+Math.abs(i),y+i,2*(n-Math.abs(i))+1,1,color);
  }
  function star(x,y,n,color) {
    lozenge(x,y,Math.ceil(n*.6),color);
    rect(x,y-n,1,2*n+1,color);
    rect(x-n,y,2*n+1,1,color);
  }
  function bloom(x, y, size, petals, center) {
    for (let i=0; i<8; i++){
      const a = i*Math.PI/4;
      lozenge(x+Math.round(size*.65*Math.cos(a)),y+Math.round(size*.65*Math.sin(a)), Math.round(size*.35), petals);
    }
    dot(x,y,Math.round(size*.5),petals);
    dot(x,y,Math.round(size*.38),ink);
    lozenge(x,y,Math.round(size*.22),center);
  }
  // Верхняя кайма и основа
  band(0,h,deep);
  rect(3,0,w-6,h,ink);
  [0,2,18,20,114,116,162,164].forEach(y => band(y,1,gold));
  [1,19,115,163].forEach(y => band(y,1,red));
  for (let x = 2; x < w; x+=20) {
    lozenge(x,10,7,red);
    lozenge(x,10,4,ink);
    lozenge(x,10,2,cream);
    star(x+10,10,5,mint);
    lozenge(x+10,10,1,gold);
  }
  // Цветы и побеги по краям
  function branch(x,y,dx,dy,length,color) {
    for(let i=0;i<length;i++) rect(x+dx*i,y+dy*i,2,2,color);
  }
  function leaf(x,y,d,c) {
    poly(c,x,y, x+9*d,y-9, x+9*d,y-15, x+4*d,y-14, x,y-10);
  }
  function sprig(x,y,dy,size,c) {
    rect(x,y,2,dy,jade);
    for(let i=y+dy-2; i>=y+size+8; i-=15){
      leaf(x+1,i,1,mint);
      leaf(x+1,i-4,-1,jade);
    }
    bloom(x+1,y,size,c,cream);
  }
  sprig(18,47,53,10,red);
  sprig(103,71,30,10,gold);
  sprig(43,35,30,8,gold);
  branch(86,101,1,-1,12,mint);
  branch(19,101,1,-1,7,mint);
  rect(9,101,107,2,mint);
  for(let i=14;i<118;i+=12) lozenge(i,108,2,i%24===2?gold:red);
  [[27,30,4],[9,31,2],[61,27,3],[94,33,5],[113,53,4],[34,55,3],[58,91,4],[89,87,3],[31,68,2],[8,94,2],[112,28,2]].forEach(([x,y,n]) => star(x,y,n,cream));
  // Хвост и лапы
  poly(red,53,64,64,76,39,101,22,101);
  poly(gold,47,74,40,94,32,99,27,99);
  poly(cherry,56,77,47,99,38,99);
  for(const x of [65,77]){
    rect(x,85,2,16,gold);
    rect(x,99,7,2,gold);
  }
  // Птица
  poly(cherry,30,61,54,61,65,50,86,54,86,75,79,87,71,92,60,92,49,85);
  poly(red,35,59,53,59,65,47,65,43,73,35,81,35,89,43,89,63,86,74,78,84,71,88,61,88,53,83);
  poly(pink,65,45,67,39,74,34,81,34,88,41,84,39,75,39);
  poly(gold,89,45,100,50,89,53);
  poly(cream,88,54,89,55,89,65,86,75,78,84,71,87,63,87,74,76,79,61);
  dot(81,46,4,cream);
  dot(81,46,2,deep);
  point(82,45,cream);
  poly(red,70,40,62,39,57,34,64,34);
  poly(gold,74,38,66,30,71,30,75,36);
  // Перья
  poly(gold,29,60,44,60,54,55,64,55,72,61,74,68,70,76,61,82,51,82,41,75);
  poly(cream,30,60,46,60,54,56,63,56,69,60,55,60,43,66,34,66);
  poly(jade,36,65,47,65,56,60,63,60,69,64,69,71,62,78,52,78,44,73);
  poly(ink,39,67,48,67,55,64,62,64,65,67,65,70,59,75,52,75);
  for (const x of [49,54,59]) lozenge(x,69,1,mint);
  [67,72,77].forEach((y,i) => lozenge(83-i*2,y,1,red));
  // Три ряда из примера с циклом
  for(let i=0; i<3; i++){
    const y = 125+14*i;
    for(let x=14; x<w; x+=24) {
      if(i===1){
        star(x,y,6,cream);
        lozenge(x,y,2,yellow);
      } else {
        lozenge(x,y,6,red);
        lozenge(x,y,3,gold);
      }
      if(x<110) lozenge(x+12,y,1,jade);
    }
  }
  // Объём нитей, неровные края и бахрома
  let seed = 317;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  canvas.width = w*scale;
  canvas.height = (h+14)*scale;
  ctx.scale(scale,scale);
  ctx.fillStyle = deep;
  ctx.fillRect(0,0,w,h);
  ctx.lineCap = 'round';
  function thread(x1,y1,x2,y2,width,color) {
    ctx.beginPath();
    ctx.lineWidth=width;
    ctx.strokeStyle=color;
    ctx.moveTo(x1,y1);
    ctx.lineTo(x2,y2);
    ctx.stroke();
  }
  cells.forEach((row,y) => row.forEach((c,x)=>{
    const offset = random()*.13;
    ctx.fillStyle=c;
    ctx.fillRect(x,y,1,1);
    for (const d of [0,1]){
      const x1=x+d, x2=x+1-d;
      thread(x1,y+.12,x+.5,y+1,.21,'rgba(5,10,28,.25)');
      thread(x1,y+.02,x+.5,y+.88,.42,c);
      thread(x1,y+.02,x+.5,y+.88,.14,'rgba(255,248,231,'+(offset+.06)+')');
    }
    ctx.fillStyle='rgba(0,0,0,'+random()*.11+')';
    ctx.fillRect(x,y,.96,1);
  }));
  for (let i=2; i<125; i+=5) {
    const end=h+9+random()*2, drift=random()*2-1;
    for(let j=0;j<16;j++){
      const x=i-1.6+j*.2;
      const c=['#b18c62','#f1d5a4','#fff1cf','#dbc99e'][j%4];
      thread(x,h-.5,i,h+2,.4,c);
      thread(i,h+2,x+drift,end+random()*2,.28,c);
    }
    thread(i-.75,h+2,i+.75,h+2,.7,gold);
    thread(i-.75,h+2.8,i+.75,h+2.8,.7,red);
  }
})();
