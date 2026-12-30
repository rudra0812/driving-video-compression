const el=id=>document.getElementById(id);
const fields=[['Archive bytes',131138,250000,1],['Label disagreement %',.428576,1,.000001],['Pose error (MSE)',.00572887,.01,.00000001]];
fields.forEach(([title,v,max,step],i)=>{
  el('sliders').insertAdjacentHTML('beforeend','<div class="row" style="margin-top:15px"><label for="r'+i+'">'+title+'</label><output id="o'+i+'"></output></div><input type="range" id="r'+i+'" min="0" max="'+max+'" step="'+step+'" value="'+v+'">');
  el('r'+i).oninput=calculate;
});
function calculate(){
  const [b,s,p]=fields.map((_,i)=>{const v=Number(el('r'+i).value);el('o'+i).textContent=i?v:bFormat(v);return v});
  const j=s+Math.sqrt(10*p)+25*b/37545489;
  el('score').textContent=j.toFixed(4);
  el('gap').textContent=Math.abs(j-.065).toFixed(4)+(j>=.065?' above':' below')+' the 0.065 target';
}
function bFormat(n){return n.toLocaleString('en-US')}
el('reset').onclick=()=>{fields.forEach((f,i)=>el('r'+i).value=f[1]);calculate()};calculate()
