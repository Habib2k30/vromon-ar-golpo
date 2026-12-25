// অ্যাডমিন রেটিং ট্যাব — শুধু মূল অ্যাডমিন (Firestore rules-ও তাই)
(function(){
  "use strict";
  function $(id){return document.getElementById(id);}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){
    return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
  var loaded=false;
  function render(){
    var box=$("apRatingsList"); if(!box||loaded) { if(box&&loaded) return; }
    if(!window.VRGAuth||!VRGAuth.loadAllRatings){box.innerHTML='<p class="ap-empty">লোড হচ্ছে…</p>';return;}
    box.innerHTML='<p class="ap-empty">লোড হচ্ছে…</p>';
    VRGAuth.loadAllRatings().then(function(data){
      loaded=true;
      var ratings=data.ratings,likes=data.likes;
      $("apRatingsSummary").innerHTML='<p class="ap-note">মোট রেটিং: <b>'+ratings.length+
        '</b> · মন্তব্য: <b>'+ratings.filter(function(r){return r.comment;}).length+
        '</b> · লুকানো: <b>'+ratings.filter(function(r){return r.hidden;}).length+'</b></p>';
      var top=Object.keys(likes).map(function(s){return{slug:s,likes:likes[s].likes,dislikes:likes[s].dislikes};})
        .sort(function(a,b){return b.likes-a.likes;}).slice(0,20);
      $("apTopLiked").innerHTML=top.length?'<ol>'+top.map(function(x){
        return '<li><a href="../posts/'+esc(x.slug)+'" target="_blank" rel="noopener">'+esc(x.slug)+
          '</a> — 👍 '+x.likes+' · 👎 '+x.dislikes+'</li>';}).join("")+'</ol>'
        :'<p class="ap-empty">এখনো কোনো লাইক নেই।</p>';
      box.innerHTML=ratings.length?ratings.map(function(r){
        var stars="★★★★★".slice(0,r.stars)+"☆☆☆☆☆".slice(0,5-r.stars);
        var date=r.updatedAt?new Date(r.updatedAt).toLocaleString("bn-BD"):"";
        return '<div class="ap-card" style="margin:10px 0'+(r.hidden?';opacity:.55':'')+'">'+
          '<b>'+esc(r.name||"নাম নেই")+'</b> '+(r.email?'('+esc(r.email)+') ':'')+
          '<span style="color:#e65100">'+stars+'</span> '+(r.hidden?'· <b>লুকানো</b>':'')+
          '<br>পোস্ট: <a href="../posts/'+esc(r.slug)+'" target="_blank" rel="noopener">'+esc(r.slug)+'</a>'+
          (date?' · '+esc(date):'')+
          (r.comment?'<p style="margin:8px 0">💬 '+esc(r.comment)+'</p>':'')+
          '<div class="ap-btn-row">'+
          (r.hidden?'<button type="button" class="ap-btn ap-btn-ghost" data-mod="unhide" data-id="'+esc(r.id)+'">👁️ আবার দেখান</button>'
                   :'<button type="button" class="ap-btn ap-btn-ghost" data-mod="hide" data-id="'+esc(r.id)+'">🙈 লুকান</button>')+
          '<button type="button" class="ap-btn" data-mod="delete" data-id="'+esc(r.id)+'">🗑️ মুছুন</button>'+
          '</div></div>';
      }).join(""):'<p class="ap-empty">এখনো কোনো রেটিং নেই।</p>';
      box.querySelectorAll("[data-mod]").forEach(function(btn){
        btn.addEventListener("click",function(){
          var action=btn.getAttribute("data-mod");
          if(action==="delete"&&!confirm("এই রেটিং/মন্তব্য পুরোপুরি মুছে ফেলবেন?"))return;
          btn.disabled=true;
          VRGAuth.adminModerateRating(btn.getAttribute("data-id"),action)
            .then(function(){loaded=false;render();})
            .catch(function(){btn.disabled=false;alert("হয়নি — নতুন firestore.rules Publish করা আছে কিনা দেখুন।");});
        });
      });
    }).catch(function(){
      box.innerHTML='<p class="ap-empty">লোড হয়নি — Firebase Console-এ নতুন firestore.rules Publish করতে হতে পারে।</p>';
    });
  }
  document.addEventListener("DOMContentLoaded",function(){
    var r=$("apRatingsRefresh");
    if(r)r.addEventListener("click",function(){loaded=false;render();});
  });
  window.VRGAdminRatings={render:render};
})();
