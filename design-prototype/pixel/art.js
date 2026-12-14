// Сетка у всех предметов одна и та же в пейзаже, оглавлении и рюкзаке.
const ink = '#282345';
const sprites = {
  fox: [
    '..##........##..',
    '..#o#......#o#..',
    '..#ro######ro#..',
    '..#roooyyyooo#..',
    '..#oooyyyyooo#..',
    '.#ooooyyyooooo#.',
    '.#ooo#ooooo#oo#.',
    '.#yww#owwwo#ww#.',
    '..#wwww##wwww#..',
    '...##wwwwww##...',
    '....#bbcccc#....',
    '.##.#bbbbbcb#...',
    '#ww#o#www#oo#...',
    '#oyo#o#ww#oo#...',
    '.#ro#r####rr#...',
    '..##########....',
  ],
  berry: [
    '........#....',
    '...####.##...',
    '...#ggg#b#...',
    '....##lg#....',
    '...###b###...',
    '..#rrr#rrr#..',
    '.#rwwrywyrs#.',
    '.#rwrrrorrs#.',
    '.#rrrryrors#.',
    '..#srrrrrs#..',
    '...#ssrss#...',
    '....#####....',
    '.............',
  ],
  gem: [
    '.............',
    '....#####....',
    '...#wwccc#...',
    '..#wcclcbb#..',
    '.#wccwwcbbb#.',
    '.#ccbbbbaaa#.',
    '..#bcbbcaa#..',
    '...#bcbaa#...',
    '....#bba#....',
    '.....#a#.....',
    '......#......',
    '.............',
    '.............',
  ],
  key: [
    '.............',
    '.......####..',
    '......#wyyf#.',
    '.....#wy##y#.',
    '.....#yy##f#.',
    '.....#fyyo#..',
    '....#wy###...',
    '...#wy#......',
    '..#wyff#.....',
    '.#wy#o#......',
    '.#yfo#.......',
    '..###........',
    '.............',
  ],
  lock: [
    '....#####....',
    '...#wwwpp#...',
    '..#wp###pp#..',
    '..#wp#.#pp#..',
    '..#wp#.#pp#..',
    '.###########.',
    '.#wyyfffffo#.',
    '.#wyff#fffo#.',
    '.#wff###ffo#.',
    '.#fffo#fffo#.',
    '.#ooooooooo#.',
    '.###########.',
    '.............',
  ],
  chest: [
    '.............',
    '..#########..',
    '.#yyoooorry#.',
    '#fyowoooooyf#',
    '#fyorrrrrryf#',
    '#############',
    '#yyynyyyoyyy#',
    '#fooyy#yyrof#',
    '#yrooyyyrrrf#',
    '#yrrrrrrssrf#',
    '#############',
    '.............',
    '.............',
  ],
  flag: [
    '..##.........',
    '..#p#####....',
    '..#p#yrr###..',
    '..#p#rrrrrr#.',
    '..#p#srrr##..',
    '..#p#sr##....',
    '..#p###......',
    '..#p#........',
    '..#p#........',
    '..#p#........',
    '..#p#........',
    '..###........',
    '.............',
  ],
};
const dyes = {'#': ink, w:'#fffef1', p:'#9687bb', n:'#996957', y:'#ffec78', f:'#ffbe42',
  o:'#fc8339', r:'#f5454e', s:'#af2547', b:'#269bdb', c:'#61f8ff', a:'#5a49b3',
  g:'#359453', l:'#a3e74a'};

function stamp(ctx, name, x=0, y=0) {
  sprites[name].forEach((row, i) => [...row].forEach((point, j) => {
    if (point === '.') return;
    ctx.fillStyle = dyes[point];
    ctx.fillRect(x+j, y+i, 1, 1);
  }));
}
document.querySelectorAll('[data-sprite]').forEach(canvas => {
  canvas.width = canvas.height = sprites[canvas.dataset.sprite].length;
  stamp(canvas.getContext('2d'), canvas.dataset.sprite);
});

