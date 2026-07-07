import type { Career } from "@/types";

// Per-career outfit + environment tuned for child-appropriate appearance
const CAREER_DETAILS: Partial<Record<string, { outfit: string; environment: string }>> = {
  pilot: {
    outfit: "child-sized pilot uniform with captain hat, aviation wings badge, and headset",
    environment: "bright airplane cockpit with instrument panels and blue sky outside the window",
  },
  doctor: {
    outfit: "child-sized white doctor coat with stethoscope around neck and name badge",
    environment: "modern clean clinic with medical equipment and soft natural lighting",
  },
  engineer: {
    outfit: "child-sized safety helmet, orange engineer vest, and blueprints in hand",
    environment: "modern construction site or design office with blueprints and tools",
  },
  teacher: {
    outfit: "smart casual teacher outfit",
    environment: "colorful classroom with chalkboard, books, and children's art on walls",
  },
  astronaut: {
    outfit: "child-sized NASA astronaut suit with space helmet",
    environment: "space station interior with Earth visible through the window and stars",
  },
  chef: {
    outfit: "child-sized white chef jacket, tall chef hat, and cooking apron",
    environment: "clean professional kitchen with stainless steel appliances",
  },
  "police-officer": {
    outfit: "child-sized police uniform with badge and police hat",
    environment: "safe community scene with a patrol car in the background",
  },
  artist: {
    outfit: "colorful paint-splattered smock and beret with paintbrush",
    environment: "bright art studio with colorful canvases and art supplies",
  },
  firefighter: {
    outfit: "child-sized firefighter turnout gear with yellow helmet and reflective stripes",
    environment: "fire station with a shiny red fire truck in the background",
  },
  scientist: {
    outfit: "child-sized white lab coat, safety goggles, and laboratory gloves",
    environment: "modern research laboratory with colorful test tubes and microscopes",
  },
  veterinarian: {
    outfit: "child-sized blue medical scrubs and stethoscope",
    environment: "bright animal clinic with a friendly puppy or kitten nearby",
  },
  nurse: {
    outfit: "child-sized nurse scrubs, nurse cap, and stethoscope",
    environment: "friendly hospital ward with colorful medical equipment",
  },
  programmer: {
    outfit: "casual tech outfit with headphones",
    environment: "modern tech office with multiple screens showing colorful code",
  },
  "football-player": {
    outfit: "football jersey, shorts, football boots, and shin guards",
    environment: "professional football stadium with green pitch and cheering crowd",
  },
  "basketball-player": {
    outfit: "basketball jersey, shorts, and basketball shoes",
    environment: "NBA basketball court with hoops and crowd in the background",
  },
  singer: {
    outfit: "colorful stage performance costume",
    environment: "concert stage with spotlight, microphone, and cheering audience",
  },
  farmer: {
    outfit: "overalls, straw hat, and farming tools",
    environment: "beautiful sunny farm with crops, barn, and blue sky",
  },
  superhero: {
    outfit: "child superhero costume with colorful cape and emblem",
    environment: "city skyline at night with dramatic clouds and heroic lighting",
  },
  king: {
    outfit: "royal crown and colorful royal robes with a scepter",
    environment: "royal palace throne room with golden decorations",
  },
  princess: {
    outfit: "beautiful princess gown and sparkling tiara",
    environment: "fairy tale castle with magical garden and sparkles",
  },
  dentist: {
    outfit: "child-sized dental scrubs, face mask, and gloves",
    environment: "modern dental clinic with dental chair and friendly equipment",
  },
  lawyer: {
    outfit: "child-sized business suit with briefcase and law books",
    environment: "professional courtroom or law office with bookshelves",
  },
  architect: {
    outfit: "child-sized hard hat with professional outfit and architectural drawings",
    environment: "modern architecture office with blueprints and small building models",
  },
  photographer: {
    outfit: "casual outfit with a professional camera and camera bag",
    environment: "photography studio or scenic outdoor location with good lighting",
  },
  "marine-biologist": {
    outfit: "child-sized diving suit and scuba equipment",
    environment: "underwater scene with colorful fish and coral reef",
  },
  astronomer: {
    outfit: "casual outfit with a telescope and star charts",
    environment: "observatory with a large telescope and starry night sky",
  },
  ceo: {
    outfit: "child-sized executive business suit with a small briefcase",
    environment: "modern executive office with city skyline view through large windows",
  },
  "fashion-designer": {
    outfit: "stylish designer outfit with fabric samples and design sketches",
    environment: "fashion design studio with mannequins and sewing equipment",
  },
  paramedic: {
    outfit: "child-sized paramedic uniform with medical bag",
    environment: "ambulance or emergency scene with medical equipment",
  },
  "ship-captain": {
    outfit: "child-sized captain uniform and captain hat",
    environment: "ship bridge with ocean view and navigation instruments",
  },
};

