/* Multivariable expression parser, symbolic and forward-mode differentiation.
 * Real-valued expressions only; no eval or external runtime dependencies. */
(function(root,factory){const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.cmviJacobian=api})(typeof globalThis!=="undefined"?globalThis:this,()=>{
"use strict";
const fail=code=>{throw new Error(code)}, finite=x=>{if(!Number.isFinite(x))fail("range");return x};
const funcs=new Set(["sin","cos","tan","exp","ln","log","sqrt","abs","sinh","cosh","tanh","asin","acos","atan"]);
const N=v=>({k:"n",v}),V=v=>({k:"v",v}),C=(v,a)=>({k:"f",v,a}),B=(v,a,b)=>({k:"b",v,a,b});
const is=(a,v)=>a.k==="n"&&a.v===v;
function binary(op,a,b){if(op==="+"&&is(a,0))return b;if((op==="+"||op==="-")&&is(b,0))return a;if(op==="*"&&(is(a,0)||is(b,0)))return N(0);if(op==="*"&&is(a,1))return b;if((op==="*"||op==="/")&&is(b,1))return a;if(op==="^"&&is(b,1))return a;return B(op,a,b)}
const add=(a,b)=>binary("+",a,b),sub=(a,b)=>binary("-",a,b),mul=(a,b)=>binary("*",a,b),div=(a,b)=>binary("/",a,b),pow=(a,b)=>binary("^",a,b),neg=a=>mul(N(-1),a);
function parse(source,variables){
 if(typeof source!=="string"||!source.trim()||source.length>500)fail("syntax");
 let tokens=[],i=0;while(i<source.length){if(/\s/.test(source[i])){i++;continue}const m=source.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|^[A-Za-z][A-Za-z0-9_]*|^[+\-*/^()]/);if(!m)fail("syntax");tokens.push(m[0]);i+=m[0].length;if(tokens.length>250)fail("complexity")}
 let p=0,depth=0;const peek=()=>tokens[p],take=()=>tokens[p++],accept=x=>peek()===x&&(p++,true),expect=x=>{if(!accept(x))fail("syntax")};
 function guard(f){if(++depth>60)fail("complexity");try{return f()}finally{depth--}}
 function atom(){return guard(()=>{if(accept("(")){let a=sum();expect(")");return a}const t=take();if(t===undefined)fail("syntax");if(/^(?:\d|\.)/.test(t))return N(finite(Number(t)));if(t==="pi")return N(Math.PI);if(t==="e")return N(Math.E);if(funcs.has(t)){expect("(");let a=sum();expect(")");return C(t,a)}if(variables.includes(t))return V(t);fail("syntax")})}
 function power(){const a=atom();return accept("^")?B("^",a,unary()):a}
 function unary(){return guard(()=>accept("+")?unary():accept("-")?B("*",N(-1),unary()):power())}
 function product(){let a=unary();while(peek()==="*"||peek()==="/"){const op=take();a=B(op,a,unary())}return a}
 function sum(){let a=product();while(peek()==="+"||peek()==="-"){const op=take();a=B(op,a,product())}return a}
 const a=sum();if(p!==tokens.length)fail("syntax");return a
}
const depends=(a,x)=>a.k==="v"?a.v===x:a.k==="n"?false:depends(a.a,x)||(a.k==="b"&&depends(a.b,x));
function constant(a){return a.k==="n"||(a.k==="b"&&constant(a.a)&&constant(a.b))||(a.k==="f"&&constant(a.a))}
function fvalue(f,x){if((f==="ln"||f==="log")&&x<=0||f==="sqrt"&&x<0||(f==="asin"||f==="acos")&&Math.abs(x)>1)fail("domain");if(f==="tan"&&Math.abs(Math.cos(x))<8*Number.EPSILON)fail("domain");return finite((f==="ln"||f==="log"?Math.log:Math[f])(x))}
function powerValue(a,b){if(a===0&&b<=0||a<0&&!Number.isInteger(b))fail("domain");return finite(a**b)}
function value(a,p){switch(a.k){case "n":return a.v;case "v":return finite(p[a.v]);case "f":return fvalue(a.v,value(a.a,p));case "b":{const x=value(a.a,p),y=value(a.b,p);if(a.v==="/"){if(y===0)fail("domain");return finite(x/y)}if(a.v==="^")return powerValue(x,y);return finite(a.v==="+"?x+y:a.v==="-"?x-y:x*y)}default:fail("syntax")}}
function slope(f,x){switch(f){case "sin":return Math.cos(x);case "cos":return -Math.sin(x);case "tan":return 1/Math.cos(x)**2;case "exp":return Math.exp(x);case "ln":case "log":return 1/x;case "sqrt":if(x===0)fail("nondifferentiable");return 1/(2*Math.sqrt(x));case "abs":if(x===0)fail("nondifferentiable");return Math.sign(x);case "sinh":return Math.cosh(x);case "cosh":return Math.sinh(x);case "tanh":{const q=Math.exp(-2*Math.abs(x));return 4*q/(1+q)**2}case "asin":case "acos":if(Math.abs(x)===1)fail("nondifferentiable");return (f==="asin"?1:-1)/Math.sqrt(1-x*x);case "atan":{const q=Math.abs(x);if(q>1){const r=1/q;return r*r/(1+r*r)}return 1/(1+x*x)}default:fail("syntax")}}
function symbolicSlope(f,a){switch(f){case "sin":return C("cos",a);case "cos":return neg(C("sin",a));case "tan":return div(N(1),pow(C("cos",a),N(2)));case "exp":return C("exp",a);case "ln":case "log":return div(N(1),a);case "sqrt":return div(N(1),mul(N(2),C("sqrt",a)));case "abs":return div(a,C("abs",a));case "sinh":return C("cosh",a);case "cosh":return C("sinh",a);case "tanh":return div(N(1),pow(C("cosh",a),N(2)));case "asin":case "acos":return div(N(f==="asin"?1:-1),C("sqrt",sub(N(1),pow(a,N(2)))));case "atan":return div(N(1),add(N(1),pow(a,N(2))));default:fail("syntax")}}
function derivative(a,x,rules){if(!depends(a,x)){rules.add("constant");return N(0)}if(a.k==="v"){rules.add("variable");return N(1)}const u=a.a,du=derivative(u,x,rules);if(a.k==="f"){rules.add("chain");return mul(symbolicSlope(a.v,u),du)}const v=a.b,dv=derivative(v,x,rules);switch(a.v){case "+":case "-":rules.add("sum");return a.v==="+"?add(du,dv):sub(du,dv);case "*":rules.add("product");return add(mul(du,v),mul(u,dv));case "/":rules.add("quotient");return div(sub(mul(du,v),mul(u,dv)),pow(v,N(2)));case "^":rules.add("power");if(constant(v)){const k=value(v,{});return k===0?N(0):k===1?du:mul(mul(N(k),pow(u,N(k-1))),du)}rules.add("logPower");return mul(pow(u,v),add(mul(dv,C("ln",u)),div(mul(v,du),u)));default:fail("syntax")}}
function format(a){const parts=[];let length=0;function emit(t){length+=t.length;if(length>12000)fail("complexity");parts.push(t)}function walk(x){if(x.k==="n"||x.k==="v"){emit(String(x.v));return}if(x.k==="f"){emit(x.v+"(");walk(x.a);emit(")");return}emit("(");walk(x.a);emit(" "+x.v+" ");walk(x.b);emit(")")}walk(a);return parts.join("")}
function dual(a,p,vars){const zero=()=>vars.map(()=>0);if(a.k==="n")return {v:a.v,d:zero()};if(a.k==="v")return {v:p[a.v],d:vars.map(x=>+(x===a.v))};let u=dual(a.a,p,vars);
 if(a.k==="f"){const v=fvalue(a.v,u.v);if(constant(a.a))return {v,d:zero()};const s=finite(slope(a.v,u.v));return {v,d:u.d.map(d=>finite(s*d))}}
 const w=dual(a.b,p,vars),x=u.v,y=w.v;let v,d;
 switch(a.v){case "+":v=x+y;d=u.d.map((z,i)=>z+w.d[i]);break;case "-":v=x-y;d=u.d.map((z,i)=>z-w.d[i]);break;case "*":v=x*y;d=u.d.map((z,i)=>z*y+x*w.d[i]);break;case "/":if(y===0)fail("domain");v=x/y;d=u.d.map((z,i)=>(z-v*w.d[i])/y);break;case "^":v=powerValue(x,y);if(constant(a.b)){if(y===0)d=zero();else if(y===1)d=u.d.slice();else {if(x===0&&!Number.isInteger(y))fail("nondifferentiable");const q=finite(y*powerValue(x,y-1));d=u.d.map(z=>q*z)}}else{if(x<=0)fail("nondifferentiable");d=u.d.map((z,i)=>v*(w.d[i]*Math.log(x)+y*z/x))}break;default:fail("syntax")}
 return {v:finite(v),d:d.map(finite)}
}
function matrixInfo(A){const m=A.length,n=A[0].length;const scale=Math.max(...A.flat().map(Math.abs));if(scale===0)return {rank:0,determinant:m===n?0:null,rankTolerance:0};const M=A.map(r=>r.map(x=>x/scale));const tol=Number.EPSILON*Math.max(m,n)*32;let rank=0;for(let j=0;j<n&&rank<m;j++){let k=rank;for(let i=rank+1;i<m;i++)if(Math.abs(M[i][j])>Math.abs(M[k][j]))k=i;const pivot=M[k][j];if(Math.abs(pivot)<=tol)continue;if(k!==rank){[M[k],M[rank]]=[M[rank],M[k]];}const d=M[rank][j];for(let i=rank+1;i<m;i++){let f=M[i][j]/d;for(let q=j+1;q<n;q++)M[i][q]-=f*M[rank][q];M[i][j]=0}rank++}
 // Determinant computed separately without the numerical rank cutoff.
 let determinant=null,determinantLog=null;if(m===n){const rowScales=A.map(r=>Math.max(...r.map(Math.abs)));const D=A.map((r,i)=>r.map(x=>rowScales[i]?x/rowScales[i]:0));let s=1,log=rowScales.reduce((v,x)=>v+(x?Math.log(x):0),0),zero=rowScales.some(x=>x===0);for(let j=0;!zero&&j<n;j++){let k=j;for(let i=j+1;i<n;i++)if(Math.abs(D[i][j])>Math.abs(D[k][j]))k=i;if(D[k][j]===0){zero=true;break}if(k!==j){[D[j],D[k]]=[D[k],D[j]];s=-s}let d=D[j][j];s*=Math.sign(d);log+=Math.log(Math.abs(d));for(let i=j+1;i<n;i++){let f=D[i][j]/d;for(let q=j+1;q<n;q++)D[i][q]-=f*D[j][q];D[i][j]=0}}if(zero)determinant=0;else{let v=s*Math.exp(log);if(Number.isFinite(v)&&v!==0)determinant=v;else determinantLog={sign:s,logAbs:log}}}
 return {rank,determinant,determinantLog,rankTolerance:tol,rankScale:scale}
}
function solve(input){
 if(String(input.variables??"").length>256||String(input.functions??"").length>4096||String(input.point??"").length>256)fail("complexity");
 const vars=String(input.variables??"").trim().split(/[\s,]+/),expressions=String(input.functions??"").split(/\r?\n|;/).map(s=>s.trim()).filter(Boolean);
 if(vars.length<1||vars.length>8||new Set(vars).size!==vars.length||vars.some(x=>!/^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(x)||funcs.has(x)||x==="pi"||x==="e"))fail("variables");
 if(expressions.length<1||expressions.length>8)fail("functions");
 const ast=expressions.map(s=>parse(s,vars)),symbolic=[],rules=[],derivatives=[];
 for(const a of ast){const row=[],rr=[],dd=[];for(const x of vars){let used=new Set(),d=derivative(a,x,used),s=format(d);if(s.length>12000)fail("complexity");row.push(s);rr.push([...used]);dd.push(d)}symbolic.push(row);rules.push(rr);derivatives.push(dd)}
 const result={variables:vars,functions:expressions,symbolic,rules,dimensions:[expressions.length,vars.length]};
 const raw=String(input.point??"").trim();if(!raw)return result;
 const parts=raw.split(/[\s,]+/);if(parts.length!==vars.length||parts.some(s=>!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)||!Number.isFinite(Number(s))))fail("point");
 const numbers=parts.map(Number),point=Object.fromEntries(vars.map((x,i)=>[x,numbers[i]]));
 const automatic=ast.map(a=>dual(a,point,vars));result.point=numbers;result.values=automatic.map(a=>a.v);result.automatic=automatic.map(a=>a.d);const warnings=new Set();result.evaluated=derivatives.map(row=>row.map(d=>{try{return value(d,point)}catch(e){if(!["range","domain"].includes(e.message))throw e;warnings.add("symbolicUnavailable");return null}}));
 const err=(a,b)=>{const scale=Math.max(1,Math.abs(a),Math.abs(b));return Math.abs(a/scale-b/scale)};
 function central(a,x,f0){let h=Math.cbrt(Number.EPSILON)*Math.max(1,Math.abs(point[x])),prev=null,best=null,bestError=Infinity,first=null;
  for(let k=0;k<18;k++,h/=4){const lo=point[x]-h,hi=point[x]+h;if(lo===point[x]||hi===point[x])break;
   try{if(!Number.isFinite(lo)||!Number.isFinite(hi))continue;const f1=value(a,{...point,[x]:lo}),f2=value(a,{...point,[x]:hi}),left=finite((f0-f1)/(point[x]-lo)),right=finite((f2-f0)/(hi-point[x])),v=finite((f2-f1)/(hi-lo)),sample={v,h,left,right};if(!first)first=sample;
    if(prev){const change=err(v,prev.v);if(change<bestError){bestError=change;best=sample}if(change<=1e-7)break;if(change>bestError*8&&bestError<1e-4)break}prev=sample;
   }catch(e){if(!["domain","range"].includes(e.message))throw e;prev=null}
  }
  const chosen=best||first;if(!chosen){warnings.add("finiteUnavailable");return {v:null,h:null}}if(err(chosen.left,chosen.right)>0.001)warnings.add("oneSided");return chosen
 }
 const samples=ast.map((a,i)=>vars.map(x=>central(a,x,automatic[i].v)));result.finiteDifference=samples.map(row=>row.map(c=>c.v));result.finiteDifferenceStep=samples.map(row=>row.map(c=>c.h));
 result.maxSymbolicDiscrepancy=null;result.maxFiniteDiscrepancy=null;
 for(let i=0;i<ast.length;i++)for(let j=0;j<vars.length;j++){const d=result.automatic[i][j],s=result.evaluated[i][j],f=result.finiteDifference[i][j];if(s!==null)result.maxSymbolicDiscrepancy=Math.max(result.maxSymbolicDiscrepancy??0,err(d,s));if(f!==null)result.maxFiniteDiscrepancy=Math.max(result.maxFiniteDiscrepancy??0,err(d,f))}
 if(result.maxSymbolicDiscrepancy!==null&&result.maxSymbolicDiscrepancy>1e-9)warnings.add("symbolicDisagreement");if(result.maxFiniteDiscrepancy!==null&&result.maxFiniteDiscrepancy>1e-4)warnings.add("finiteDisagreement");
 Object.assign(result,matrixInfo(result.automatic));result.warnings=[...warnings];return result
}
return {parse,value,derivative,dual,format,solve,matrixInfo};
});
