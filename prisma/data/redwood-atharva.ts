import { ProjectStatus, type Prisma } from "@prisma/client";

// Redwood Atharva — a completed project. Content transcribed from the
// "Redwood Atharva Brochure.pdf" supplied by the client (Dec 2026).
const DIR = "/assets/projects/redwood-atharva/";

export const REDWOOD_ATHARVA: Prisma.ProjectCreateInput = {
  slug: "redwood-atharva",
  title: "Redwood Atharva",
  status: ProjectStatus.COMPLETED,
  location: "Jagatpura, Jaipur",
  tagline: "Luxury 2 & 3 BHK flats in Jagatpura, Jaipur — a completed, RERA-approved project.",
  excerpt:
    "Spacious, furnished 2 & 3 BHK flats in Jagatpura — with two high-speed lifts, DG power backup and a secured, gated building.",
  config: "2 & 3 BHK",
  ptype: "Luxury Apartments",
  map: "Jagatpura, Jaipur, Rajasthan",
  overviewHeading: "Luxury living, specified with care",
  overviewLead:
    "Redwood Atharva offers spacious 2 & 3 BHK flats in Jagatpura — one of Jaipur's fastest-growing areas, with excellent connectivity.",
  content: [
    "Redwood Atharva is a RERA-approved residential building designed for more ventilation, light and picturesque views. Homes are finished with vitrified flooring, premium-brand modular switches, uPVC windows and designer iron railings — and come furnished, from wardrobes, beds and a sofa to a wooden kitchen partition, wallpapers and decorative lights.",
    "The secured, gated building has two high-speed elevators, DG power backup for common areas, rainwater harvesting, ample car parking, a gym, garden and indoor games. D-Mart is within walking distance, and the airport and railway station are about ten minutes' drive away.",
  ].join("\n\n"),
  brochure: `${DIR}redwood-atharva-brochure.pdf`,
  heroImage: `${DIR}atharva-front.webp`,
  gallery: [
    `${DIR}atharva-front.webp`,
    `${DIR}atharva-corner.webp`,
    `${DIR}living.webp`,
    `${DIR}bedroom.webp`,
    `${DIR}kitchen.webp`,
    `${DIR}atharva-facade.webp`,
    `${DIR}games.webp`,
    `${DIR}rooftop.webp`,
  ],
  specifications: [
    {
      title: "Living, Dining & Bedrooms",
      description:
        "Vitrified tile flooring with skirting\nPOP walls with plastic emulsion paint in pleasing shades\nWhite plastic emulsion paint on ceilings",
    },
    {
      title: "Kitchen",
      description:
        "Anti-skid tile flooring\nTiles above the counter, acrylic emulsion paint on the remaining walls\nPremium-quality granite counter\nWhite plastic emulsion paint on the ceiling",
    },
    {
      title: "Balconies",
      description: "Anti-skid tile flooring\nExterior emulsion paint in pleasing shades\nDesigner iron railings",
    },
    {
      title: "Toilets",
      description:
        "Anti-skid tile flooring\nWalls in tiles, acrylic emulsion paint and mirror\nPainted ceiling\nBranded CP fittings — wash basin & WC in the master toilet, WC in other toilets\nG.I. piping for water supply",
    },
    {
      title: "Doors",
      description:
        "Toilet doors with beading and standard fixtures\nInternal doors: painted hardwood frames with painted flush or moulded-skin shutters\nMain door: designer laminated flush door with teak",
    },
    {
      title: "Electrical",
      description:
        "Premium-brand modular switches and copper wiring\nCeiling fans in all rooms\nCeiling light fittings in toilets, balconies and passages",
    },
    {
      title: "Windows",
      description: "Premium-quality uPVC windows with wire mesh",
    },
    {
      title: "Lift Lobby & Staircases",
      description:
        "Lift lobby in marble/granite with acrylic emulsion\nStaircases with marble/granite flooring and texture paint on walls",
    },
  ],
  inclusions: [
    "Chimney",
    "Two beds",
    "Sofa",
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
    { title: "Gym", description: "A gym for residents' everyday workouts." },
    { title: "Garden & Indoor Games", description: "Garden space and indoor games for residents of every age." },
    { title: "Light & Picturesque Views", description: "Homes planned for more ventilation, light and picturesque views." },
  ],
  amInfra: [
    { title: "Two High-Speed Elevators", description: "Two high-speed, 6-passenger elevators." },
    { title: "DG Power Backup", description: "DG power backup for common areas." },
    { title: "Rainwater Harvesting", description: "A rainwater harvesting system for common areas." },
    { title: "Earthquake-Resistant Structure", description: "RCC structure designed as per seismic zone II." },
    { title: "Ample Car Parking", description: "Generous parking space for residents." },
    {
      title: "Gated & Guarded Security",
      description: "A secured, gated building with 24×7 security, CCTV, a Visitor Tracking System and a 24-hour guard.",
    },
  ],
  places: [
    { place: "D-Mart", distance: "Walking distance" },
    { place: "Airport & Railway Station", distance: "10 min drive" },
    { place: "Schools, colleges & restaurants", distance: "Within 5 km" },
  ],
  isSample: false,
  menuOrder: 0,
};
