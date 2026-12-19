const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");const root=path.resolve(__dirname,".."),cfg=require("../site/catalog.json");const urls=[];for(const l of cfg.langs)for(const m of [null,...cfg.catalog]){const u="/"+(l==="en"?"":l+"/")+(m?m[1]+"/":"");urls.push(u);test(l+" "+(m?m[0]:"home"),()=>{const html=fs.readFileSync(path.join(root,"web",u,"index.html"),"utf8");assert.ok(html.includes('lang="'+l+'"'));assert.ok(html.includes('rel="canonical" href="'+cfg.origin+u+'"'));assert.equal((html.match(/<h1>/g)||[]).length,1);const homeLink=html.match(/<a class="site-home"[^>]*>[\s\S]*?<\/a>/)?.[0];assert.ok(homeLink);assert.ok(homeLink.includes('href="/'+(l==="en"?"":l+"/")+'"'));assert.ok(homeLink.includes('aria-label="'));assert.ok(homeLink.includes("<svg "));assert.ok(!homeLink.includes(">CMVI<"));assert.equal(homeLink.includes('aria-current="page"'),!m);assert.ok(html.includes('class="brand-mark" href="https://kramarenko.info/"'));for(const a of cfg.langs)assert.ok(html.includes('hreflang="'+a+'"'));if(m){assert.ok(html.includes('data-method="'+m[0]+'"'));assert.ok(html.includes('data-static="true"'))}for(const v of html.matchAll(/href="(\/[^"]*\/)"/g))assert.ok(fs.existsSync(path.join(root,"web",v[1],"index.html")))})}test("sitemap",()=>{let s=fs.readFileSync(path.join(root,"web/sitemap.xml"),"utf8");assert.equal((s.match(/<loc>/g)||[]).length,urls.length+1);for(const u of urls)assert.ok(s.includes("<loc>"+cfg.origin+u+"</loc>"))});

test("translation coverage",()=>{const i18n=fs.readFileSync(path.join(root,"web/i18n.js"),"utf8");const dictionaries=[...i18n.matchAll(/const\s+\w+\s*=\s*(\{"en":\{.*?\}\})(?=;)/g)].map(m=>JSON.parse(m[1]));assert.ok(dictionaries.length>0);for(const dictionary of dictionaries){assert.ok(dictionary.es);for(const key of Object.keys(dictionary.en)){assert.ok(typeof dictionary.es[key]==="string"&&dictionary.es[key].length>0,key);const tokens=s=>(s.match(/\{\d+\}/g)||[]).sort().join(",");assert.equal(tokens(dictionary.es[key]),tokens(key),key)}}for(const values of [...Object.values(cfg.labels),...Object.values(cfg.pitfalls),...cfg.groups,...cfg.catalog.flatMap(m=>[m[3],m[4]])])assert.equal(values.length,cfg.langs.length);const examples=require("../site/examples.json");for(const values of [...Object.values(examples.labels),...Object.values(examples.notes)])assert.equal(values.length,cfg.langs.length);});

