import { NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { z } from "zod";
import { analyzeContractPdf, type ContractAnalysis } from "@/lib/ai/contract";
import {
  requireCaseOwner,
  UnauthorizedCaseError,
} from "@/lib/auth/case-owner";
import type { CostCategory } from "@/lib/categories";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

const UuidSchema = z.string().uuid();
const MAX_PAGES = 10;
const MAX_BYTES = 15 * 1024 * 1024;

function isPdf(file: File): boolean {
  return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

function isImage(file: File): boolean {
  const t = file.type.toLowerCase();
  const n = file.name.toLowerCase();
  return (
    t === "image/jpeg" ||
    t === "image/png" ||
    t === "image/webp" ||
    n.endsWith(".jpg") ||
    n.endsWith(".jpeg") ||
    n.endsWith(".png") ||
    n.endsWith(".webp")
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!UuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: "invalid_id" }, { status: 400 });
  }

  try {
    await requireCaseOwner(id);
  } catch (err) {
    if (err instanceof UnauthorizedCaseError) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "auth_error" }, { status: 500 });
  }

  try {
    const formData = await request.formData();
    const files = formData
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: "no_files" }, { status: 400 });
    }
    if (files.reduce((sum, f) => sum + f.size, 0) > MAX_BYTES) {
      return NextResponse.json({ error: "file_too_large" }, { status: 400 });
    }

    const mergedPdf = await PDFDocument.create();
    for (const file of files) {
      const buf = Buffer.from(await file.arrayBuffer());
      if (isPdf(file)) {
        const src = await PDFDocument.load(buf);
        const indices = src.getPageIndices();
        if (mergedPdf.getPageCount() + indices.length > MAX_PAGES) {
          return NextResponse.json({ error: "too_many_pages" }, { status: 400 });
        }
        const pages = await mergedPdf.copyPages(src, indices);
        for (const p of pages) mergedPdf.addPage(p);
      } else if (isImage(file)) {
        if (mergedPdf.getPageCount() + 1 > MAX_PAGES) {
          return NextResponse.json({ error: "too_many_pages" }, { status: 400 });
        }
        const jpeg = await sharp(buf)
          .rotate()
          .resize({ width: 2000, height: 2000, fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 88 })
          .toBuffer();
        const img = await mergedPdf.embedJpg(jpeg);
        const page = mergedPdf.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      } else {
        return NextResponse.json({ error: "unsupported_type" }, { status: 400 });
      }
    }

    const pdfBytes = Buffer.from(await mergedPdf.save());
    const contractPath = `${id}/contract.pdf`;
    const admin = createAdminClient();

    const { data: check } = await admin
      .from("checks")
      .select("keep_documents")
      .eq("id", id)
      .maybeSingle();

    const { error: uploadErr } = await admin.storage
      .from("documents")
      .upload(contractPath, pdfBytes, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadErr) {
      return NextResponse.json({ error: "storage_error" }, { status: 500 });
    }

    const deleteAfter = check?.keep_documents
      ? null
      : new Date(Date.now() + 30 * 86_400_000).toISOString();

    await admin.from("documents").insert({
      check_id: id,
      kind: "contract",
      storage_path: contractPath,
      pages: mergedPdf.getPageCount(),
      delete_after: deleteAfter,
    });

    const contractCheck: ContractAnalysis = await analyzeContractPdf(pdfBytes);

    const [{ data: billRow }, { data: itemRows }] = await Promise.all([
      admin.from("bills").select("raw_json").eq("check_id", id).maybeSingle(),
      admin
        .from("bill_items")
        .select("item_index, name_de, name_en, category")
        .eq("check_id", id)
        .order("item_index", { ascending: true }),
    ]);

    const prevRaw = (billRow?.raw_json ?? {}) as Record<string, unknown>;
    await admin
      .from("bills")
      .update({
        raw_json: { ...prevRaw, contractCheck },
      })
      .eq("check_id", id);

    await admin
      .from("checks")
      .update({ last_activity_at: new Date().toISOString() })
      .eq("id", id);

    const missingIndices = (itemRows ?? [])
      .filter((row) => {
        if (contractCheck.referencesBetrKV) return false;
        const cat = String(row.category || "other") as CostCategory;
        return !contractCheck.listedCostTypes.includes(cat);
      })
      .map((row) => Number(row.item_index));

    return NextResponse.json({
      contractCheck,
      missingIndices,
    });
  } catch {
    console.error(`Contract analysis failed for case ${id}`);
    return NextResponse.json({ error: "contract_failed" }, { status: 502 });
  }
}
