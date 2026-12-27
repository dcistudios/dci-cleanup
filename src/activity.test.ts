import { expect, test } from "bun:test";
import { classify } from "./activity";
test("activity overrides incomplete scan", () => {
  expect(classify([{complete:false,timestamps:[200]}],100)).toEqual({state:"active",last:200});
});
test("missing evidence is unknown", () => {
  expect(classify([{complete:false,timestamps:[]}],100)).toEqual({state:"unknown"});
  expect(classify([],100)).toEqual({state:"unknown"});
});
test("complete empty scan is inactive", () => {
  expect(classify([{complete:true,timestamps:[]}],100)).toEqual({state:"inactive"});
});
