/* A small orthographic port. x runs along the quay, y towards the ship, z up.
   Groups follow the same depth order as the illustrated scene. */
const port = (() => {
  const point = (x, y, z = 0) => [270 + x - y, 228 + .47 * (x + y) - z];
  const group = (content, attrs = "") => '<g ' + attrs + '>' + content + '</g>';
  const repeat = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join("");
  const poly = (points, fill, extra="") =>
    '<polygon points="' + points.map(p => point(...p).join(",")).join(" ") +
      '" fill="' + fill + '" stroke="' + fill + '" stroke-width=".65" ' + extra + '/>';
  const line = (a,b,color,width=2) =>
    '<path d="M' + point(...a) + 'L' + point(...b) + '" stroke="' + color +
    '" stroke-width="' + width + '" fill="none" stroke-linecap="round"/>';
  const disc = (x,y,z,r,fill,attrs="") => {
    const [u,v] = point(x,y,z);
    return '<ellipse cx="'+u+'" cy="'+v+'" rx="'+r+'" ry="'+r*.405+'" fill="'+fill+'" '+attrs+'/>';
  };
  const tube = (x,y,z,r,h,top,side) => {
    const [u,v] = point(x,y,z);
    return disc(x,y,z,r,side) + '<rect x="'+(u-r)+'" y="'+(v-h)+'" width="'+(2*r)+'" height="'+h+'" fill="'+side+'"/>' +
      disc(x,y,z+h,r,top);
  };
  const box = (x,y,z,w,d,h,[top,left,right]) => {
    const a=x+w, b=y+d, t=z+h;
    return poly([[x,b,z],[a,b,z],[a,b,t],[x,b,t]],left) +
      poly([[a,b,z],[a,y,z],[a,y,t],[a,b,t]],right) +
      poly([[x,y,t],[x,b,t],[a,b,t],[a,y,t]],top);
  };
  const plane = (x,y,z,w,d,fill) => poly([[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]],fill);
  const navy = ["#52708c","#234365","#122e50"];
  const steel = ["#edfaff","#aec8da","#7296b4"];
  const white = ["#ffffff","#e9f4fc","#b7d1dd"];
  const red = ["#ff9066","#e94832","#b72429"];
  const gold = ["#ffe177","#ffb21a","#df7700"];
  const glass = ["#64ddeb","#225170","#113452"];
  const black = ["#375473","#102d48","#081c37"];
  const paper = "#fffce9";
  const foam = "#daffff";
  const shade = "#10447138";
  const yellow = "#ffd241";
  const defs = '<defs>' +
    '<filter id="mist" x="-70%" y="-70%" width="240%" height="240%"><feGaussianBlur stdDeviation="14"/></filter>' +
    '<linearGradient id="round"><stop stop-color="#fff"/><stop offset=".6" stop-color="#ecf7ff"/><stop offset="1" stop-color="#819fbd"/></linearGradient>' +
    '<linearGradient id="round-red"><stop stop-color="#ff7547"/><stop offset=".6" stop-color="#ee483a"/><stop offset="1" stop-color="#a91b25"/></linearGradient>' +
    '<linearGradient id="round-gold"><stop stop-color="#ffe65a"/><stop offset=".6" stop-color="#ffac09"/><stop offset="1" stop-color="#ce5c03"/></linearGradient></defs>';
  const ripples = (x,y,r) => repeat(3,i => disc(x,y,0,r+i*10,"none",'stroke="'+foam+'" opacity="'+(.8-i*.24)+'" stroke-width="2.2" stroke-dasharray="28 6 74 7"'));
  const marker = (x,y) => ripples(x,y,23) + disc(x,y,-7,14,shade) +
    tube(x,y,0,15,7,red[0],"url(#round-red)") + tube(x,y,7,8,11,paper,"url(#round)") +
    tube(x,y,18,8,8,red[0],"url(#round-red)") + tube(x,y,26,2,16,paper,navy[1]) +
    tube(x,y,42,5,4,yellow,red[1]);
  const bird = (x,y,s) => '<path d="M-17 -4 Q-5 -6 0 3 Q6 -7 16 -6" transform="translate('+x+' '+y+') scale('+s+')" stroke="var(--bird)" fill="none" stroke-width="3.8" stroke-linecap="round"/>';
  function water() {
    return group(
      repeat(76, i => {
        const x = i*317%886-75, y=i*67%608+68;
        const len = 6+i*7%24;
        return '<path d="M'+x+' '+y+'l'+len+' '+len*.42+'" stroke="'+(i%3 ? foam : "#137e9c")+
          '" stroke-width="'+(2+i%3)+'" opacity="'+(i%3 ? .56 : .16)+'" stroke-linecap="round"/>';
      }) + ripples(38,86,105) + ripples(311,76,174) + marker(-135,95) + marker(523,168) +
      bird(67,125,.92)+bird(113,96,1.24)+bird(143,119,.65)+bird(623,206,.9)+bird(656,180,.7));
  }
  function lighthouse(x,y) {
    const ring = (z,h,r,top,left) => tube(x,y,z,r,h,top,left);
    return disc(x+8,y+2,42,45,shade)+ring(42,8,38,steel[0],navy[1])+
      repeat(4,i=>ring(50+i*22,22,28-i*1.5,paper,i%2?"url(#round-red)":"url(#round)"))+
      line([x,y+17,50],[x,y+17,70],navy[2],11)+line([x,y+16,102],[x,y+16,108],navy[2],6)+
      ring(138,6,34,steel[0],navy[2])+ring(144,4,21,navy[1],navy[2])+ring(148,24,18,yellow,"url(#round-gold)")+
      repeat(8,i=>{
        const dx = Math.sin(i*Math.PI/4), dy = Math.cos(i*Math.PI/4);
        return line([x+dx*22,y+dy*22,144],[x+dx*22,y+dy*22,157],navy[1],2)+
          line([x+dx*13,y+dy*13,148],[x+dx*13,y+dy*13,172],navy[1],2);
      }) + disc(x,y,157,32,"none",'stroke="'+navy[1]+'" stroke-width="2.2"')+
      ring(172,6,23,red[0],"url(#round-red)")+ring(178,6,16,red[0],"url(#round-red)")+
      ring(184,5,9,red[0],"url(#round-red)")+ring(189,20,1.6,navy[2],navy[2])+
      poly([[x,y,211],[x-22,y,203],[x,y,198]],red[1]);
  }
  function quay() {
    return group(plane(-3,-9,-10,430,192,shade),'filter="url(#mist)"')+
      box(0,0,0,425,166,12,navy) + box(0,0,12,425,166,25,steel) +
      box(-2,-2,37,429,170,5,white) + plane(3,3,42,419,160,"#b3c4cc")+
      repeat(10,i=>line([3+i*42,4,42],[3+i*42,160,42],"#9aaebe",1.5))+
      repeat(4,i=>line([4,5+i*40,42],[422,5+i*40,42],"#9aaebe",1.5))+
      repeat(17,i=>box(i*25,164,34,25,5,8,i%2?navy:gold))+
      repeat(7,i=>box(423,i*24,34,5,24,8,i%2?navy:gold))+
      repeat(7,i=>box(2+i*67,166,5,12,5,27,black))+
      repeat(3,i=>box(425,i*58+12,5,6,13,27,black))+
      repeat(2,i=>box(120,18+i*50,42,300,4,3,navy))+
      repeat(16,i=>plane(13+i*26,92,42,13,3,paper))+
      repeat(4,i=>disc(26+i*126,155,42,11,shade)+tube(26+i*126,155,42,6,10,navy[0],navy[2])+tube(26+i*126,155,52,9,4,navy[0],navy[1]))+
      lighthouse(18,92)+
      box(50,83,42,28,22,23,["#ffde99","#dea564","#b8733a"])+
      box(82,83,42,28,22,23,["#ffde99","#dea564","#b8733a"])+
      box(68,83,65,28,22,23,["#ffde99","#dea564","#b8733a"])+
      repeat(3,i=>line([51+i*16,106,i===1?67:44],[76+i*16,106,i===1?86:63],"#f9ce84",3));
  }
  function crane(x) {
    const strut = (a,b) => line(a,b,"#ae5805",8)+line(a,b,"#ffbf12",5);
    const tower = [x,42,314];
    const beams = (y) =>
      repeat(4,i=>strut([x-15,y,74+i*34],[x+15,y,108+i*34])+strut([x+15,y,74+i*34],[x-15,y,108+i*34]))+
      box(x-21,y-3,67,8,7,152,gold)+box(x+13,y-3,67,8,7,152,gold);
    return plane(x-44,12,43,94,65,shade)+
      repeat(2,i=>box(x-35,13+i*50,44,70,13,11,navy))+
      box(x-31,11,55,62,65,14,gold)+
      beams(26)+beams(59)+
      box(x-25,12,210,50,61,10,navy)+
      tube(x,43,220,29,12,navy[1],navy[2])+
      box(x-25,13,232,50,60,12,gold)+
      box(x-20,-45,199,40,39,42,steel)+
      repeat(3,i=>box(x-21,-46,204+i*11,42,41,3,navy))+
      strut([x,4,258],tower)+strut([x,77,258],tower)+
      line(tower,[x,268,258],navy[1],3)+line(tower,[x,170,258],navy[1],3)+
      line(tower,[x,-51,258],navy[1],3)+
      tube(x,42,312,6,7,red[0],red[1])+
      box(x-12,-55,237,24,340,7,gold)+
      repeat(12,i=>strut([x+10,-55+i*28,242],[x+10,-41+i*28,264])+strut([x+10,-41+i*28,264],[x+10,-27+i*28,242]))+
      box(x-12,-55,262,24,340,5,gold)+
      box(x-14,263,234,28,22,29,gold)+
      repeat(3,i=>line([x-13+i*8,285,237],[x-6+i*8,285,258],navy[2],4))+
      box(x-20,78,194,40,36,44,gold)+
      box(x-21,77,207,42,38,23,glass)+
      line([x-6,115,228],[x-6,115,209],steel[1],2)+
      line([x+21,94,228],[x+21,94,209],steel[1],2)+
      box(x-23,75,230,46,42,5,white);
  }
  function lift(x,y,z) {
    return box(x-13,y-12,229,26,24,10,navy)+
      repeat(2,i=>line([x-8+i*16,y,230],[x-6+i*12,y,z+19],navy[2],2.7))+
      box(x-8,y-8,z+16,16,16,10,gold)+
      repeat(2,i=>line([x,y,z+16],[x-28+i*56,y,z],navy[2],3))+
      box(x-36,y-6,z,72,12,4,navy);
  }
  const paints = [
    ["#ff9a62","#f45031","#bd2f27","#ff6843"],
    ["#59eedc","#0bb5a7","#027c87","#2adac2"],
    ["#9a9dff","#6160df","#453dae","#7d7afa"]
  ];
  function cargo(index,x,y,z) {
    const colors = paints[index];
    const a=x-40, b=y-28;
    const [u,v] = point(x,b+56,z+9);
    return box(a,b,z,80,56,47,colors)+
      repeat(10,i=>line([a+4+i*8,b+56,z+4],[a+4+i*8,b+56,z+43],colors[3],2.7)+
        line([a+4+i*8,b+3,z+47],[a+4+i*8,b+53,z+47],"#ffffff62",2.6))+
      repeat(2,i=> {
        const t = b+4+i*26;
        return box(a+80,t,z+4,1,23,39,[colors[0],colors[3],colors[1]])+
          repeat(2,k=>line([a+82,t+5+13*k,z+5],[a+82,t+5+13*k,z+41],colors[2],3));
      })+
      '<text x="'+u+'" y="'+v+'" transform="matrix(1 .47 0 1 0 '+(-u*.47)+')" font-family="Segoe UI, sans-serif" font-size="42" font-weight="900" fill="'+paper+'" text-anchor="middle">'+(index+1)+'</text>';
  }
  function ship() {
    const rim = [[46,187],[424,187],[486,214],[518,242],[486,270],[424,297],[46,297],[32,279],[32,205]];
    const hull = (h,t,colors) =>
      rim.slice(0,-1).map(([x,y],i)=>{
        const [a,b]=rim[i+1];
        return poly([[x,y,h],[a,b,h],[a,b,t],[x,y,t]],colors[i<4?2:i===4||i===6?0:1]);
      }).join("") + poly(rim.map(([x,y])=>[x,y,t]),colors[0]);
    return group(poly(rim.map(([x,y])=>[x+6,y,-12]),"#003e5c7a"),'filter="url(#mist)"')+
      line([35,306,0],[427,306,0],foam,4)+line([430,306,0],[488,278,0],foam,4)+line([492,277,0],[526,242,0],foam,3)+
      line([133,318,0],[248,318,0],foam,3)+line([275,320,0],[325,320,0],foam,4)+
      hull(0,12,red)+hull(12,45,navy)+hull(45,50,white)+
      poly(rim.map(([x,y])=>[x,y,51]),"#627e94")+
      repeat(3,i=>plane(142+i*96,207,52,86,72,navy[2]))+
      repeat(7,i=>line([62+i*11,297,33],[62+i*11,297,35],"#a3c9db",5))+
      repeat(3,i=>line([445+i*12,288-i*5,32],[445+i*12,288-i*5,34],paper,5))+
      repeat(2,i=>tube(450,227+i*29,52,6,9,navy[0],navy[2]))+
      box(46,202,51,76,79,45,white)+
      repeat(3,i=>box(61+i*18,281,73,10,1,11,glass))+
      box(45,197,96,83,89,5,navy)+box(64,205,101,53,73,25,white)+
      box(63,204,108,55,75,16,glass)+
      repeat(4,i=>box(72+i*14,279,108,2,1,16,steel))+
      repeat(5,i=>box(118,216+i*13,108,1,2,16,steel))+
      box(58,199,125,66,85,6,white)+
      tube(73,241,131,17,18,red[0],"url(#round-red)")+
      tube(73,241,149,17,8,navy[0],navy[2])+
      tube(73,241,157,12,1,navy[2],navy[2])+
      line([105,243,131],[105,243,188],navy[0],4)+
      line([105,226,166],[105,260,166],navy[0],3)+
      poly([[105,243,188],[83,243,177],[105,243,174]],red[1]);
  }
  const art = document.querySelector("#art");
  art.innerHTML = '<svg viewBox="-18 -16 773 678" xmlns="http://www.w3.org/2000/svg">'+ defs + water()+quay()+
    group(crane(185),'id="crane"')+
    '<g id="dock-cargo"></g>'+ship()+'<g id="loaded"></g><g id="load"></g></svg>';
  const craneGroup = art.querySelector("#crane");
  const load = art.querySelector("#load");
  const dock = art.querySelector("#dock-cargo");
  const loaded = art.querySelector("#loaded");
  const pos = i => 185+i*96;
  const crates = [0,1,2];
  let frame;
  function render(n, y, z, x=pos(n)) {
    craneGroup.setAttribute("transform","translate("+(x-185)+" "+((x-185)*.47)+")");
    load.innerHTML = (n<3?cargo(n,x,y,z):"")+lift(x,y,z+47);
  }
  function setCrates(n) {
    dock.innerHTML = crates.filter(i=>i>n).map(i=>cargo(i,pos(i),125,43)).join("");
    loaded.innerHTML = crates.filter(i=>i<n).map(i=>cargo(i,pos(i),242,53)).join("");
  }
  const caption = document.querySelector("figcaption span");
  function scene(step, animate=false) {
    cancelAnimationFrame(frame);
    caption.textContent = step<0 ? "Погрузка контейнеров" : step===4 ? "Погрузка завершена" : "На палубе "+step+" из 3";
    const n = Math.max(0,Math.min(3,step));
    const finish = () => {
      setCrates(n);
      if (step < 0) render(0,211,120);
      else if (n === 3) render(n,step===4?100:242,125,pos(2));
      else render(n,125,43);
    };
    if (!animate || n===0 || step===4 || matchMedia("(prefers-reduced-motion: reduce)").matches) return finish();
    setCrates(n-1);
    const start = performance.now();
    const ease = t => (1-Math.cos(Math.PI*Math.min(1,Math.max(0,t))))/2;
    function move(now) {
      const t = (now-start)/960;
      if (t>=1) return finish();
      if (t<.72) {
        render(n-1,125+117*ease((t-.18)/.36),43+80*ease(t/.18)-70*ease((t-.54)/.18));
      } else {
        const p = ease((t-.72)/.28);
        loaded.innerHTML=crates.filter(i=>i<n).map(i=>cargo(i,pos(i),242,53)).join("");
        render(3,242-(n<3?117*p:0),53+72*ease((t-.72)/.11)-(n<3?82*ease((t-.9)/.1):0),pos(n-1)+(n<3?96*p:0));
      }
      frame=requestAnimationFrame(move);
    }
    frame=requestAnimationFrame(move);
  }
  scene(-1);
  return scene;
})();
