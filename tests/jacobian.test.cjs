const {test}=require("node:test"),assert=require("node:assert/strict"),J=require("../web/jacobian.js");
const S=(variables,functions,point)=>J.solve({variables,functions,point});
const near=(a,b,t=1e-10)=>assert.ok(Math.abs(a-b)<=t, a+" != "+b);
test("linear rectangular mapping",()=>{const r=S("x,y","2*x+3*y\n-x+4*y\n5*x","1,2");assert.equal(JSON.stringify(r.automatic),JSON.stringify([[2,3],[-1,4],[5,0]]));assert.equal(r.determinant,null);assert.equal(r.rank,2)});
test("symbolic and automatic agree",()=>{const r=S("x,y","sin(x*y)+exp(y)\n(x^2+1)/(y+2)\nx^y","2,3");assert.ok(r.maxSymbolicDiscrepancy<1e-12);assert.ok(r.maxFiniteDiscrepancy<1e-6)});
test("power precedence and signed exponent",()=>{const r=S("x","-x^2\n2^-x\nx^(-2)","2");near(r.automatic[0][0],-4);near(r.automatic[1][0],-Math.log(2)/4);near(r.automatic[2][0],-.25)});
test("power at negative and zero base",()=>{near(S("x","x^3","-2").automatic[0][0],12);near(S("x","x^2","0").automatic[0][0],0)});
test("polar determinant and orientation",()=>{near(S("r,t","r*cos(t)\nr*sin(t)","2,.7").determinant,2);near(S("x,y","x^2+y^2\nx*y","2,3").determinant,-10)});
test("singular and scalar rank",()=>{assert.equal(S("x,y","x+y\n2*x+2*y","1,1").rank,1);assert.equal(S("x,y","x*y","0,0").rank,0)});
test("formal symbolic without a point",()=>{const r=S("x,y","x*y","");assert.equal(r.symbolic[0][0],"y");assert.equal(r.symbolic[0][1],"x");assert.equal(r.automatic,undefined)});
test("domain and cusp handling",()=>{for(const [f,p,error] of [["abs(x)","0","nondifferentiable"],["ln(x)","0","domain"],["sqrt(x)","0","nondifferentiable"],["1/x","0","domain"],["(-2)^x","2","nondifferentiable"]])assert.throws(()=>S("x",f,p),new RegExp(error))});
test("reject executable syntax and invalid variables",()=>{for(const [v,f,p] of [["x","alert(x)","1"],["x","2x","1"],["x","x;window.location","1"],["x,x","x","1"],["x","x","Infinity"]])assert.throws(()=>S(v,f,p))});
test("trigonometric and hyperbolic chain rules",()=>{const r=S("x","asin(x)+acos(x)+atan(x)+sinh(x)+cosh(x)+tanh(x)","0.25");assert.ok(r.maxSymbolicDiscrepancy<1e-12);assert.ok(r.maxFiniteDiscrepancy<1e-6)});

test("determinant with disparate row scales",()=>{near(J.matrixInfo([[1e308,0],[0,1e-308]]).determinant,1,1e-12);const m=J.matrixInfo([[1e200,0],[0,1e200]]);assert.ok(m.determinantLog&&m.determinant===null);assert.equal(J.matrixInfo([[0,0],[0,2]]).determinant,0)});

test("adaptive finite differences near the log domain boundary",()=>{const r=S("x","ln(x)","1e-8");near(r.automatic[0][0],1e8,1e-5);assert.ok(r.finiteDifferenceStep[0][0]<1e-8);assert.ok(r.maxFiniteDiscrepancy<1e-5)});
test("symbolic overflow does not suppress automatic result",()=>{const r=S("x","1/x","1e200");assert.equal(r.evaluated[0][0],null);assert.ok(r.automatic[0][0]===0);assert.equal(r.maxSymbolicDiscrepancy,null);assert.ok(r.warnings.includes("symbolicUnavailable"))});
test("stable small inverse tangent and hyperbolic derivatives",()=>{const r=S("x","atan(x)","1e155");assert.ok(r.automatic[0][0]>0);const q=S("x","tanh(x)","360");assert.ok(q.automatic[0][0]>0)});
test("symbolic expansion bounded",()=>{assert.throws(()=>J.format(Array.from({length:20}).reduce(a=>({k:"b",v:"+",a,b:a}),{k:"v",v:"x"})),/complexity/)});
test("input size bounded",()=>{assert.throws(()=>S("x","x".repeat(5000),""),/complexity/)});