function getOutfit(career: Career): string {
  return CAREER_DETAILS[career.slug]?.outfit ?? career.accessories.join(", ");
}

function getEnvironment(career: Career): string {
  return CAREER_DETAILS[career.slug]?.environment ?? career.environment;
}

export function buildNegativePrompt(): string {
  return [
    "different person", "different child", "identity change", "face morphing", "double face",
    "blurry face", "adult face", "different face", "wrong person", "face swap artifact",
    "ghost face", "deformed face", "distorted face", "extra eyes", "extra nose", "extra mouth",
    "cartoon", "anime", "illustration", "low quality", "plastic skin", "oversaturated",
    "incorrect anatomy", "bad anatomy", "duplicate face", "cropped face", "distorted ears",
    "wrong hairstyle", "identity drift", "different eyes", "different nose", "different mouth",
    "changed expression", "different skin tone", "aged", "older", "adult features",
    "blurry", "noise", "artifacts", "watermark", "text", "logo",
  ].join(", ");
}

/**
 * Prompt for identity-preserving image-to-image models (FLUX Kontext).
 * Uses "keep X, change Y" framing that FLUX Kontext responds to best.
 */
export function buildCareerPrompt(career: Career, childContext?: string): string {
  const outfit = getOutfit(career);
  const environment = getEnvironment(career);
  const jobName = career.nameEn;

  return (
    `Keep this child's exact face, eyes, nose, mouth, hairstyle, skin tone, and age completely unchanged. ` +
    `Change only the clothing, background, and accessories. ` +
    `Dress the child as a ${jobName}: ${outfit}. ` +
    `Scene: ${environment}. ` +
    `Ultra-realistic professional photography, natural skin texture, sharp facial details, photorealistic, 8K.` +
    (childContext ? ` ${childContext}` : "")
  );
}

/**
 * Prompt for text-only fallback models (Pollinations).
 * Generates a front-facing child in career costume; face composite replaces generated face.
 */
export function buildCareerPromptFallback(career: Career, _childContext?: string): string {
  const outfit = getOutfit(career);
  const environment = getEnvironment(career);
  const jobName = career.nameEn;

  return (
    `Photorealistic portrait of a young child dressed as a ${jobName}. ` +
    `Wearing ${outfit}. ` +
    `${environment} background. ` +
    `Head-and-shoulders close-up, face centered and front-facing, direct eye contact, happy natural expression. ` +
    `Child's face clearly visible, no face covering, sharp focus on face, professional studio lighting. ` +
    `No text, no watermarks, no cartoon, no illustration.`
  );
}

/**
 * Prompt for T2I background generation — no person in the scene.
 * The uploaded child will be composited on top after background removal.
 */
export function buildCareerBackgroundPrompt(career: Career): string {
  const environment = getEnvironment(career);
  const jobName = career.nameEn;

  return (
    `Portrait photography backdrop for a ${jobName}. ` +
    `${environment}, softly blurred with shallow depth of field. ` +
    `No people, no person, empty scene. ` +
    `Warm professional studio lighting from the front, bright and clean. ` +
    `Photorealistic, high quality, suitable for compositing a child portrait in front.`
  );
}

export function buildCareerPromptAr(career: Career): string {
  return (
    `صورة احترافية واقعية لطفل يرتدي زي مهنة ${career.nameAr}. ` +
    `نفس الطفل، نفس العمر، نفس ملامح الوجه تماماً. ` +
    `جودة عالية، إضاءة طبيعية.`
  );
}
