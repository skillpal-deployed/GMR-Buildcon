import { ProjectStatus, type Prisma } from "@prisma/client";

// Redwood Avalon — a completed project. Content transcribed from the
// "Redwood Avalon - Brochure.pdf" supplied by the client (Dec 2026).
const DIR = "/assets/projects/redwood-avalon/";

export const REDWOOD_AVALON: Prisma.ProjectCreateInput = {
  slug: "redwood-avalon",
  title: "Redwood Avalon",
  status: ProjectStatus.COMPLETED,
  location: "Jagatpura, Jaipur",
  tagline:
    "Spacious, furnished 1, 2 & 3 BHK flats in RFC Enclave, Jagatpura — a completed, RERA-approved project.",
  excerpt:
    "Spacious, furnished 1, 2 & 3 BHK flats in RFC Enclave, Jagatpura — with a roof-top green corridor, gym and 24×7 security.",
  config: "1, 2 & 3 BHK",
  ptype: "Furnished Apartments",
  map: "RFC Enclave, Jagatpura, Jaipur, Rajasthan",
  overviewHeading: "Spacious homes, furnished and ready to live in",
  overviewLead:
    "Redwood Avalon brought spacious 1, 2 & 3 BHK flats to RFC Enclave in Jagatpura — one of Jaipur's fastest-growing areas.",
  content: [
    "Set on Plot No. B-2, 3, 4 & 5 in RFC Enclave, B-Block, Redwood Avalon is a RERA-approved residential building planned for more ventilation, light and picturesque views. Homes came furnished — from wardrobes, beds and a sofa to a wooden kitchen partition, wallpapers, decorative lights and a wooden temple.",
    "Residents enjoy a roof-top green corridor, a gym, garden and indoor games, ample car parking and round-the-clock security with CCTV and a visitor tracking system. D-Mart is within walking distance, and the airport and railway station are about ten minutes' drive away.",
  ].join("\n\n"),
  brochure: `${DIR}redwood-avalon-brochure.pdf`,
  heroImage: `${DIR}avalon-front.webp`,
  gallery: [
    `${DIR}avalon-front.webp`,
    `${DIR}interior-2.webp`,
    `${DIR}interior-1.webp`,
    `${DIR}avalon-angle.webp`,
    `${DIR}interior-6.webp`,
    `${DIR}interior-4.webp`,
    `${DIR}interior-5.webp`,
    `${DIR}interior-3.webp`,
  ],
  specifications: [
    {
      title: "Structure",
      description: "Earthquake-resistant structure\nFalse ceiling and wallpapers on walls\nBest-in-class designs",
    },
    {
      title: "Flooring",
      description:
        "Double vitrified tiles\n2×4 triple-charge tiles\nGranite kitchen counter with stainless steel sink",
    },
    {
      title: "Electrical",
      description:
        "ISI-grade concealed copper wiring in conduits — RR Kabel or equivalent\nISI-grade modular switches — Havells or equivalent\nCooler, AC, TV and telephone points at appropriate places",
    },
    {
      title: "Toilets",
      description:
        "Premium-grade CP fittings — Somani or equivalent\nSomani sanitaryware with wall-hung WC and toilet accessories\nCeramic tile dado with anti-skid flooring",
    },
    {
      title: "Wood Work",
      description: "Polished wooden door frames with SS fittings\nDomal sliding windows with glass",
    },
  ],
  inclusions: [
    "Chimney",
    "Two beds",
    "Sofa",
    "Centre table",
    "Dining table",
    "Curtains",
    "Lamps",
    "Wallpapers",
    "LED panels",
    "Premium fan in living area",
    "Two wardrobes",
    "Wooden kitchen partition",
    "Wooden work in living area",
    "Wooden temple",
    "Decorative lights",
  ],
  amCommunity: [
    { title: "Roof-Top Green Corridor", description: "Open green space on the roof to unwind at the end of the day." },
    { title: "Gym", description: "A gym for residents' everyday workouts." },
    { title: "Garden & Indoor Games", description: "Garden space and indoor games for residents of every age." },
  ],
  amInfra: [
    { title: "Good-Size Lift", description: "A spacious lift serving every floor." },
    { title: "Ample Car Parking", description: "Generous parking space for residents." },
    { title: "Ventilation & Natural Light", description: "Homes planned for more ventilation, light and picturesque views." },
    { title: "24×7 Security & Guard", description: "Round-the-clock security with a 24-hour guard." },
    { title: "CCTV Surveillance", description: "A CCTV security system watching over common areas." },
    { title: "Visitor Tracking System", description: "Every visitor logged through a Visitor Tracking System (VTS)." },
  ],
  places: [
    { place: "Bombay Hospital", distance: "5 min drive" },
    { place: "Airport & Railway Station", distance: "10 min drive" },
    { place: "D-Mart", distance: "Walking distance" },
    { place: "Schools, colleges & restaurants", distance: "Within 5 km" },
  ],
  isSample: false,
  menuOrder: 0,
};
