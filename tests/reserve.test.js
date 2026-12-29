import { test } from "node:test";
import assert from "node:assert/strict";
import { reserveDelay } from "../site/reserve.js";
test("protected water remains excluded during delayed refill", ()=>{
  const r=reserveDelay([150,4],[[25]],50,1);
  assert.equal(r.protectedAmount,5000);
  assert.equal(r.usable,10000);
  assert.equal(r.scheduledBalance,0);
  assert.equal(r.additionalWater,2500);
  assert.equal(r.fullDays,4);
  assert.equal(r.firstUncoveredDay,5);
});
test("zero-day delay and zero reserve preserve old calculation",()=>{
  const r=reserveDelay([120,4],[[18],[15]],0,0);
  assert.equal(r.scheduledBalance,-1200);
  assert.equal(r.delayedBalance,-1200);
  assert.equal(r.additionalWater,1200);
});
test("no shortfall at exact depletion, fully protected amount means no usable water",()=>{
  assert.equal(reserveDelay([100,4],[[25]],0,0).firstUncoveredDay,null);
  assert.equal(reserveDelay([100,4],[[25]],100,0).firstUncoveredDay,1);
});
test("fractional quantities are exact in hundredths",()=>{
  assert.equal(reserveDelay(["1.00",3],[["0.30"]],"0.10",0).delayedBalance,0);
});
test("reject excess reserve, malformed or negative delay, zero daily use",()=>{
  for(const r of [151,-1,".001","NaN"]) assert.throws(()=>reserveDelay([150,4],[[25]],r,1));
  for(const d of [366,-1,1.5,"","1e2"]) assert.throws(()=>reserveDelay([150,4],[[25]],50,d));
  assert.throws(()=>reserveDelay([150,4],[[0]],50,1));
});
