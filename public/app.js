const radio = document.getElementById('radio-audio');
const radioToggle = document.getElementById('radio-toggle');
radioToggle?.addEventListener('click', async () => {
  if (radio.paused) { try { await radio.play(); radioToggle.textContent = 'Ⅱ'; } catch { alert("La lecture n'a pas pu démarrer. Vérifiez votre connexion internet."); } }
  else { radio.pause(); radioToggle.textContent = '▶'; }
});
radio?.addEventListener('pause', () => { if (radioToggle) radioToggle.textContent = '▶'; });
radio?.addEventListener('play', () => { if (radioToggle) radioToggle.textContent = 'Ⅱ'; });
document.getElementById('year').textContent = new Date().getFullYear();
async function loadJingles(){
  const root=document.getElementById('jingle-list');
  try { const r=await fetch('/api/jingles'); if(!r.ok) throw new Error(); const items=await r.json();
    if(!items.length){root.innerHTML='<div class="empty">Aucun extrait publié pour le moment. Revenez bientôt !</div>';return;}
    root.innerHTML=items.map(x=>`<article class="jingle-card"><h3>${escapeHtml(x.title)}</h3><p>${escapeHtml(x.category||'Production audio')} ${x.description?' • '+escapeHtml(x.description):''}</p><audio controls controlsList="nodownload" preload="none" src="/audio/${encodeURIComponent(x.key)}"></audio></article>`).join('');
  } catch {root.innerHTML='<div class="empty">Impossible de charger les extraits pour le moment.</div>';}
}
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
loadJingles();
