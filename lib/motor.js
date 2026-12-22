// Motor de dibujo. light() pinta en grises y colorea; text() escribe encima.
export const PALETTES={Carmesí:['#050102','#640415','#dc1e29','#fe9683'],Océano:['#01040c','#0b2766','#2873e0','#b4dcff'],Bosque:['#020702','#184a1c','#65b045','#e2ffc8'],Violeta:['#06020e','#2c1472','#6d4cf5','#e0dcff'],Oro:['#0a0601','#5a3806','#d99a2b','#ffefb5'],Plata:['#050507','#383e4c','#9aa2b1','#fff'],Atardecer:['#14041f','#7b1e6b','#f0504a','#ffc15e','#fff1c9'],Aurora:['#010812','#0b4f6c','#18b48f','#9df25a','#e8ffd9'],Galaxia:['#030212','#2a1b6e','#a02bc4','#ff5fa2','#7ee8ff'],Navidad:['#03100a','#0f5a32','#b5121b','#f2c14e','#fff'],Arcoíris:['#120018','#4b2bd6','#0aa5d8','#3ecf5a','#ffd92e','#ff5a36']};
export const LOOKS=[['esfera','Esfera con franjas'],['barras','Columnas'],['ondas','Ondas'],['anillos','Anillos'],['cruz','Cruz'],['Marco de luz','Marco de luz'],['Haces diagonales','Haces diagonales'],['Vidrio estriado','Vidrio estriado'],['Rayos','Rayos'],['Niebla de color','Niebla de color'],['Escarcha','Escarcha'],['Cortina de agua','Cortina de agua'],['Cortina de luz','Cortina de luz'],['Seda','Seda'],['Brasas y nieve','Brasas y nieve'],['Marea','Marea'],['Luces bokeh','Luces bokeh'],['Puerta en arco','Puerta en arco'],['Óculo','Óculo'],['Barrido','Barrido'],['Horizonte','Horizonte'],['Cuadros concéntricos','Cuadros concéntricos'],['Cápsulas de vidrio','Cápsulas de vidrio'],['Amanecer de planeta','Amanecer de planeta'],['Globo de puntos','Globo de puntos'],['Aro','Aro'],['Ola de puntos','Ola de puntos'],['Muro de bloques','Muro de bloques'],['Mosaico de paneles','Mosaico de paneles'],['Bandas de escaneo','Bandas de escaneo']];
const TAU=Math.PI*2;

