/* Che2str extra: SMILES -> molfile (PubChem, then NCI CACTUS). Kept in its own file so a bug here is easy to find.
   Used by index.html: window.CHE2X.mol(text) returns [molfile,"SMILES"] when the text is a SMILES string, otherwise null. */
(function(){
  var TOK=/^(?:\[[^\]\s]+\]|Br|Cl|[BCNOPSFI]|[bcnops]|[=#$\-+\/\\:.()@]|\d|%\d\d)+$/;
  function clean(s){return String(s||"").trim().replace(/^smiles\s*[:=]\s*/i,"")}
  function isSmiles(s){var t=clean(s);return t.length>=2&&!/\s/.test(t)&&TOK.test(t)&&/[A-Za-z]/.test(t)}
  async function viaPubChem(smi){
    var r=await fetch("https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/SDF",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:"smiles="+encodeURIComponent(smi)});
    if(!r.ok)throw new Error("PubChem "+r.status);
    var t=await r.text();if(t.indexOf("M  END")<0)throw new Error("PubChem: no structure");return t.split("M  END")[0]+"M  END\n"}
  async function viaCactus(smi){
    var r=await fetch("https://cactus.nci.nih.gov/chemical/structure/"+encodeURIComponent(smi)+"/file?format=sdf");
    if(!r.ok)throw new Error("CACTUS "+r.status);
    var t=await r.text();if(t.indexOf("M  END")<0)throw new Error("CACTUS: no structure");return t.split("M  END")[0]+"M  END\n"}
  async function mol(text){
    if(!isSmiles(text))return null;
    var smi=clean(text),errs=[];
    try{return [await viaPubChem(smi),"SMILES (PubChem)"]}catch(e){errs.push(e.message)}
    try{return [await viaCactus(smi),"SMILES (CACTUS)"]}catch(e){errs.push(e.message)}
    throw new Error("SMILES se structure nahi bana ("+errs.join(" | ")+"). SMILES check karo ya internet dekho.")}
  window.CHE2X={isSmiles:isSmiles,mol:mol,version:1};
})();