// Пейзаж строится из плоских слоёв. Один seed сохраняет тропу при смене темы.
function landscape(canvas, step = -1) {
  const ctx = canvas.getContext('2d');
  const night = document.documentElement.dataset.theme === 'dark';
  const tone = (day, evening) => night ? evening : day;
  let seed = 451;
  function rand(n) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor(n * seed / 2147483647);
  }
  const block = (x,y,w,h,color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.floor(x), Math.floor(y), w, h);
  };
  function disc(x,y,r,color) {
    for (let i=-r; i<=r; i++) {
      const a = Math.round(Math.sqrt(r*r-i*i));
      block(x-a,y+i,2*a+1,1,color);
    }
  }
  const sky = night ? ['#252052','#3f3477','#514293','#7557ac','#b47bca'] :
    ['#68bffd','#80cffe','#98ddfe','#b8e9ff','#e8faff'];
  sky.forEach((c,i) => block(0,i*9,256,10,c));
  disc(153,15,10,tone('#fff2ab','#fff5c4'));
  if (night) disc(149,12,9,sky[1]);
  for (let i=0;i<55;i++) {
    const x=rand(256),y=rand(36);
    block(x,y,night?1:4,1,night?'#ffefc1':'#ffffff50');
  }
  function cloud(x,y,sz) {
    const c = tone('#fffef1','#8974be');
    for(let i=0;i<sz;i++) {
      const r = rand(6)+2;
      disc(x+i*5,y+1-r,r,c);
    }
    block(x-9,y,sz*5+10,2,c);
    block(x+1,y+3,sz*5,1,tone('#fffef1','#64529a'));
  }
  cloud(43,18,8); cloud(95,10,4); cloud(124,24,5); cloud(179,18,6);
  // Два плана гор, снег и отражения в озере.
  for (let x=0;x<256;x++) {
    const h = Math.round(Math.sin(x/31)*4+Math.cos(x/8)*5+Math.sin(x/4)+rand(2))+27;
    block(x,h,1,32,tone('#94b9e9','#7265b3'));
    if (h<25) block(x,h,1,25-h+rand(3),tone('#e3efff','#b598d2'));
    const d = 35+Math.round(Math.sin(x/15)*6+Math.sin(x/5)*3)+rand(2);
    block(x,d,1,20,tone('#718fcd','#534f92'));
    if (Math.cos(x/11)>.5) block(x,d,1,8,tone('#849dda','#5e5899'));
  }
  block(0,43,256,14,tone('#67d3e1','#527bb6'));
  for(let i=0;i<55;i++) block(88+rand(90),43+rand(11),2+rand(8),1,tone('#bcf4ef','#8faedb'));
  function tower(x,y) {
    block(x,y,8,19,'#625291'); block(x,y,5,19,tone('#fee1bb','#ab8db6'));
    for(let i=0;i<6;i++) block(x-2+i,y-i*2,12-i*2,2,tone('#b34975','#73407a'));
    block(x+2,y+4,2,3,tone('#515692','#ffed8b'));
    block(x+3,y-15,1,5,'#783971');block(x+4,y-15,6,3,'#ff6048');
  }
  tower(182,24);tower(173,30);tower(191,29);
  function pine(x,y,h,c,l) {
    block(x-1,y-h,2,h,c);
    for(let i=0;i<h-3;i++) {
      const w=Math.floor((i%Math.ceil(h/3))*.55+i*.2);
      block(x-w,y-h+i,w*2+1,1,c);
      block(x-w,y-h+i,w+1,1,l);
    }
  }
  for(let i=0;i<60;i++) {
    const x=rand(256);
    if(x>96 && x<169) continue;
    const base=42+rand(8);
    pine(x,base,6+rand(11),tone('#407995','#35356e'),tone('#4e9fa7','#49538e'));
    block(x-4,base-4,10,9,tone('#356584','#3c396a'));
  }
  for(const x of [83,211,198,56,38,232,12]) {
    pine(x,54,22+rand(22),tone('#30506a','#202245'),tone('#318482','#343969'));
  }
  const leaf=night ? ['#161d3d','#222d51','#314471','#426086','#699094'] :
    ['#293854','#24615e','#359769','#76c644','#badc54'];
  function bush(x,y,r) {
    disc(x,y,r,leaf[1]);disc(x,y-2,r-1,leaf[2]);
    for(let i=0;i<r*2;i++) {
      const dx=rand(r*2)-r;
      block(x+dx,y-Math.round(Math.sqrt(r*r-dx*dx))+rand(4)-2,3,2,leaf[3+rand(2)]);
    }
  }
  for(let i=0;i<26;i++) bush(i*10,56+rand(5),5+rand(5));
  block(0,56,256,22,leaf[3]);
  for(let i=0;i<145;i++) block(rand(256),56+rand(18),1+rand(6),1,leaf[2+rand(3)]);
  // У опушки меняется и высота кроны, и фактура ствола.
  for(const x of [8,29,242,227]) {
    block(x-6,0,13,59,leaf[0]);block(x-4,0,6,59,tone('#624258','#352448'));
    for(let i=0;i<14;i++) block(x-3+rand(8),rand(58),1+rand(2),2+rand(7),leaf[0]);
  }
  for(let i=0;i<33;i++) {
    const x=rand(256), h=Math.max(0,61-Math.min(x,255-x));
    if (h>0) bush(x,rand(Math.ceil(h*.55))-8,8+rand(13));
    else if(x<90||x>192) bush(x,-10,8+rand(10));
  }
  for(let i=0;i<12;i++) bush(i%2?rand(47):210+rand(46),58,5+rand(8));
  for(let x=0;x<256;x++) {
    const y=61+Math.round(Math.cos(x/13));
    block(x,y+rand(2),1,7,tone('#ffd683','#b78884'));
    block(x,y+5+rand(2),1,2,tone('#de9b61','#825f7c'));
  }
  for(let i=0;i<60;i++) block(rand(256),63+rand(4),rand(4)+1,1,tone('#eeb066','#936271'));
  for(let x=0;x<256;x+=3+rand(6)) {
    const h=rand(7);
    disc(x,77-h,4+rand(4),leaf[1]); block(x,70-h,2,4,leaf[2]);
    if(rand(3)===0) {
      const c=rand(2)?'#fb7462':'#fff9cd';
      block(x-1,69-h,3,1,c);block(x,68-h,1,3,c);block(x,69-h,1,1,'#ffc43e');
    }
  }
  const locations=[56,102,148,194];
  const x=locations[Math.max(0,step)];
  block(x-2,63,20,2,'#46325a80');
  stamp(ctx,'fox',x,48);
  ['berry','gem','key'].forEach((item,i)=>{
    const place=locations[i+1];
    if(step>i) return;
    block(place,63,13,1,'#53304670');
    stamp(ctx,item,place,46);
    block(place+13,44,1,5,'#fffbd2'); block(place+12,46,3,1,'#fffbd2');
  });
}
