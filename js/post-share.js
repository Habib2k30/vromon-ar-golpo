// ফোনে পোস্টের নিচের শেয়ার বাটন — Web Share, না থাকলে লিংক কপি
(function(){
  document.querySelectorAll('[data-post-share]').forEach(function(btn){
    btn.addEventListener('click',function(e){
      e.preventDefault();e.stopPropagation();
      var url=location.href,title=btn.getAttribute('data-share-title')||document.title;
      if(navigator.share){navigator.share({title:title,url:url}).catch(function(){});}
      else if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){btn.textContent='✅ লিংক কপি হয়েছে';});}
    });
  });
})();
