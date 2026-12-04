import { inquirySchema, type InquiryInput } from "@/lib/inquiry";
import { site } from "@/lib/site";

export type InquiryResult =
  | { ok: true }
  | { ok: false; message: string };

export async function submitInquiry(input: InquiryInput): Promise<InquiryResult> {
  const parsed = inquirySchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: "Check the highlighted fields and try again.",
    };
  }

  const { name, email, model, scope } = parsed.data;

  try {
    const response = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(site.email)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          _replyto: email,
          _subject: `CloudOnboard consultation — ${model} — ${name}`,
          _template: "table",
          _captcha: "false",
          engagement: model,
          message: scope,
        }),
      },
    );

    const payload = (await response.json()) as {
      success?: string | boolean;
      message?: string;
    };

    if (!response.ok || payload.success === false || payload.success === "false") {
      const activation = /activat/i.test(payload.message ?? "");
      const place =
        typeof window !== "undefined" ? window.location.origin : site.url;
      return {
        ok: false,
        message: activation
          ? `Confirm the form activation email sent to ${site.email} for ${place}, then submit again.`
          : payload.message || `The request could not be sent. Email ${site.email} directly.`,
      };
    }
  } catch {
    return {
      ok: false,
      message: `The request could not be sent. Email ${site.email} directly.`,
    };
  }

  return { ok: true };
}
