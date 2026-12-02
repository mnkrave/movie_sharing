import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getBerlinDateParts } from "@/lib/advent";
import {
  CHRISTMAS_NEWSLETTER_PREVIEW_LINES,
  CHRISTMAS_NEWSLETTER_SUBJECT,
  getFromEmail,
  MAX_INTERNAL_CTA_PATH_LENGTH,
  sanitizeInternalCtaPath,
  sendChristmasSpecialEmail,
  sendCustomNewsletterEmail,
} from "@/lib/email";
import {
  claimEmailCampaignSend,
  getEmailCampaignStatus,
  listEmailCampaignHistory,
  releaseEmailCampaignSend,
} from "@/lib/store";

const CAMPAIGN_KEY_REGEX = /^[a-z0-9][a-z0-9_-]{2,60}$/;

function getDefaultChristmasCampaignKey(): string {
  return `christmas-advent-${getBerlinDateParts().year}`;
}

function resolveCampaignKey(raw: unknown, mode: "christmas" | "custom"): string | null {
  if (mode === "christmas") {
    const val = typeof raw === "string" && raw.trim() ? raw.trim().toLowerCase() : getDefaultChristmasCampaignKey();
    return CAMPAIGN_KEY_REGEX.test(val) ? val : null;
  }
  const val = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return CAMPAIGN_KEY_REGEX.test(val) ? val : null;
}

export async function GET(req: Request) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const rawKey = searchParams.get("campaignKey");
  const defaultKey = getDefaultChristmasCampaignKey();
  const campaignKey =
    rawKey && CAMPAIGN_KEY_REGEX.test(rawKey.trim().toLowerCase())
      ? rawKey.trim().toLowerCase()
      : defaultKey;

  const [status, history] = await Promise.all([
    getEmailCampaignStatus(campaignKey),
    listEmailCampaignHistory(),
  ]);

  return NextResponse.json({
    campaignKey,
    configured: Boolean(process.env.RESEND_API_KEY?.trim()),
    fromEmail: getFromEmail(),
    totalRecipients: status.totalRecipients,
    alreadySentCount: status.alreadySentCount,
    remainingCount: status.remainingRecipients.length,
    alreadyCompleted: status.totalRecipients > 0 && status.remainingRecipients.length === 0,
    history,
    defaultChristmasPreset: {
      campaignKey: defaultKey,
      subject: CHRISTMAS_NEWSLETTER_SUBJECT,
      previewLines: CHRISTMAS_NEWSLETTER_PREVIEW_LINES,
    },
  });
}

