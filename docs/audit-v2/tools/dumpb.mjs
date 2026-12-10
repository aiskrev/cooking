import fs from 'node:fs'; import YAML from 'yaml';
const R='/r'; const [a,n]=process.argv.slice(2).map(Number);
const slugs=fs.readdirSync(R).filter(s=>fs.statSync(`${R}/${s}`).isDirectory()).sort();
const fm=f=>YAML.parse(fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n').match(/^---\n([\s\S]*?)\n---/)[1]);
const ing=r=>(r.ingredients||[]).flatMap(g=>(g.title?[`[${g.title}]`]:[]).concat((g.items||[]).map(i=>`${i.amount??''} ${i.unit??''} ${i.name}${i.optional?' (опц.)':''}${i.note?' – '+i.note:''}`.replace(/\s+/g,' ').trim())));
const t=x=>typeof x==='string'?x:(x?.text||'');
function show(r){const o=[]; o.push(`T: ${r.title}`,`D: ${r.description}`,`I: ${r.intro}`,`ING: ${ing(r).join(' | ')}`,`prep ${r.prepTime} cook ${r.cookTime} rest ${r.restTime??''} serv ${r.servings}`);
 (r.steps||[]).forEach((s,i)=>o.push(`S${i+1}: ${s.title?s.title+' – ':''}${s.text}`)); (r.tips||[]).forEach((x,i)=>o.push(`TIP${i+1}: ${t(x)}`));
 for(const k of ['mise','technique','temperature','balance','plating','serving','storage','mistakes','substitutions']) if(r[k]) o.push(`${k}: ${Array.isArray(r[k])?r[k].map(t).join(' / '):typeof r[k]==='object'?JSON.stringify(r[k]):r[k]}`);
 return o.join('\n');}
for(const s of slugs.slice(a,a+n)){const dir=`${R}/${s}`;console.log(`\n######## ${slugs.indexOf(s)} ${s}`);console.log('--BG\n'+show(fm(`${dir}/index.md`)));console.log('--EN\n'+show(fm(`${dir}/index.en.md`)));}
