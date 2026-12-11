/* DAGA shared draggable WhatsApp button for all six screens. */
(function(){
"use strict";
var KEY="daga-wa-position-v3";
function init(){
var buttons=document.querySelectorAll(".whatsapp,.daga-wa-support");
buttons.forEach(function(btn){
if(btn.dataset.dagaDragReady==="v3")return;
btn.dataset.dagaDragReady="v3";
var size=36;
["position","fixed","important"];
btn.style.setProperty("position","fixed","important");
btn.style.setProperty("width",size+"px","important");
btn.style.setProperty("height",size+"px","important");
btn.style.setProperty("min-width",size+"px","important");
btn.style.setProperty("min-height",size+"px","important");
btn.style.setProperty("box-sizing","border-box","important");
btn.style.setProperty("touch-action","none","important");
btn.style.setProperty("cursor","grab","important");
btn.style.setProperty("z-index","2147483647","important");
btn.style.setProperty("border","2px solid #d8b65c","important");
btn.style.setProperty("box-shadow","0 0 0 2px rgba(242,211,133,.25),0 0 12px rgba(230,184,75,.7)","important");
var svg=btn.querySelector("svg");if(svg){svg.style.setProperty("width","22px","important");svg.style.setProperty("height","22px","important");}
var x=14,y=Math.max(4,innerHeight-size-24),active=false,moved=false,pid=null,sx=0,sy=0,ox=0,oy=0;
function clamp(v,min,max){return Math.max(min,Math.min(v,max));}
function place(left,top,save){
x=clamp(left,2,Math.max(2,innerWidth-size-2));y=clamp(top,2,Math.max(2,innerHeight-size-2));
btn.style.setProperty("left",x+"px","important");btn.style.setProperty("top",y+"px","important");
btn.style.setProperty("right","auto","important");btn.style.setProperty("bottom","auto","important");
if(save){try{localStorage.setItem(KEY,JSON.stringify({x:x/innerWidth,y:y/innerHeight}));}catch(e){}}
}
try{var p=JSON.parse(localStorage.getItem(KEY)||"null");if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){x=p.x*innerWidth;y=p.y*innerHeight;}}catch(e){}
requestAnimationFrame(function(){place(x,y,false);});
btn.addEventListener("pointerdown",function(e){
if(e.pointerType==="mouse"&&e.button!==0)return;
active=true;moved=false;pid=e.pointerId;sx=e.clientX;sy=e.clientY;
var r=btn.getBoundingClientRect();ox=r.left;oy=r.top;
btn.style.setProperty("cursor","grabbing");
try{btn.setPointerCapture(pid);}catch(err){}
});
btn.addEventListener("pointermove",function(e){
if(!active||e.pointerId!==pid)return;
var dx=e.clientX-sx,dy=e.clientY-sy;
if(Math.abs(dx)+Math.abs(dy)>3)moved=true;
if(moved){e.preventDefault();place(ox+dx,oy+dy,false);}
});
function finish(e){
if(!active||e.pointerId!==pid)return;
active=false;btn.style.setProperty("cursor","grab");
if(moved){place(x,y,true);btn.dataset.dagaDragged="1";e.preventDefault();setTimeout(function(){delete btn.dataset.dagaDragged;},600);}
}
btn.addEventListener("pointerup",finish);btn.addEventListener("pointercancel",finish);
btn.addEventListener("click",function(e){if(btn.dataset.dagaDragged==="1"){e.preventDefault();e.stopImmediatePropagation();}},true);
window.addEventListener("resize",function(){place(x,y,true);});
});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();