export function createMotor(cv,lc){
const g=cv.getContext('2d'),l=lc.getContext('2d',{willReadFrequently:true});
let S,lut;
const rn=i=>{const x=Math.sin(i*127.1+9)*43758.5;return x-Math.floor(x)},mod=x=>((x%1)+1)%1,wv=x=>Math.sin(TAU*x);
function blob(x,y,r,a=1){const q=l.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(1,'rgba(255,255,255,0)');l.fillStyle=q;l.fillRect(x-r,y-r,r*2,r*2)}
function ramp(x0,y0,x1,y1,s){const q=l.createLinearGradient(x0,y0,x1,y1);s.forEach((a,i)=>q.addColorStop(i/(s.length-1),`rgba(255,255,255,${a})`));l.fillStyle=q}
function line(w,a,pts){l.lineWidth=w;l.globalAlpha=a;l.beginPath();pts.forEach(([x,y],i)=>i?l.lineTo(x,y):l.moveTo(x,y));l.stroke()}
const path=(fn,n=30)=>Array.from({length:n+1},(_,i)=>fn(i/n));
function box(x,y,w,h,r){l.beginPath();l.roundRect(x,y,w,h,r);l.fill()}
function ring(x,y,r,w,a=1){l.globalAlpha=a;l.lineWidth=w;l.beginPath();l.arc(x,y,r,0,TAU);l.stroke()}
const X={
'Marco de luz':(W,H,R,t)=>{const d=H*(.3+.05*wv(t));[[0,-H/2,0,-H/2+d],[0,H/2,0,H/2-d],[-W/2,0,-W/2+d,0],[W/2,0,W/2-d,0]].forEach(q=>{ramp(...q,[.8,0]);l.fillRect(-W/2,-H/2,W,H)})},
'Haces diagonales':(W,H,R,t)=>{l.rotate(-.5);for(let i=0;i<45;i++){l.globalAlpha=rn(i)*.6;l.fillRect((mod(rn(i+50)+t/4)-.5)*W*1.8,-W,2+rn(i+9)*R*.14,W*2)}},
'Vidrio estriado':(W,H,R,t)=>{l.shadowBlur=0;for(let x=-W/2;x<W/2;x+=7)for(let j=0;j<3;j++){l.globalAlpha=.1+.5*Math.max(0,wv(x/W*1.5+t+j*.3));l.fillRect(x,-H/2+j*H/3+5,4,H/3-10)}},
'Rayos':(W,H,R,t,p,a)=>{for(let i=0;i<14;i++){const g0=.1+i*.11+.08*a*wv(t+rn(i)),x=-W/2,y=-H/2;l.globalAlpha=.15+rn(i)*.45;l.beginPath();l.moveTo(x,y);for(const d of[0,.01+rn(i+3)*.05])l.lineTo(x+Math.cos(g0+d)*W*2,y+Math.sin(g0+d)*W*2);l.fill()}},
'Niebla de color':(W,H,R,t)=>{for(let i=0;i<5;i++)blob(W*(rn(i)-.5)+R*wv(t+rn(i+1)),H*(rn(i+2)-.5)+R*wv(t+rn(i+3)),R*2.2,.55)},
'Escarcha':(W,H,R,t)=>{l.shadowBlur=0;for(let i=0;i<1400;i++){const x=rn(i)-.5,y=rn(i+2000)-.5;l.globalAlpha=Math.min(1,(x*x+y*y)*3)*(.5+.5*wv(t+rn(i+7)));l.fillRect(x*W,y*H,3,3)}},
'Cortina de agua':(W,H,R,t)=>{l.shadowBlur=0;blob(R*.6*wv(t),0,R*2.4,.6);for(let i=0;i<500;i++){l.globalAlpha=.08+rn(i)*.3;l.fillRect((rn(i+1)-.5)*W,(mod(rn(i+2)+t)*1.6-.8)*H,1.5,H*.25)}},
'Cortina de luz':(W,H,R,t)=>{for(let i=0;i<14;i++){l.globalAlpha=.15+.5*Math.max(0,wv(t+rn(i)));l.fillRect((rn(i+4)-.5)*W,-H,i%4?2:R*.3,H*2)}},
'Seda':(W,H,R,t,p,a)=>{l.shadowBlur=4;for(let i=0;i<60;i++){const x=(i/60-.5)*W*1.3;line(1+rn(i)*3,.15+rn(i+5)*.6,path(u=>[x+a*R*.6*Math.sin(u*4+i*.04+TAU*t),(u-.5)*H*1.2]))}},
'Brasas y nieve':(W,H,R,t)=>{blob(0,H*.65,W*.5,.7);for(let i=0;i<120;i++){l.fillStyle='#fff';l.globalAlpha=.3+rn(i)*.6;l.beginPath();l.arc((rn(i+1)-.5)*W+9*wv(t+rn(i)),(.5-mod(rn(i+2)+t))*H,.6+rn(i+3)**4*4,0,TAU);l.fill()}},
'Marea':(W,H,R,t,p,a)=>{l.shadowBlur=14;for(let i=0;i<12;i++)line(2+rn(i)*R*.12,.2+rn(i+2)*.6,path(u=>[(u-.5)*W*1.2,(i/12-.5)*H*1.2+a*R*.2*wv(u+t+rn(i))]))},
'Luces bokeh':(W,H,R,t)=>{for(let i=0;i<28;i++){const x=(rn(i)-.5)*W+R*.2*wv(t+rn(i+1)),y=(rn(i+2)-.5)*H+R*.2*wv(t+rn(i+3));l.globalAlpha=.12+.3*rn(i+4);l.beginPath();l.arc(x,y,R*(.12+rn(i+5)*.25),0,TAU);l.fill()}},
'Puerta en arco':(W,H,R,t)=>{l.globalAlpha=.65+.15*wv(t);l.shadowBlur=R*.6;box(-R*.5,-R*.6,R,H,[R*.5,R*.5,0,0])},
'Óculo':(W,H,R,t)=>{l.shadowBlur=R*.6;ramp(0,-R,0,R,[.8,.35+.2*wv(t)]);l.beginPath();l.arc(0,0,R*1.15,0,TAU);l.fill()},
'Barrido':(W,H,R,t)=>{const x=W*.3*wv(t);ramp(x-W*.35,-H*.2,x+W*.35,H*.2,[0,.3,.8]);l.fillRect(-W,-H,W*2,H*2)},
'Horizonte':(W,H,R,t)=>{ramp(0,-R,0,R,[0,.2,.7+.3*wv(t),.2,0]);l.fillRect(-W,-R,W*2,R*2);l.fillStyle='#fff';l.fillRect(-W,-1.5,W*2,3)},
'Cuadros concéntricos':(W,H,R,t)=>{for(let i=0;i<9;i++){const s=mod(i/9+t/3)*R*2.8;l.globalAlpha=.4+.6*wv(i/9+t)**2;l.lineWidth=R*.07;l.beginPath();l.roundRect(-s/2,-s/2,s,s,s*.15);l.stroke()}},
'Cápsulas de vidrio':(W,H,R,t)=>{for(let i=0;i<9;i++){l.globalAlpha=.08+.55*mod(i/9-t)**2;box((i-4.5)*R*.35,-R,R*.7,R*2,R*.35)}},
'Amanecer de planeta':(W,H,R,t)=>{const y=R*1.2+R*.1*wv(t);blob(0,y-R*1.5,R,.8);l.shadowBlur=R*.3;ring(0,y,R*1.5,R*.08);for(const k of[1.8,2.1])ring(0,y+R*.2,R*k,3,.35)},
'Globo de puntos':(W,H,R,t)=>{l.shadowBlur=3;for(let i=1;i<18;i++)for(let j=0;j<36;j++){const v0=i/18*Math.PI,u=(j/36+t/6)*TAU,z=Math.sin(v0)*Math.sin(u);if(z>0){l.globalAlpha=.2+z*.8;l.fillRect(R*Math.sin(v0)*Math.cos(u),-R*Math.cos(v0),3,3)}}ring(0,0,R*1.08,4,.5)},
'Aro':(W,H,R,t)=>{l.shadowBlur=R*.35;ring(0,0,R*(.85+.05*wv(t)),R*.1);l.lineWidth=R*.18;l.beginPath();l.arc(0,0,R*(.85+.05*wv(t)),TAU*t,TAU*t+2);l.stroke()},
'Ola de puntos':(W,H,R,t,p,a)=>{l.shadowBlur=4;for(let j=0;j<10;j++)for(let x=-W/2;x<W/2;x+=8){l.globalAlpha=1-j*.09;l.fillRect(x,j*R*.1-a*R*.7*Math.exp(-((x/R)**2))*wv(x/R*.5+t+j*.04),3,3)}},
'Muro de bloques':(W,H,R,t)=>{l.shadowBlur=0;const w=W/10,h=H/18;for(let i=0;i<10;i++)for(let j=0;j<18;j++){l.globalAlpha=.05+.85*Math.max(0,wv(rn(i*31+(j/6|0))+t));l.fillRect(-W/2+i*w+2,-H/2+j*h+2,w-4,h*.6)}},
'Mosaico de paneles':(W,H,R,t)=>{l.shadowBlur=0;const w=W/16;for(let i=0;i<16;i++)for(let j=0;j<6;j++){const y=(mod(j/6+rn(i)+t/4*(i%2?1:-1))*1.4-.7)*H,x=-W/2+i*w;ramp(0,y,0,y+H*.2,[.05,.2+rn(i*9+j)*.8]);l.fillRect(x+2,y,w-4,H*.2)}},
'Bandas de escaneo':(W,H,R,t)=>{blob(-W*.3,-H*.25+R*.3*wv(t),R,.9);blob(W*.3,H*.25-R*.3*wv(t),R,.9);l.fillStyle='#fff';for(let j=0;j<3;j++){l.globalAlpha=.18;l.fillRect(-W,(j-1)*H*.2,W*2,H*.07)}}
};
function light(p){
  const W=lc.width,H=lc.height,c=S.speed,a=S.amp/100,look=S.look;
  l.globalCompositeOperation='source-over';l.filter='none';l.fillStyle='#000';l.fillRect(0,0,W,H);
  l.save();l.translate(W*(.5+S.sx/100),H*(.5+S.sy/100));
  const R=Math.min(W,H)*.34*S.scale/100,s=Math.sin(p*TAU*c);
  const gl=l.createRadialGradient(0,0,0,0,0,R*2.2);gl.addColorStop(0,'#777');gl.addColorStop(1,'#000');
  l.fillStyle=gl;l.fillRect(-W,-H,W*2,H*2);
  l.fillStyle=l.strokeStyle='#fff';l.shadowColor='#fff';l.shadowBlur=R*.15;
  if(look==='esfera'){
    l.beginPath();l.arc(0,0,R*(1+.04*a*s),0,TAU);l.clip();l.rotate(-.2+.1*a*s);
    const d=R*.27,o=(p*c%1)*d;
    for(let y=-R*1.6+o;y<R*1.6;y+=d)l.fillRect(-R*1.5,y,R*3,d*.42);
  }else if(look==='barras'){
    for(let i=-9;i<=9;i++){l.globalAlpha=.55+.45*Math.sin(TAU*(p*c+i*.137*3));
      const h=R*(2+a*.5*Math.sin(TAU*(p*c)+i));l.fillRect(i*R*.24,-h/2,R*.07,h)}
  }else if(look==='ondas'){
    l.lineWidth=R*.09;
    for(let i=-3;i<=3;i++){l.globalAlpha=1-Math.abs(i)*.2;l.beginPath();
      for(let x=-W;x<=W;x+=8)l.lineTo(x,i*R*.3+a*R*.3*Math.sin(x/R*1.6+TAU*p*c+i*.7));l.stroke()}
  }else if(look==='anillos'){
    l.lineWidth=R*.1;
    for(let i=0;i<6;i++){const q=(i/6+p*c)%1;l.globalAlpha=Math.sin(q*Math.PI);l.beginPath();l.arc(0,0,q*R*2.2,0,TAU);l.stroke()}
  }else if(look==='cruz'){
    l.globalAlpha=.8+.2*s*Math.min(a,1);
    l.fillRect(-R*.12,-R*1.2,R*.24,R*2.4);l.fillRect(-R*.75,-R*.6,R*1.5,R*.24);
  }else{l.globalCompositeOperation='lighter';X[look](W,H,R,p*c,p,a)}
  l.restore();
  if(S.fin==='gotas'){
    l.globalCompositeOperation='lighter';l.globalAlpha=.18;
    for(let x=0;x<W;x+=4){const d=H*.09*(1+Math.sin(x*.19)*Math.sin(TAU*p+x*.05));
      for(const m of[.5,1])l.drawImage(lc,x,0,4,H,x,d*m,4,H)}
    l.globalAlpha=1;
  }
  const im=l.getImageData(0,0,W,H),d=im.data,gn=S.grain*.6,zones=S.zones;
  for(let i=0;i<d.length;i+=4){
    const n=Math.max(0,Math.min(255,d[i]+(Math.random()-.5)*gn))|0,j=n*4;
    if(zones){
      const q=(i/4%W)/W+((i/4/W)|0)/H*.5+p,k=(8+248*Math.abs((q%1)*2-1)|0)*4,b=n/255;
      d[i]=lut[k]*b;d[i+1]=lut[k+1]*b;d[i+2]=lut[k+2]*b;
    }else{d[i]=lut[j];d[i+1]=lut[j+1];d[i+2]=lut[j+2]}
  }
  l.putImageData(im,0,0);
}
function text(p){
  const st=S.textStyle,W=cv.width,H=cv.height;
  const w=S.words.split('\n').map(x=>S.caps?x.trim().toUpperCase():x.trim()).filter(Boolean);
  if(st==='no'||!w.length)return;
  const fam=S.font,wt={Montserrat:800,Oswald:600,'Bebas Neue':400,Anton:400,Pacifico:400}[fam]||(fam.startsWith('Mi ')?400:700);
  const font=n=>g.font=`${wt} ${n}px "${fam}",sans-serif`;
  g.textBaseline='middle';g.fillStyle=g.strokeStyle='#fff';
  if(st==='fila'){
    const q=p*w.length,i=Math.floor(q)%w.length;let n=Math.min(W,H)*.16;
    font(n);n*=Math.min(1,W*.9/g.measureText(w[i]).width);font(n);
    g.textAlign='center';g.globalAlpha=Math.min(1,Math.sin((q%1)*Math.PI)*2.5);
    g.fillText(w[i],W/2,H/2);g.globalAlpha=1;return;
  }
  const h=Math.min(W,H)/20;font(h*.85);g.textAlign='left';g.lineWidth=2;
  for(let r=0,y=h/2;y<H;r++,y+=h){
    const unit=w[r%w.length]+'  ',u=g.measureText(unit).width;
    const off=((p*S.textSpeed*(r%2?-1:1))%1+1)%1*u;
    g.globalAlpha=.12+.85*Math.max(0,1-Math.abs(y-H/2)/(H/2))**1.5;
    for(let x=off-u*2;x<W;x+=u)st==='hueco'?g.strokeText(unit,x,y):g.fillText(unit,x,y);
  }
  g.globalAlpha=1;
}

return function draw(p,settings,table,over){
  S=settings;lut=table;
  const W=cv.width,H=cv.height;
  light(p);g.drawImage(lc,0,0,W,H);
  if(S.fin==='espejo'){g.save();g.translate(W,0);g.scale(-1,1);g.drawImage(lc,0,0,lc.width/2,lc.height,0,0,W/2,H);g.restore()}
  text(p);
  if(S.fin==='lineas'){g.fillStyle='#0006';for(let y=0;y<H;y+=6)g.fillRect(0,y,W,3)}
  const gr=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)/2);
  gr.addColorStop(0,'#0000');gr.addColorStop(1,`rgba(0,0,0,${S.vig/100})`);
  g.fillStyle=gr;g.fillRect(0,0,W,H);
  if(over){const k=(S.fill?Math.max:Math.min)(W/over.width,H/over.height);
    g.drawImage(over,(W-over.width*k)/2,(H-over.height*k)/2,over.width*k,over.height*k)}
};
}
