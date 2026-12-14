export function initialState(){return {x:0,y:0,z:0,vx:0,vy:0,vz:0,roll:0,yaw:0,battery:100,time:0,airborne:false,landing:false,crashed:false,targetX:0,targetY:0,gust:0,faults:{motor:false,gps:false,imu:false,sag:false}}}
export function step(s,dt,c){
 if(s.crashed||!s.airborne)return;
 s.time+=dt;s.gust=Math.max(0,s.gust-dt);s.battery=Math.max(0,s.battery-dt*(s.faults.sag?.22:.035));
 const f=s.faults;let tx=s.targetX,ty=s.targetY;
 if(c.mode==='orbit'&&!s.landing){tx=8*Math.cos(s.time*.3);ty=8*Math.sin(s.time*.3)}
 const moving=!!(c.dx||c.dy),hold=c.mode!=='manual'&&!f.gps;
 let ax=moving?c.dx*4:hold?(tx-s.x)*1.7-s.vx*2.1:-s.vx*.3;
 let ay=moving?c.dy*4:hold?(ty-s.y)*1.7-s.vy*2.1:-s.vy*.3;
 ax+=c.wind*.3+(s.gust?7:0)+(f.imu?2.2:0)+(f.motor?2.8:0);ay+=f.motor?-1.8:0;
 s.vx+=ax*dt;s.vy+=ay*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
 if(moving||c.mode==='manual'){s.targetX=s.x;s.targetY=s.y}
 const target=s.landing?0:c.altitude;
 let az=Math.max(-5,Math.min(5,(target-s.z)*2.8-s.vz*2.5));
 if(f.motor)az-=7;if(f.sag)az-=3;if(s.battery<=0)az-=10;
 s.vz+=az*dt;s.z+=s.vz*dt;s.roll+=(Math.max(-55,Math.min(55,ax*5+(f.motor?32:0)+(f.imu?12:0)))-s.roll)*Math.min(1,dt*5);s.yaw+=c.yaw*dt*1.5;
 if(s.z<=0){s.z=0;const hard=s.vz<-2.5;s.vz=0;s.airborne=false;s.landing=false;s.crashed=hard;s.vx=0;s.vy=0;return hard?'crash':'landed'}
}
