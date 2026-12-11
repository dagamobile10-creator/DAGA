/* DAGA floating WhatsApp control: touch/mouse draggable and position-persistent. */
(function(){
  "use strict";
  var KEY="daga-wa-floating-position-v1";
  function init(){
    var buttons=document.querySelectorAll(".whatsapp,.daga-wa-support");
    buttons.forEach(function(btn){
      if(btn.dataset.dagaDragReady==="1") return;
      btn.dataset.dagaDragReady="1";
      btn.style.touchAction="none";
      btn.style.cursor="grab";
      var startX=0,startY=0,originX=0,originY=0,moved=false,active=false,pointerId=null;
      function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
      function apply(x,y,save){
        var maxX=Math.max(0,window.innerWidth-btn.offsetWidth);
        var maxY=Math.max(0,window.innerHeight-btn.offsetHeight);
        x=clamp(x,0,maxX); y=clamp(y,0,maxY);
        btn.style.left=x+"px"; btn.style.top=y+"px";
        btn.style.right="auto"; btn.style.bottom="auto";
        if(save){try{localStorage.setItem(KEY,JSON.stringify({x:x/window.innerWidth,y:y/window.innerHeight}));}catch(e){}}
      }
      try{
        var saved=JSON.parse(localStorage.getItem(KEY)||"null");
        if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){
          requestAnimationFrame(function(){apply(saved.x*window.innerWidth,saved.y*window.innerHeight,false);});
        }
      }catch(e){}
      btn.addEventListener("pointerdown",function(e){
        if(e.button!==undefined&&e.button!==0)return;
        active=true;moved=false;pointerId=e.pointerId;
        var r=btn.getBoundingClientRect();
        startX=e.clientX;startY=e.clientY;originX=r.left;originY=r.top;
        btn.style.cursor="grabbing";
        try{btn.setPointerCapture(pointerId);}catch(err){}
      });
      btn.addEventListener("pointermove",function(e){
        if(!active||e.pointerId!==pointerId)return;
        var dx=e.clientX-startX,dy=e.clientY-startY;
        if(Math.abs(dx)+Math.abs(dy)>5)moved=true;
        if(moved){e.preventDefault();apply(originX+dx,originY+dy,false);}
      });
      function finish(e){
        if(!active||e.pointerId!==pointerId)return;
        active=false;btn.style.cursor="grab";
        if(moved){var r=btn.getBoundingClientRect();apply(r.left,r.top,true);btn.dataset.dagaDragged="1";setTimeout(function(){delete btn.dataset.dagaDragged;},350);}
      }
      btn.addEventListener("pointerup",finish);
      btn.addEventListener("pointercancel",finish);
      btn.addEventListener("click",function(e){
        if(btn.dataset.dagaDragged==="1"){e.preventDefault();e.stopImmediatePropagation();}
      },true);
      window.addEventListener("resize",function(){
        var r=btn.getBoundingClientRect();apply(r.left,r.top,true);
      });
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
