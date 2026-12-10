import { NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";
import { grantCheckCookie } from "@/lib/auth/check-cookie";
import { checkUploadRateLimit } from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

const MAX_PAGES = 10;
const MAX_TOTAL_BYTES = 15 * 1024 * 1024;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const UploadFactsSchema = z.object({
  flatSizeM2: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().positive().max(2000).nullable(),
  ),
  monthlyAdvanceEur: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.coerce.number().min(0).max(50000).nullable(),
  ),
  receivedOn: z.string().regex(ISO_DATE),
  moveInOn: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : v),
    z.string().regex(ISO_DATE).nullable(),
  ),
});

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return request.headers.get("x-real-ip")?.trim() || "local";
}

function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

function isImageFile(file: File): boolean {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return (
    type === "image/jpeg" ||
    type === "image/png" ||
    type === "image/webp" ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png") ||
    name.endsWith(".webp")
  );
}

export async function POST(request: Request) {
  const rate = await checkUploadRateLimit(getClientIp(request));
  if (!rate.allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  try {
    const formData = await request.formData();
    const rawFiles = formData.getAll("files");
    const files = rawFiles.filter((entry): entry is File => entry instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: "no_files" }, { status: 400 });
    }

    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
    if (totalBytes > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: "file_too_large" }, { status: 400 });
    }

    const parsedFacts = UploadFactsSchema.safeParse({
      flatSizeM2: formData.get("flatSizeM2"),
      monthlyAdvanceEur: formData.get("monthlyAdvanceEur"),
      receivedOn: formData.get("receivedOn"),
      moveInOn: formData.get("moveInOn"),
    });

    if (!parsedFacts.success) {
      return NextResponse.json({ error: "invalid_facts" }, { status: 400 });
    }

    const mergedPdf = await PDFDocument.create();
    const pageImages: Buffer[] = [];

    for (const file of files) {
      const arrayBuf = await file.arrayBuffer();
      const inputBuf = Buffer.from(arrayBuf);

      if (isPdfFile(file)) {
        const srcPdf = await PDFDocument.load(inputBuf);
        const indices = srcPdf.getPageIndices();
        if (mergedPdf.getPageCount() + indices.length > MAX_PAGES) {
          return NextResponse.json({ error: "too_many_pages" }, { status: 400 });
        }
        const copied = await mergedPdf.copyPages(srcPdf, indices);
        for (const page of copied) {
          mergedPdf.addPage(page);
        }
      } else if (isImageFile(file)) {
        if (mergedPdf.getPageCount() + 1 > MAX_PAGES) {
          return NextResponse.json({ error: "too_many_pages" }, { status: 400 });
        }
        const resizedJpeg = await sharp(inputBuf)
          .rotate()
          .resize({
            width: 2000,
            height: 2000,
            fit: "inside",
            withoutEnlargement: true,
          })
          .jpeg({ quality: 88 })
          .toBuffer();

        pageImages.push(resizedJpeg);
        const embedded = await mergedPdf.embedJpg(resizedJpeg);
        const page = mergedPdf.addPage([embedded.width, embedded.height]);
        page.drawImage(embedded, {
          x: 0,
          y: 0,
          width: embedded.width,
          height: embedded.height,
        });
      } else {
        return NextResponse.json({ error: "unsupported_type" }, { status: 400 });
      }
    }

    const totalPages = mergedPdf.getPageCount();
    if (totalPages < 1 || totalPages > MAX_PAGES) {
      return NextResponse.json({ error: "too_many_pages" }, { status: 400 });
    }

    const mergedPdfBytes = Buffer.from(await mergedPdf.save());
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const currentUser = await getAuthenticatedUser();
    const docDeleteAfter = new Date(
      nowMs + (currentUser ? 30 : 1) * 24 * 60 * 60 * 1000,
    ).toISOString();
    const dataDeleteAfter = currentUser ? null : docDeleteAfter;

    const admin = createAdminClient();
    const { data: checkRow, error: checkError } = await admin
      .from("checks")
      .insert({
        user_id: currentUser?.id ?? null,
        saved_at: currentUser ? nowIso : null,
        last_activity_at: nowIso,
        status: "uploaded",
        flat_size_m2: parsedFacts.data.flatSizeM2,
        monthly_advance_eur: parsedFacts.data.monthlyAdvanceEur,
        received_on: parsedFacts.data.receivedOn,
        move_in_on: parsedFacts.data.moveInOn,
        data_delete_after: dataDeleteAfter,
      })
      .select("id")
      .single();

    if (checkError || !checkRow) {
      console.error("Failed to insert check row");
      return NextResponse.json({ error: "db_error" }, { status: 500 });
    }

    const checkId = checkRow.id as string;
    const pdfPath = `${checkId}/bill.pdf`;

    const { error: pdfUploadError } = await admin.storage
      .from("documents")
      .upload(pdfPath, mergedPdfBytes, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (pdfUploadError) {
      console.error(`Failed uploading bill PDF for check ${checkId}`);
      await admin.from("checks").delete().eq("id", checkId);
      return NextResponse.json({ error: "storage_error" }, { status: 500 });
    }

    for (let i = 0; i < pageImages.length; i += 1) {
      const pageBuf = pageImages[i];
      if (!pageBuf) continue;
      const pagePath = `${checkId}/page-${i + 1}.jpg`;
      await admin.storage.from("documents").upload(pagePath, pageBuf, {
        contentType: "image/jpeg",
        upsert: true,
      });
    }

    const { error: docError } = await admin.from("documents").insert({
      check_id: checkId,
      kind: "bill",
      storage_path: pdfPath,
      pages: totalPages,
      delete_after: docDeleteAfter,
    });

    if (docError) {
      console.error(`Failed inserting document record for check ${checkId}`);
      await admin.from("checks").delete().eq("id", checkId);
      return NextResponse.json({ error: "db_error" }, { status: 500 });
    }

    await grantCheckCookie(checkId);
    return NextResponse.json({ checkId }, { status: 201 });
  } catch {
    console.error("Unexpected error in POST /api/checks");
    return NextResponse.json({ error: "upload_failed" }, { status: 500 });
  }
}