export async function POST(req: Request) {
  const admin = await requireAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const mode: "christmas" | "custom" = body?.mode === "custom" ? "custom" : "christmas";
    const action: "send_test" | "send_all" = body?.action === "send_all" ? "send_all" : "send_test";
    const campaignKey = resolveCampaignKey(body?.campaignKey, mode);

    if (!campaignKey) {
      return NextResponse.json(
        { error: "Ungültige Kampagnen-ID (nur a-z, 0-9, - und _, 3–61 Zeichen)." },
        { status: 400 }
      );
    }

    let customPayload: {
      eyebrow: string;
      title: string;
      subject: string;
      bodyParagraphs: string[];
      ctaLabel: string;
      ctaHref: string;
    } | null = null;

    if (mode === "custom") {
      const subject = typeof body?.subject === "string" ? body.subject.trim() : "";
      const title = typeof body?.title === "string" ? body.title.trim() : "";
      const rawBody = typeof body?.body === "string" ? body.body.trim() : "";
      const eyebrow =
        typeof body?.eyebrow === "string" && body.eyebrow.trim()
          ? body.eyebrow.trim().slice(0, 60)
          : "CineCircle • Neuigkeiten";
      const ctaLabel =
        typeof body?.ctaLabel === "string" && body.ctaLabel.trim()
          ? body.ctaLabel.trim().slice(0, 50)
          : "Jetzt entdecken";
      const rawCtaHref = typeof body?.ctaHref === "string" ? body.ctaHref.trim() : "/";
      if (rawCtaHref.length > MAX_INTERNAL_CTA_PATH_LENGTH) {
        return NextResponse.json(
          {
            error: `Der Ziel-Pfad darf maximal ${MAX_INTERNAL_CTA_PATH_LENGTH} Zeichen lang sein.`,
          },
          { status: 400 }
        );
      }
      const ctaHref = sanitizeInternalCtaPath(rawCtaHref);

      if (subject.length < 3 || subject.length > 140) {
        return NextResponse.json(
          { error: "Betreff muss zwischen 3 und 140 Zeichen lang sein." },
          { status: 400 }
        );
      }
      if (title.length < 3 || title.length > 120) {
        return NextResponse.json(
          { error: "Überschrift muss zwischen 3 und 120 Zeichen lang sein." },
          { status: 400 }
        );
      }
      if (rawBody.length < 10 || rawBody.length > 4000) {
        return NextResponse.json(
          { error: "Nachrichtentext muss zwischen 10 und 4000 Zeichen lang sein." },
          { status: 400 }
        );
      }

      customPayload = {
        eyebrow,
        title,
        subject,
        bodyParagraphs: rawBody.split(/\n{2,}|\n/).map((s: string) => s.trim()).filter(Boolean),
        ctaLabel,
        ctaHref,
      };
    }

    const berlinYear = getBerlinDateParts().year;

    const dispatchToRecipient = async (
      recipient: { id: string; name: string; email: string },
      isTest: boolean
    ) => {
      if (mode === "christmas") {
        return sendChristmasSpecialEmail({
          to: recipient.email,
          userId: recipient.id,
          userName: recipient.name,
          year: berlinYear,
          isTest,
        });
      }
      return sendCustomNewsletterEmail({
        to: recipient.email,
        userId: recipient.id,
        userName: recipient.name,
        ...customPayload!,
        isTest,
      });
    };

    if (action === "send_test") {
      const result = await dispatchToRecipient(
        { id: admin.userId, name: admin.userName, email: admin.email },
        true
      );
      if (!result.sent) {
        return NextResponse.json(
          { error: result.error || "Test-Mail konnte nicht gesendet werden." },
          { status: 500 }
        );
      }
      return NextResponse.json({ ok: true, sentTo: admin.email });
    }

    if (body?.confirm !== true) {
      return NextResponse.json(
        { error: "Bitte bestätige den Einmal-Versand an alle Nutzer." },
        { status: 400 }
      );
    }

    const statusBefore = await getEmailCampaignStatus(campaignKey);
    if (statusBefore.remainingRecipients.length === 0) {
      return NextResponse.json(
        {
          error: `Die Kampagne „${campaignKey}“ wurde bereits an alle aktiven Nutzer versendet und ist gegen Mehrfachversand gesperrt.`,
        },
        { status: 409 }
      );
    }

    let sentCount = 0;
    let skippedCount = 0;
    let failedCount = 0;
    let lastError: string | undefined;

    for (const recipient of statusBefore.remainingRecipients) {
      const claimed = await claimEmailCampaignSend(campaignKey, recipient.id, recipient.email);
      if (!claimed) {
        skippedCount += 1;
        continue;
      }

      const res = await dispatchToRecipient(recipient, false);
      if (res.sent) {
        sentCount += 1;
      } else {
        failedCount += 1;
        lastError = res.error;
        await releaseEmailCampaignSend(campaignKey, recipient.id);
      }
    }

    const statusAfter = await getEmailCampaignStatus(campaignKey);
    const history = await listEmailCampaignHistory();

    return NextResponse.json({
      ok: true,
      campaignKey,
      sentCount,
      skippedCount,
      failedCount,
      lastError,
      totalRecipients: statusAfter.totalRecipients,
      alreadySentCount: statusAfter.alreadySentCount,
      remainingCount: statusAfter.remainingRecipients.length,
      alreadyCompleted:
        statusAfter.totalRecipients > 0 && statusAfter.remainingRecipients.length === 0,
      history,
    });
  } catch (err) {
    console.error("Admin newsletter error:", err);
    return NextResponse.json({ error: "Serverfehler beim Newsletter-Versand." }, { status: 500 });
  }
}
