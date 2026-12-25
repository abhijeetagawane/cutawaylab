import workbench from '../docs/workbench.png';
import portrait from '../docs/portrait.png';

// These are deliberately static schematic diagrams, not a replacement renderer.
const gear=(cx,cy,r,n,color)=>{
  const pts=Array.from({length:n*4},(_,i)=>{
    const a=i*Math.PI*2/(n*4),rad=(i%4===1||i%4===2)?r:r-8;
    return (cx+rad*Math.cos(a)).toFixed(1)+','+(cy+rad*Math.sin(a)).toFixed(1);
  }).join(' ');
  return `<polygon points="${pts}" fill="${color}" stroke="#c3e3e8" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r*.64}" fill="#122334" fill-opacity=".5"/><circle cx="${cx}" cy="${cy}" r="9" fill="#d6e6f4"/>`;
};
const diagrams={
  gears:gear(133,120,51,16,'#1b9f98')+gear(277,120,102,32,'#b67b35')+
    '<text x="133" y="194">16 teeth</text><text x="277" y="239">32 teeth</text><text x="194" y="32">Opposite rotation</text>',
  piston:'<rect x="235" y="90" width="182" height="86" rx="6" fill="#293e52" stroke="#9db8c9" stroke-width="3"/><circle cx="92" cy="133" r="62" fill="#1b9f98" stroke="#c3e3e8" stroke-width="2"/><path d="M92 133L128 99L280 133" stroke="#e9a443" stroke-width="14" stroke-linejoin="round" fill="none"/><circle cx="92" cy="133" r="9" fill="#d6e6f4"/><circle cx="128" cy="99" r="9" fill="#d6e6f4"/><rect x="266" y="105" width="47" height="56" rx="4" fill="#e9a443"/><text x="91" y="224">Crank</text><text x="207" y="74">Connecting rod</text><text x="289" y="198">Slider</text>',
  rack:gear(219,89,64,20,'#1b9f98')+
    '<path d="M48 179V155h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v12h15v-12h12v36Z" fill="#e9a443" stroke="#f4c66e" stroke-width="2"/><text x="219" y="13">Pinion</text><text x="219" y="210">Rack · linear travel</text>'
};
export function showStaticFallback(mechanisms,initial,renderMode){
  const $=id=>document.getElementById(id);
  document.body.classList.add('static-fallback');
  const vp=$('viewport');
  $('stage').setAttribute('aria-label','Static mechanism diagram');
  document.querySelector('.controls').hidden=true;
  document.querySelector('.main footer').textContent='Static schematic only · Geometry is simplified, not a manufacturing model.';
  const notice=document.createElement('p');
  notice.className='fallback-notice';
  notice.setAttribute('role','status');
  notice.textContent='WebGL is unavailable. You can still explore static diagrams and equations. For 3D animation, enable hardware acceleration or try a WebGL-capable browser.';
  document.querySelector('.main').prepend(notice);
  const links=document.createElement('p');links.className='fallback-links';
  for(const [label,url] of [['3D workbench screenshot',workbench],['Portrait render example',portrait],['Source and instructions','https://github.com/abhijeetagawane/cutawaylab']]){
    const a=document.createElement('a');a.href=url;a.textContent=label;links.append(a);
  }
  document.querySelector('.main footer').before(links);
  function choose(id){
    const def=mechanisms[id];
    $('title').textContent=def.title;$('short').textContent=def.short;
    $('formula').textContent=def.formula;$('terms').textContent=def.terms;$('description').textContent=def.description;
    $('timeLabel').textContent='STATIC VIEW';
    vp.innerHTML=`<svg viewBox="0 0 440 260" role="img" aria-label="Static schematic: ${def.title}" xmlns="http://www.w3.org/2000/svg"><g fill="#dbe8f3" font-size="13" font-family="system-ui" text-anchor="middle">${diagrams[id]}</g></svg>`;
    [...$('mechanisms').children].forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.id===id)));
  }
  Object.entries(mechanisms).forEach(([id,def],i)=>{
    const b=document.createElement('button');b.className='choice';b.dataset.id=id;
    const n=document.createElement('b');n.textContent=String(i+1).padStart(2,'0');
    const label=document.createElement('span');label.textContent=def.title;b.append(n,label);
    b.onclick=()=>choose(id);$('mechanisms').appendChild(b);
  });
  choose(initial);
  // Rendering tools must not mistake a static view for a valid 3D frame.
  window.cutawayLab={ready:false,error:'WebGL unavailable; 3D rendering is required.'};
  if(renderMode)vp.replaceChildren(notice);
}
