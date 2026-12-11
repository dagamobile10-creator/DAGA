/* DAGA draggable WhatsApp button — small, touch/mouse draggable, persistent. */
(function(){
"use strict";
var KEY="daga-wa-position-v2";
function init(){
document.querySelectorAll(".whatsapp,.daga-wa-support").forEach(function(btn){
if(btn.dataset.dragReady==="yes")return;btn.dataset.dragReady="yes";
btn.style.setProperty("position","fixed","important");
btn.style.setProperty("width","42px","important");btn.style.setProperty("height","42px","important");
btn.style.setProperty("min-width","42px","important");btn.style.setProperty("min-height","42px","important");
btn.style.setProperty("box-sizing","border-box","important");btn.style.setProperty("touch-action","none","important");
btn.style.setProperty("cursor","grab","important");btn.style.setProperty("z-index","2147483647","important");
var x=14,y=Math.max(5,innerHeight-65),down=false,moved=false,pid=null,sx=0,sy=0,ox=0,oy=0;
function clamp(v,a,b){return Math.max(a,Math.min(v,b));}
function place(l,t,save){
x=clamp(l,3,innerWidth-btn.offsetWidth-3);y=clamp(t,3,innerHeight-btn.offsetHeight-3);
btn.style.setProperty("left",x+"px","important");btn.style.setProperty("top",y+"px","important");
btn.style.setProperty("right","auto","important");btn.style.setProperty("bottom","auto","important");
if(save){try{localStorage.setItem(KEY,JSON.stringify({x:x/innerWidth,y:y/innerHeight}));}catch(e){}}
}
try{var p=JSON.parse(localStorage.getItem(KEY)||"null");if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){x=p.x*innerWidth;y=p.y*innerHeight;}}catch(e){}
requestAnimationFrame(function(){place(x,y,false);});
btn.addEventListener("pointerdown",function(e){
if(e.pointerType==="mouse"&&e.button!==0)return;down=true;moved=false;pid=e.pointerId;sx=e.clientX;sy=e.clientY;
var r=btn.getBoundingClientRect();ox=r.left;oy=r.top;btn.style.cursor="grabbing";
try{btn.setPointerCapture(pid);}catch(_){}
});
btn.addEventListener("pointermove",function(e){
if(!down||e.pointerId!==pid)return;var dx=e.clientX-sx,dy=e.clientY-sy;
if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(moved){e.preventDefault();place(ox+dx,oy+dy,false);}
});
function finish(e){if(!down||e.pointerId!==pid)return;down=false;btn.style.cursor="grab";
if(moved){place(x,y,true);btn.dataset.dragged="1";e.preventDefault();setTimeout(function(){delete btn.dataset.dragged;},500);}}
btn.addEventListener("pointerup",finish);btn.addEventListener("pointercancel",finish);
btn.addEventListener("click",function(e){if(btn.dataset.dragged==="1"){e.preventDefault();e.stopImmediatePropagation();}},true);
addEventListener("resize",function(){place(x,y,true);});
});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();