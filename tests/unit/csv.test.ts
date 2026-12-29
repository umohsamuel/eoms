import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";

describe("CSV", () => {
  it("quotes only what needs it", () => {
    expect(toCsv([["plain", 'say "hi"', "one, two", "a\nb", null, -0.12]])).toBe(
      'plain,"say ""hi""","one, two","a\nb",,-0.12\r\n',
    );
  });

  it("stops a spreadsheet from running text as a formula", () => {
    expect(toCsv([["=1+1", "@cmd", "-2+3"]])).toBe("'=1+1,'@cmd,'-2+3\r\n");
  });
});
