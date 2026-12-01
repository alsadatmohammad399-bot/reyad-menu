(function(){var K=false;
function apply(t){document.documentElement.setAttribute('data-theme',t);try{localStorage.setItem('theme',t)}catch(e){}
document.querySelectorAll('.themes button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.t===t?'true':'false')});
if(K){document.querySelectorAll('img.ph').forEach(function(im){if(im.alt==='سندوتش كفتة بلدي'&&typeof IMG!=='undefined')im.src=t==='dark'?IMG.kofta_bd:IMG.kofta_b;});}}
document.querySelectorAll('.themes button').forEach(function(b){b.addEventListener('click',function(){apply(b.dataset.t)})});
apply(document.documentElement.getAttribute('data-theme')||'light');
new MutationObserver(function(){if(K)apply(document.documentElement.getAttribute('data-theme'))}).observe(document.getElementById('menu')||document.body,{childList:true,subtree:true});
})();
