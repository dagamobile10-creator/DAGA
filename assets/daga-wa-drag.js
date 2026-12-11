/* DAGA draggable WhatsApp button — touch + mouse, persistent position. */
(function(){
  "use strict";
  var KEY="daga-wa-position-v2";
  function setup(){
    document.querySelectorAll(".whatsapp,.daga-wa-support").forEach(function(btn){
      if(btn.dataset.dragReady==="yes")return;
      btn.dataset.dragReady="yes";
      btn.style.position="fixed";
      btn.style.width="42px";
      btn.style.height="42px";
      btn.style.minWidth="42px";
      btn.style.minHeight="42px";
      btn.style.boxSizing="border-box";
      btn.style.touchAction="none";
      btn.style.cursor="grab";
      btn.style.zIndex="2147483647";
      var x=16,y=Math.max(8,window.innerHeight-70),down=false,moved=false,pid=null,sx=0,sy=0,ox=0,oy=0;
      function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
      function place(left,top,save){
        x=clamp(left,4,window.innerWidth-btn.offsetWidth-4);
        y=clamp(top,4,window.innerHeight-btn.offsetHeight-4);
        btn.style.left=x+"px";btn.style.top=y+"px";
        btn.style.right="auto";btn.style.bottom="auto";
        if(save){try{localStorage.setItem(KEY,JSON.stringify({x:x/window.innerWidth,y:y/window.innerHeight}));}catch(e){}}
      }
      try{
        var p=JSON.parse(localStorage.getItem(KEY)||"null");
        if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)){x=p.x*window.innerWidth;y=p.y*window.innerHeight;}
      }catch(e){}
      requestAnimationFrame(function(){place(x,y,false);});
      btn.addEventListener("pointerdown",function(e){
        if(e.pointerType==="mouse"&&e.button!==0)return;
        down=true;moved=false;pid=e.pointerId;sx=e.clientX;sy=e.clientY;
        var r=btn.getBoundingClientRect();ox=r.left;oy=r.top;
        btn.style.cursor="grabbing";
        try{btn.setPointerCapture(pid);}catch(_){}
      });
      btn.addEventListener("pointermove",function(e){
        if(!down||e.pointerId!==pid)return;
        var dx=e.clientX-sx,dy=e.clientY-sy;
        if(Math.abs(dx)+Math.abs(dy)>4)moved=true;
        if(moved){e.preventDefault();place(ox+dx,oy+dy,false);}
      });
      function end(e){
        if(!down||e.pointerId!==pid)return;
        down=false;btn.style.cursor="grab";
        if(moved){place(x,y,true);btn.dataset.dragged="1";e.preventDefault();setTimeout(function(){delete btn.dataset.dragged;},500);}
      }
      btn.addEventListener("pointerup",end);
      btn.addEventListener("pointercancel",end);
      btn.addEventListener("click",function(e){if(btn.dataset.dragged==="1"){e.preventDefault();e.stopImmediatePropagation();}},true);
      window.addEventListener("resize",function(){place(x,y,true);});
    });
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",setup);else setup();
})();
