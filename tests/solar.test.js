const test=require("node:test");
const assert=require("node:assert/strict");
const S=require("../solar.js");
test("solar noon is higher in summer at 40° north",()=>{
  assert.ok(S.sun(40,"2026-06-21",720).altitude>S.sun(40,"2026-12-21",720).altitude);
});
test("morning and afternoon have opposite east components",()=>{
  assert.ok(S.sun(40,"2026-06-21",540).east>0);
  assert.ok(S.sun(40,"2026-06-21",900).east<0);
});
test("night produces no direct shadow",()=>{
  const sun=S.sun(60,"2026-12-21",360);
  assert.ok(sun.up<0);
  assert.deepEqual(S.shadow({type:"tree",x:100,y:100,radius:2,height:5},sun),[]);
});
test("a projected building shadow covers a seat",()=>{
  const building={type:"building",x:200,y:100,width:4,depth:4,height:5};
  const sun={up:Math.SQRT1_2,east:Math.SQRT1_2,north:0};
  const report=S.report([building,{type:"seat",id:"a",x:150,y:100},{type:"seat",id:"b",x:300,y:100}],sun);
  assert.deepEqual(report.seats,[{id:"a",shaded:true},{id:"b",shaded:false}]);
  assert.ok(report.percent>0);
});
test("empty plans have zero shade",()=>assert.equal(S.report([],S.sun(40,"2026-06-21",720)).percent,0));
