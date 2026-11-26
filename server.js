const http=require('http');
const fs=require('fs');
const path=require('path');
const {Server}=require('socket.io');
const PORT=process.env.PORT||3000, W=1800,H=1100,MAX=32;
const httpServer=http.createServer((req,res)=>{
 const route=new URL(req.url,'http://localhost').pathname;
 const file=route==='/'?'index.html':route.slice(1);
 if(!['index.html','client.js','style.css'].includes(file)){res.writeHead(404);return res.end('Not found');}
 const type=file.endsWith('.js')?'application/javascript':file.endsWith('.css')?'text/css':'text/html';
 fs.readFile(path.join(__dirname,'public',file),(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}res.writeHead(200,{'Content-Type':type});res.end(data)});
});
const io=new Server(httpServer,{cors:{origin:false}});
const players=new Map(),bullets=[];let bulletId=0;
const walls=[{x:350,y:220,w:140,h:80},{x:900,y:180,w:160,h:100},{x:1300,y:350,w:120,h:180},{x:400,y:750,w:200,h:100},{x:1000,y:760,w:180,h:120},{x:740,y:470,w:220,h:120}];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function collides(x,y,r=17){return walls.some(w=>x+r>w.x&&x-r<w.x+w.w&&y+r>w.y&&y-r<w.y+w.h)}
function spawn(){for(let i=0;i<100;i++){let x=50+Math.random()*(W-100),y=50+Math.random()*(H-100);if(!collides(x,y,25)&&[...players.values()].every(p=>Math.hypot(x-p.x,y-p.y)>75))return {x,y}}return {x:90,y:90}}
function respawn(p){Object.assign(p,spawn(),{hp:100,alive:true,invuln:Date.now()+1400})}
io.on('connection',socket=>{
 if(players.size>=MAX){socket.emit('full');socket.disconnect(true);return}
 const name=String(socket.handshake.auth?.name||'Player').trim().slice(0,16).replace(/[<>]/g,'')||'Player';
 const p={id:socket.id,name,...spawn(),angle:0,hp:100,score:0,deaths:0,alive:true,invuln:Date.now()+1500,input:{},lastShot:0,respawnAt:0,color:`hsl(${Math.floor(Math.random()*360)},85%,62%)`};players.set(socket.id,p);
 socket.emit('welcome',{id:socket.id,W,H,walls});io.emit('notice',`${name} joined the arena`);
 socket.on('input',data=>{if(!data||typeof data!=='object')return; p.input={up:!!data.up,down:!!data.down,left:!!data.left,right:!!data.right,shoot:!!data.shoot};if(Number.isFinite(data.angle))p.angle=data.angle});
 socket.on('disconnect',()=>{players.delete(socket.id);io.emit('notice',`${name} left`)});
});
let last=Date.now();setInterval(()=>{
 const now=Date.now(),dt=Math.min((now-last)/1000,.06);last=now;
 for(const p of players.values()){
  if(!p.alive){if(now>=p.respawnAt)respawn(p);continue}
  let dx=(p.input.right?1:0)-(p.input.left?1:0),dy=(p.input.down?1:0)-(p.input.up?1:0),mag=Math.hypot(dx,dy)||1;
  const vx=dx/mag*270*dt,vy=dy/mag*270*dt;
  const nx=clamp(p.x+vx,18,W-18),ny=clamp(p.y+vy,18,H-18);
  if(!collides(nx,p.y))p.x=nx;if(!collides(p.x,ny))p.y=ny;
  if(p.input.shoot&&now-p.lastShot>220){p.lastShot=now;bullets.push({id:++bulletId,x:p.x+Math.cos(p.angle)*25,y:p.y+Math.sin(p.angle)*25,vx:Math.cos(p.angle)*750,vy:Math.sin(p.angle)*750,owner:p.id,ttl:1.25})}
 }
 for(let i=bullets.length-1;i>=0;i--){const b=bullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.ttl-=dt;
  if(b.ttl<=0||b.x<0||b.x>W||b.y<0||b.y>H||collides(b.x,b.y,5)){bullets.splice(i,1);continue}
  let hit=false;
  for(const p of players.values()){if(p.id===b.owner||!p.alive||now<p.invuln||Math.hypot(p.x-b.x,p.y-b.y)>22)continue;
   p.hp-=25;hit=true;if(p.hp<=0){p.hp=0;p.alive=false;p.deaths++;p.respawnAt=now+2200;const killer=players.get(b.owner);if(killer){killer.score++;io.emit('notice',`${killer.name} eliminated ${p.name}`)}}break}
  if(hit)bullets.splice(i,1)
 }
 io.emit('state',{players:[...players.values()].map(p=>({id:p.id,name:p.name,x:Math.round(p.x),y:Math.round(p.y),angle:p.angle,hp:p.hp,score:p.score,deaths:p.deaths,alive:p.alive,invuln:p.invuln>now,color:p.color})),bullets:bullets.map(b=>({x:b.x,y:b.y})),time:now});
},1000/30);
httpServer.listen(PORT,'0.0.0.0',()=>console.log(`Neon Arena running on http://localhost:${PORT}`));
