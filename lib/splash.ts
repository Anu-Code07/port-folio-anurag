/**
 * The splash: dust writes the name while a counter runs, the name collapses into a point, and the page opens out of the black hole.
 * Under 1.5 s, once per browser session, skipped by any click, touch, wheel or key. Plain inline scripts, so it starts with the
 * first paint instead of waiting for React; the page loads and paints underneath it the whole time.
 * <html class="splash"> is on while it plays. window.__splashed tells the other intros that the name has already had its moment.
 */

/** In <head>, before paint. Not for reduced motion, deep links or a second visit in the same session. */
export const SPLASH_BOOT = `try{if(!sessionStorage.getItem('splash')&&!location.hash&&!matchMedia('(prefers-reduced-motion: reduce)').matches){sessionStorage.setItem('splash','1');window.__splashed=true;document.documentElement.classList.add('splash')}}catch(e){}`;

export const SPLASH_HTML = `<canvas></canvas><p class="cmd">$ git clone <b>anurag</b></p><p class="n">0</p><p class="skip-hint">tap to skip</p>`;

/** Right after the splash markup. */
export const SPLASH_RUN = `(function(){
var root=document.documentElement,box=document.getElementById('splash');
if(!box||!root.classList.contains('splash'))return;
var cv=box.querySelector('canvas'),x=cv.getContext('2d'),num=box.querySelector('.n'),over=false;
var evs=['pointerdown','wheel','touchstart','keydown'];
function end(){if(over)return;over=true;root.classList.remove('splash');evs.forEach(function(e){removeEventListener(e,skip,true)})}
setTimeout(end,2600);
if(!x){end();return}
var W=innerWidth,H=innerHeight,k=Math.min(devicePixelRatio||1,1.5);
cv.width=W*k;cv.height=H*k;x.scale(k,k);
var cs=getComputedStyle(root),col=function(n){return cs.getPropertyValue(n).trim()},ground=col('--ground'),ink=col('--ink'),live=col('--live');
var FORM=.58,FALL=.86,OPEN=1.08,DONE=1.42,cx=W/2,cy=H/2,pts=[],R=Math.random;
(function(){var s=document.createElement('canvas'),w=Math.min(W*.82,760),h=w*.42,g;s.width=w;s.height=h;g=s.getContext('2d',{willReadFrequently:true});
var f=getComputedStyle(document.body);g.font='italic 700 '+w*.3+'px '+f.fontFamily;g.textAlign='center';g.textBaseline='middle';g.fillText('Anurag',w/2,h/2);
var d=g.getImageData(0,0,s.width,s.height).data,at=[],i,u,v;
for(v=0;v<s.height;v+=2)for(u=0;u<s.width;u+=2)if(d[(v*s.width+u)*4+3]>128)at.push(u-w/2,v-h/2);
var n=W<761?1300:3400,far=Math.max(W,H)*.7;
for(i=0;i<n&&at.length;i++){var j=(R()*at.length/2|0)*2,a=R()*6.283,r=(.35+R()*.65)*far;pts.push([at[j],at[j+1],a,r,R(),(W<761?.8:1.3)+R()*1.6,R()<.25])}})();
var t0=performance.now(),cut=0;
function skip(e){if(e.type==='keydown'&&(e.metaKey||e.ctrlKey||e.altKey))return;var t=(performance.now()-t0)/1000;if(!cut&&t<OPEN){cut=1;t0=performance.now()-OPEN*1000;OPEN_AT=.28}}
var OPEN_AT=DONE-OPEN;
evs.forEach(function(e){addEventListener(e,skip,{capture:true,passive:true})});
function target(){var h=document.querySelector('.hero .hole'),b=h&&h.getBoundingClientRect();return b&&b.width?[b.left+b.width/2,b.top+b.height/2]:[cx,cy]}
var to=null;
function frame(){
if(over)return;
var t=(performance.now()-t0)/1000,i,p;
x.globalCompositeOperation='source-over';x.globalAlpha=1;x.fillStyle=ground;x.fillRect(0,0,W,H);
if(t<OPEN){
var q=Math.min(1,t/FALL);num.textContent=Math.round(100*(1-Math.pow(1-q,2)));
var c=Math.min(1,Math.max(0,(t-FALL)/(OPEN-FALL)));
if(c>0&&!to)to=target();
var m=c*c*c,ox=cx+(to?(to[0]-cx)*m:0),oy=cy+(to?(to[1]-cy)*m:0);
for(i=0;i<pts.length;i++){p=pts[i];
var f=Math.min(1,Math.max(0,(t-p[4]*.14)/(FORM-.14)));f=1-Math.pow(1-f,3);
var a=p[2]+(1-f)*2.6+(f*1.2),px=Math.cos(a)*p[3]*(1-f)+p[0]*f,py=Math.sin(a)*p[3]*(1-f)*.6+p[1]*f;
var g=1-m,s=c*c*3.4,X=px*Math.cos(s)-py*Math.sin(s),Y=px*Math.sin(s)+py*Math.cos(s);
x.globalAlpha=Math.min(1,.15+f)*(1-m*.4);x.fillStyle=p[6]?live:ink;x.fillRect(ox+X*g,oy+Y*g,p[5],p[5])}
if(c>0){x.globalAlpha=c;x.fillStyle=ink;x.beginPath();x.arc(ox,oy,1+5*m,0,6.3);x.fill()}
}else{
box.classList.add('open');
if(!to)to=target();
var o=Math.min(1,(t-OPEN)/OPEN_AT),e=o*o*(3-2*o),far=Math.hypot(Math.max(to[0],W-to[0]),Math.max(to[1],H-to[1])),r=6+e*(far+60),w;
for(i=0;i<4;i++){w=[90,46,18,4][i]*(.4+e);x.globalAlpha=[.12,.22,.5,1][i]*(1-e*.5);x.strokeStyle=i<3?live:ink;x.lineWidth=w;x.beginPath();x.arc(to[0],to[1],r+w/2,0,6.3);x.stroke()}
x.globalAlpha=1;x.globalCompositeOperation='destination-out';x.beginPath();x.arc(to[0],to[1],r,0,6.3);x.fill();
if(o>=1){end();return}
}
requestAnimationFrame(frame)}
box.classList.add('live');frame();
})();`;
