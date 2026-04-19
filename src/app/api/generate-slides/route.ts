import { getCurrentUser } from "@/app/actions/getCurrentUser";
import { NextRequest, NextResponse } from "next/server";
import { generateObject } from "ai";
import { google, model } from "@/providers/genAi";
import { z } from "zod";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

export async function POST(req: NextRequest) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser || !currentUser.email) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    let content = formData.get("content") as string;
    const title = formData.get("title") as string;
    const file = formData.get("file") as File | null;

    if (!title || (!content && !file)) {
      return NextResponse.json({ message: "Missing title, or content/file" }, { status: 400 });
    }

    // If PDF file is uploaded, extract text or parse it.
    // However, Gemini can't easily accept raw PDF buffer in `generateObject` when we need JSON schema directly unless supported.
    // Since ai sdk allows `messages` with parts:
    let messages: any[] = [];
    if (file) {
      const buffer = await file.arrayBuffer();
      messages = [
        {
          role: "user",
          content: [
            { type: "text", text: `Analyze the following presentation document and create a structured presentation with slide titles and bullet points.` },
            { type: "file", data: Buffer.from(buffer), mimeType: file.type }
          ],
        }
      ];
    } else {
      messages = [
        {
          role: "user",
          content: `Create a structured presentation about the following content. The presentation should be logical and comprehensive.\n\nContent:\n${content}`,
        }
      ];
    }

    const result = await generateObject({
      model: model, // Using the exact pre-configured model from providers
      schema: z.object({
        slides: z.array(z.object({
          title: z.string(),
          bulletPoints: z.array(z.string()),
        })).min(1).max(50),
      }),
      messages: messages,
    });

    const slides = result.object.slides;

    // Generate PDF using pdf-lib
    const pdfDoc = await PDFDocument.create();
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const wrapText = (text: string, font: any, fontSize: number, maxWidth: number) => {
      const words = text.split(" ");
      let lines = [];
      let currentLine = words[0] || "";

      for (let i = 1; i < words.length; i++) {
        const word = words[i];
        const width = font.widthOfTextAtSize(currentLine + " " + word, fontSize);
        if (width < maxWidth) {
          currentLine += " " + word;
        } else {
          lines.push(currentLine);
          currentLine = word;
        }
      }
      lines.push(currentLine);
      return lines;
    };

    const sanitizeForPDF = (str: string) => {
      if (!str) return "";
      return str
        .replace(/→/g, "->")
        .replace(/•/g, "-")
        .replace(/[\u2018\u2019]/g, "'") // smart single quotes
        .replace(/[\u201C\u201D]/g, '"') // smart double quotes
        .replace(/[\u2013\u2014]/g, "-") // en/em dashes
        .replace(/[^\x00-\x7F]/g, "");    // remove all other non-ASCII chars
    };

    for (let slide of slides) {
      const page = pdfDoc.addPage([800, 600]);
      const { width, height } = page.getSize();

      const sanitizedTitle = sanitizeForPDF(slide.title);
      // Wrap the title with a slightly smaller font size (30 instead of 36)
      const titleLines = wrapText(sanitizedTitle, boldFont, 30, width - 100);
      let titleY = height - 80;
      
      for (let i = 0; i < titleLines.length; i++) {
        page.drawText(titleLines[i], {
          x: 50,
          y: titleY,
          size: 30,
          font: boldFont,
          color: rgb(0, 0, 0),
        });
        titleY -= 40;
      }

      // Start bullet points dynamically below the title
      let yCursor = titleY - 20;
      for (let point of slide.bulletPoints) {
        if (yCursor < 50) break; // Avoid overflow
        const sanitizedPoint = sanitizeForPDF(point);
        const lines = wrapText(sanitizedPoint, font, 24, width - 100);
        for (let i = 0; i < lines.length; i++) {
          const prefix = i === 0 ? "- " : "  ";
          page.drawText(prefix + lines[i], {
            x: 50,
            y: yCursor,
            size: 24,
            font: font,
            color: rgb(0.2, 0.2, 0.2),
          });
          yCursor -= 35;
        }
      }
    }

    const pdfBytes = await pdfDoc.save();

    // Return the PDF buffer to the client as application/pdf
    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
      },
    });
  } catch (error) {
    console.error("Error generating presentation:", error);
    return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
  }
}
