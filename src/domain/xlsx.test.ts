import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { columnName, excelDate, sheetName, xlsxWorkbook, xmlText } from "./xlsx";

const files = (bytes: Uint8Array) => Object.fromEntries(Object.entries(unzipSync(bytes)).map(([k, v]) => [k, strFromU8(v)]));

describe("xlsxWorkbook", () => {
  const book = files(
    xlsxWorkbook({
      name: "PO 12",
      rightToLeft: true,
      columns: [
        { header: "מק״ט", width: 24 },
        { header: "Unit USD", width: 12, decimals: true },
        { header: "נרשם", width: 20 },
      ],
      rows: [
        ["am-4692 <1/2\" hex & more>", 12.5, new Date("2026-12-09T08:30:00Z")],
        [null, Number.NaN, undefined],
      ],
    }),
  );

  it("holds the parts Excel needs", () => {
    expect(Object.keys(book).sort()).toEqual(
      ["[Content_Types].xml", "_rels/.rels", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/workbook.xml", "xl/worksheets/sheet1.xml"].sort(),
    );
    expect(book["xl/workbook.xml"]).toContain(`<sheet name="PO 12" sheetId="1" r:id="rId1"/>`);
  });

  it("writes the header in bold, text escaped, numbers and dates as values", () => {
    const sheet = book["xl/worksheets/sheet1.xml"];
    expect(sheet).toContain(`<sheetView workbookViewId="0" rightToLeft="1"/>`);
    expect(sheet).toContain(`<col min="2" max="2" width="12" customWidth="1"/>`);
    expect(sheet).toContain(`<c r="A1" t="inlineStr" s="1"><is><t xml:space="preserve">מק״ט</t></is></c>`);
    expect(sheet).toContain(`<t xml:space="preserve">am-4692 &lt;1/2&quot; hex &amp; more&gt;</t>`);
    expect(sheet).toContain(`<c r="B2" s="2"><v>12.5</v></c>`);
    expect(sheet).toContain(`<c r="C2" s="3"><v>${excelDate(new Date("2026-12-09T08:30:00Z"))}</v></c>`);
    // Empty and non-finite cells are left out; the row stays.
    expect(sheet).toContain(`<row r="3"></row>`);
  });
});

describe("helpers", () => {
  it("names columns like Excel", () => {
    expect([0, 25, 26, 27, 701, 702].map(columnName)).toEqual(["A", "Z", "AA", "AB", "ZZ", "AAA"]);
  });

  it("counts days from 1899-12-30", () => {
    expect(excelDate(new Date("1970-01-01T00:00:00Z"))).toBe(25569);
    expect(excelDate(new Date("2026-12-09T12:00:00Z"))).toBe(46365.5);
  });

  it("keeps sheet names within Excel's rules", () => {
    expect(sheetName("a/b:c")).toBe("a b c");
    expect(sheetName("x".repeat(40))).toHaveLength(31);
    expect(sheetName("[]")).toBe("Sheet1");
  });

  it("drops characters XML can't hold", () => {
    expect(xmlText("a\u0001b\tc")).toBe("ab\tc");
  });
});
