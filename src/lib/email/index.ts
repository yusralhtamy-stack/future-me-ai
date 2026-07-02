import { Resend } from "resend";

function getResend() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY is not set");
  return new Resend(apiKey);
}

const FROM = process.env.EMAIL_FROM ?? "noreply@futureme.ai";
const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "Future Me AI";

export async function sendGeneratedImageEmail(opts: {
  to: string;
  childName?: string;
  career: string;
  imageUrl: string;
  locale: "en" | "ar";
}): Promise<boolean> {
  const subject = opts.locale === "ar"
    ? `${opts.childName ?? "طفلك"} المستقبلي - ${opts.career}`
    : `${opts.childName ?? "Your child"}'s Future as a ${opts.career} - ${APP_NAME}`;

  const html = opts.locale === "ar"
    ? buildArabicEmail(opts)
    : buildEnglishEmail(opts);

  try {
    const resend = getResend();
    await resend.emails.send({ from: FROM, to: opts.to, subject, html });
    return true;
  } catch (err) {
    console.error("sendGeneratedImageEmail error:", err);
    return false;
  }
}

function buildEnglishEmail(opts: { childName?: string; career: string; imageUrl: string }): string {
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="font-family: Arial, sans-serif; background: #f9f9f9; padding: 20px;">
      <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #7C3AED, #EC4899); padding: 40px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">✨ Future Me AI</h1>
          <p style="color: rgba(255,255,255,0.9); margin-top: 8px;">What Will You Become?</p>
        </div>
        <div style="padding: 40px; text-align: center;">
          <h2 style="color: #1a1a2e;">Meet the Future ${opts.childName ?? ""}!</h2>
          <p style="color: #666; margin-bottom: 24px;">
            We transformed ${opts.childName ?? "your child"}'s photo into an amazing ${opts.career}!
          </p>
          <img src="${opts.imageUrl}" alt="Future ${opts.career}"
               style="max-width: 100%; border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.15);" />
          <p style="color: #888; margin-top: 24px; font-size: 14px;">
            Share this magical moment with your friends and family! 🌟
          </p>
          <a href="${opts.imageUrl}"
             style="display: inline-block; margin-top: 16px; padding: 14px 28px; background: linear-gradient(135deg, #7C3AED, #EC4899); color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">
            Download Image
          </a>
        </div>
        <div style="background: #f5f5f5; padding: 20px; text-align: center;">
          <p style="color: #999; font-size: 12px; margin: 0;">
            Created with Future Me AI — Making childhood dreams come true ✨
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function buildArabicEmail(opts: { childName?: string; career: string; imageUrl: string }): string {
  return `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head><meta charset="utf-8"></head>
    <body style="font-family: 'Noto Sans Arabic', Arial, sans-serif; background: #f9f9f9; padding: 20px;">
      <div style="max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #7C3AED, #EC4899); padding: 40px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 28px;">✨ مستقبلي</h1>
          <p style="color: rgba(255,255,255,0.9); margin-top: 8px;">ماذا ستصبح في المستقبل؟</p>
        </div>
        <div style="padding: 40px; text-align: center;">
          <h2 style="color: #1a1a2e;">تعرّف على ${opts.childName ?? ""}المستقبلي!</h2>
          <p style="color: #666; margin-bottom: 24px;">
            لقد حوّلنا صورة ${opts.childName ?? "طفلك"} إلى ${opts.career} رائع!
          </p>
          <img src="${opts.imageUrl}" alt="مستقبل ${opts.career}"
               style="max-width: 100%; border-radius: 12px; box-shadow: 0 8px 30px rgba(0,0,0,0.15);" />
          <a href="${opts.imageUrl}"
             style="display: inline-block; margin-top: 16px; padding: 14px 28px; background: linear-gradient(135deg, #7C3AED, #EC4899); color: white; text-decoration: none; border-radius: 8px; font-weight: bold;">
            تحميل الصورة
          </a>
        </div>
      </div>
    </body>
    </html>
  `;
}
