    // ---- In a game (Jo, 2026-12-30): a solved puzzle goes to the other devices at once. It only sends; what the others have done is taken in on the start page.
    // From gemeinsam/challenge/geraete-spiel.js, it goes on where geraete.js stops ("only the start page"). STAT writes <letters>stat at the end of every game, so that is what is watched
    KEY=typeof SX==="undefined"?"":SX.p+"stat";let seen=ls.get(KEY),due=0,busy=false;
  const post=async()=>{busy=true;due=Date.now()+3e4;try{const v=ls.get(KEY),d=dev(),B=build(),h=mark(js(B)),o=h===d.h?{}:await call("sync",{have:d.H||{},h,b:await pack(B)});if(o.error&&o.error!=="gone")return;if(!o.error&&obj("gv-d").gid===d.gid)save({h});seen=v;due=0}catch(e){}finally{busy=false}};
  // A moment later, then the high scores are written too. Without a connection again every half a minute, and at the latest on the start page
  if(KEY&&SRV){setInterval(()=>{if(busy||!on()||ls.get(KEY)===seen)return;if(!due)due=Date.now()+1200;else if(Date.now()>=due)post()},600);
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&!busy&&on()&&ls.get(KEY)!==seen)post()})}})();