test("related methods graph and localized links",()=>{const ids=new Set(cfg.catalog.map(m=>m[0]));const incoming=new Map([...ids].map(id=>[id,0]));assert.equal(Object.keys(cfg.relatedMethods).length,ids.size);for(const m of cfg.catalog){const links=cfg.relatedMethods[m[0]];assert.ok(links.length>=2);assert.equal(new Set(links).size,links.length);for(const target of links){assert.ok(ids.has(target)&&target!==m[0]);incoming.set(target,incoming.get(target)+1)}}for(const [id,n] of incoming)assert.ok(n>=2,id+" has fewer than two related inlinks");for(const l of cfg.langs){const prefix="/"+(l==="en"?"":l+"/");const home=fs.readFileSync(path.join(root,"web",prefix,"index.html"),"utf8");for(const group of cfg.groupIds)assert.ok(home.includes('id="'+group+'"'));for(const m of cfg.catalog){const html=fs.readFileSync(path.join(root,"web",prefix+m[1]+"/","index.html"),"utf8");const nav=html.split('<nav class="related-methods">')[1]?.split('</nav>')[0];assert.ok(nav);const actual=[...nav.matchAll(/href="([^"]+)"/g)].map(x=>x[1]);const expected=cfg.relatedMethods[m[0]].map(id=>prefix+cfg.catalog.find(n=>n[0]===id)[1]+"/").concat(prefix);assert.equal(JSON.stringify(actual),JSON.stringify(expected));assert.ok(html.includes('href="'+prefix+'#'+cfg.groupIds[m[2]]+'"'));}}});

test("Jacobian localized UI and static route integration",()=>{for(const [i,l] of cfg.langs.entries()){const prefix="/"+(l==="en"?"":l+"/");const h=fs.readFileSync(path.join(root,"web",prefix,"jacobian-matrix/index.html"),"utf8");for(const id of ["j-vars","j-functions","j-point","jacobian-labels","form","output","report"])assert.equal(h.split('id="'+id+'"').length-1,1);assert.ok(h.includes('/jacobian.js')&&h.includes('/jacobian-ui.js')&&!h.includes('/app.js'));const labels=JSON.parse(h.split('id="jacobian-labels">')[1].split("</script>")[0]);for(const [key,values] of Object.entries(cfg.jacobianUi)){assert.equal(values.length,cfg.langs.length);assert.equal(labels[key],values[i]);assert.ok(labels[key])}}});

test("English Jacobi guide has an independent canonical and links to the original calculator",()=>{
  const guide="/jacobi-method/step-by-step/";
  const read=p=>fs.readFileSync(path.join(root,"web",p),"utf8");
  const page=read(guide+"index.html");
  const calc=read("jacobi-method/index.html");
  assert.ok(calc.includes("<title>Jacobi method calculator with steps | CMVI</title>"));
  assert.ok(calc.includes('href="'+guide+'"'));
  assert.ok(page.includes('rel="canonical" href="'+cfg.origin+guide+'"'));
  assert.equal((page.match(/<h1>/g)||[]).length,1);
  assert.ok(!page.includes("hreflang="));
  assert.ok(page.includes('href="/jacobi-method/#form"'));
  assert.ok(read("sitemap.xml").includes("<url><loc>"+cfg.origin+guide+"</loc></url>"));
  for(const [,url] of page.matchAll(/(?:href|src)="(\/[^"]*)"/g)){
    const file=url.split(/[?#]/)[0];
    assert.ok(fs.existsSync(path.join(root,"web",file,file.endsWith("/")?"index.html":"")),file);
  }
});

test("Jacobi walkthrough rows follow the preset and give the max absolute residual",()=>{
  const preset=require("../site/examples.json").methods.jacobi[0];
  assert.equal(preset.id,"basic");
  assert.equal(preset.inputs.matrix,"4 1\n2 3");
  assert.equal(preset.inputs.rhs,"6 8");
  assert.equal(preset.inputs.initial,"");
  const html=fs.readFileSync(path.join(root,"web/jacobi-method/step-by-step/index.html"),"utf8");
  const rows=[...html.matchAll(/<th scope="row">(\d+)<\/th><td>([\d/]+)<\/td><td>([\d/]+)<\/td><td>([\d/]+)<\/td>/g)];
  const value=s=>{const [n,d=1]=s.split("/");return Number(n)/Number(d)};
  let x=0,y=0;
  assert.equal(rows.length,4);
  rows.forEach(([,k,a,b,r],i)=>{
    assert.equal(Number(k),i);
    const residual=Math.max(Math.abs(6-4*x-y),Math.abs(8-2*x-3*y));
    for(const [actual,expected] of [[a,x],[b,y],[r,residual]])assert.ok(Math.abs(value(actual)-expected)<1e-12);
    [x,y]=[(6-y)/4,(8-2*x)/3];
  });
});
