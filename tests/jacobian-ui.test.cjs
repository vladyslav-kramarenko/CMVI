// Lightweight event/DOM integration test, not a browser rendering test.
const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const J=require("../web/jacobian.js"),catalog=require("../site/catalog.json"),examples=require("../site/examples.json").methods;
const ui=fs.readFileSync(path.join(__dirname,"../web/jacobian-ui.js"),"utf8");
function fixture(lang="en"){
 class Element {
  constructor(tag="div"){this.tag=tag;this.children=[];this.attrs={};this.listeners={};this.style={};this.value="";this.hidden=false;this.disabled=false;this._text=""}
  get lastChild(){return this.children.at(-1)}
  set textContent(s){this._text=String(s);this.children=[]}get textContent(){return this._text+this.children.map(x=>x.textContent).join("")}
  append(...items){this.children.push(...items)}replaceChildren(...items){this._text="";this.children=items}
  setAttribute(k,v){this.attrs[k]=String(v)}removeAttribute(k){delete this.attrs[k]}createTHead(){let n=new Element("thead");this.append(n);return n}createTBody(){let n=new Element("tbody");this.append(n);return n}
  insertRow(){let n=new Element("tr");this.append(n);return n}insertCell(){let n=new Element("td");this.append(n);return n}
  cloneNode(deep){let n=new Element(this.tag);n._text=this._text;n.attrs={...this.attrs};if(deep)n.children=this.children.map(x=>x.cloneNode(true));return n}
  addEventListener(type,fn){(this.listeners[type]??=[]).push(fn)}fire(type){for(const f of this.listeners[type]||[])f({preventDefault(){}})}click(){this.fire("click")}scrollIntoView(){}focus(){}
 }
 const ids=Object.fromEntries(["form","jacobian-labels","j-vars","j-functions","j-point","report","output","report-body","export","save-report","print","example-select","example-loaded","reset"].map(id=>[id,new Element()]));
 ids["example-select"].value="basic";const i=catalog.langs.indexOf(lang),labels=Object.fromEntries(Object.entries(catalog.jacobianUi).map(([k,v])=>[k,v[i]]));labels.report="Report";ids["jacobian-labels"].textContent=JSON.stringify(labels);
 const document={getElementById:id=>ids[id],createElement:t=>new Element(t),createElementNS:(n,t)=>new Element(t),querySelectorAll:()=>[],documentElement:{lang}};
 const events=[],window={cmviJacobian:J,cmviExamples:examples,vkAnalytics:{track:(name,params)=>events.push({name,params})},addEventListener(){},print(){events.push({name:"print"})}};
 new Function("document","window","sessionStorage","location",ui)(document,window,{getItem:()=>null},{pathname:"/jacobian-matrix/"});
 return {ids,labels,events}
}
test("Jacobian form loads and solves a worked example",()=>{const {ids,labels,events}=fixture();assert.equal(ids["j-vars"].value,"x,y");ids.form.fire("submit");for(const key of ["symbolic","automatic","finiteStep","visual"])assert.ok(ids.output.textContent.includes(labels[key]),key+" missing: "+ids.output.textContent);assert.equal(ids.report.hidden,false);assert.equal(ids.export.disabled,false);assert.ok(events.some(e=>e.name==="solve"));ids.print.click();assert.ok(events.some(e=>e.name==="print"));ids.form.fire("input");assert.equal(ids.export.disabled,true);assert.equal(ids.report.hidden,true)});
test("Jacobian localized errors and rectangular result",()=>{const {ids,labels,events}=fixture("es");ids["example-select"].value="cusp";ids["example-select"].fire("change");ids.form.fire("submit");assert.ok(ids.output.textContent.includes(labels.nondifferentiable),ids.output.textContent);assert.equal(ids.export.disabled,true);assert.ok(events.some(e=>e.name==="calculation_error"));ids["example-select"].value="rectangular";ids["example-select"].fire("change");ids.form.fire("submit");assert.ok(ids.output.textContent.includes(labels.rectangular),ids.output.textContent);assert.ok(!ids.output.textContent.includes(labels.visual));assert.equal(ids.export.disabled,false)});
test("Jacobian symbolic-only and invalid-input state",()=>{const {ids,labels}=fixture();ids["j-point"].value="";ids.form.fire("submit");assert.ok(ids.output.textContent.includes(labels.symbolicOnly),ids.output.textContent);assert.ok(!ids.output.textContent.includes(labels.automatic));ids["j-vars"].value="x,x";ids.form.fire("submit");assert.ok(ids.output.textContent.includes(labels.invalidVariables),ids.output.textContent);assert.equal(ids.export.disabled,true);assert.equal(ids.report.hidden,true)});
