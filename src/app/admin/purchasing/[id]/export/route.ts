import { notFound } from "next/navigation";
import { describeOptions } from "@/domain/purchasing";
import { XLSX_TYPE, xlsxWorkbook } from "@/domain/xlsx";
import { requireAdmin } from "@/lib/auth";
import { getPo } from "@/lib/purchasing";

/** The purchase order as an Excel file, in English, without team details. */
export async function GET(_request: Request, { params }: RouteContext<"/admin/purchasing/[id]/export">) {
  await requireAdmin();
  const { id } = await params;
  const result = await getPo(id);
  if (!result) notFound();
  const { po, supplier, lines } = result;

  const workbook = xlsxWorkbook({
    name: `PO ${po.number}`,
    columns: [
      { header: "SKU", width: 26 },
      { header: "Description", width: 60 },
      { header: "Options", width: 30 },
      { header: "Qty", width: 8 },
      { header: "Unit USD", width: 12, decimals: true },
      { header: "Total USD", width: 12, decimals: true },
      { header: "URL", width: 50 },
    ],
    rows: lines.map((line) => {
      const unit = Number(line.unitCostUsd ?? 0);
      return [line.supplierSku ?? "no supplier SKU", line.title, describeOptions(line.options), line.qty, unit, line.qty * unit, line.productUrl];
    }),
  });

  const filename = `PO-${po.number}-${supplier.code}.xlsx`;
  return new Response(workbook as Uint8Array<ArrayBuffer>, {
    headers: {
      "content-type": XLSX_TYPE,
      "content-disposition": `attachment; filename="${filename}"`,
    },
  });
}
