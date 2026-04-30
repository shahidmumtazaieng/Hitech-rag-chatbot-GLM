/**
 * Hitech Fence - Zero-Hallucination Knowledge Base
 * V5: Merged V4 (detailed product specs) + V2 (compliance map & helper functions)
 *
 * ALL URLs are VERIFIED from web search results.
 * ALL facts are from official hitechfence.com sources.
 * NO hallucinated data.
 * Product codes, dimensions, specs from official product documents (2026-v1).
 * Compliance map updated with full V4 product data.
 */

export interface ProductEntry {
  name: string;
  url: string;
  aliases: string[];
  category: string;
  description: string;
  keyFeatures: string[];
  technicalSpecs?: string[];
  compliance?: string[];
  applications?: string[];
  productCode?: string;
}

export interface CompanyInfo {
  name: string;
  legalName: string;
  website: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  country: string;
  ceo: string;
  certifications: string[];
  description: string;
}

export const COMPANY_INFO: CompanyInfo = {
  name: "Hitech Fence",
  legalName: "Hitech Steel Industries",
  website: "https://www.hitechfence.com",
  email: "sales@hitechfence.com",
  phone: "+966 55 501 5798",
  whatsapp: "+966555015798",
  address: "Building No. 3824, Nira Street, 2nd Industrial Area",
  city: "Riyadh",
  country: "Saudi Arabia",
  ceo: "Muhammad Javaid Iqbal",
  certifications: ["ISO Certified", "HCIS Compliant", "Saudi Aramco Aligned"],
  description: "Hitech Steel Industries is a leading Saudi-based manufacturer of fencing, gates, and steel solutions. We serve security and construction demands across Saudi Arabia with high-quality, locally manufactured products."
};

// SOURCE OF TRUTH — authoritative facts that override any conflicting data
export const SOURCE_OF_TRUTH = {
  companyLegalName: "Hitech Steel Industries",
  tradingName: "Hitech Fence",
  offices: "ONLY Riyadh office — no branches in Dammam, Jeddah, or any other city",
  contactPhone: "+966 55 501 5798",
  contactEmail: "sales@hitechfence.com",
  noOtherPhoneNumbers: true,
  noInfoEmail: true,
  noTechSupportEmail: true,
  noAlternatePhone: true,
  pricingNeverAvailableViaChatbot: true,
  allSpecsAreTypicalRanges: true,
  contactSalesForExactSpecs: true,
  ceo: "Muhammad Javaid Iqbal",
  hcisClasses: "Class 1-4",
  aramcoTypes: "Type 1-5"
} as const;

// VERIFIED PRODUCT URLS - All confirmed from hitechfence.com
export const PRODUCTS: ProductEntry[] = [
  // ============================================================
  // CHAIN LINK FENCE CATEGORY
  // ============================================================
  {
    name: "Chain Link Fence",
    url: "https://www.hitechfence.com/chain-link-fence-products",
    aliases: ["chain link", "chainlink", "chain-link", "chain link fence products", "chain link fencing", "wire netting", "cyclone fence", "diamond mesh", "pvc chain link", "wire mesh fence"],
    category: "Chain Link Fencing",
    productCode: "FENCE-CL-001",
    description: "The most widely used perimeter fencing solution across Saudi Arabia. Effective combination of security, visibility, and durability at a cost-effective price point. Standard choice for industrial compounds, construction sites, utility substations, school perimeters, homes, offices, and industrial buildings. Top-quality materials withstand Saudi Arabia's extreme hot and arid climate.",
    keyFeatures: [
      "Above ground height: 1.0m – 5.0m",
      "Fabric height from ground: 1.0m – 5.0m",
      "Extension arm height: 300mm – 600mm",
      "Strainer post distance: 90m (customizable)",
      "Foundation depth: 700mm – 1000mm",
      "3 fabric options: Galvanized, PVC Coated, Powder Coated",
      "Weather-resistant for Saudi Arabia's extreme climate",
      "Easy installation with adjustable forms"
    ],
    technicalSpecs: [
      "Fabric Options: Galvanized (rust-resistant, inland areas), PVC Coated (extruded bonded, coastal/high-humidity), Powder Coated (polyester/epoxy baked, architectural/color-custom)",
      "Components: Line Posts (ASTM/BS/Generic), Terminal/Corner/Pull Posts (ASTM/BS/Generic), Top Rail (ASTM/BS/Generic), Tension Wire (Galvanized/PVC-coated), Barbed Wire (Galvanized/PVC/Powder coated), Tie Wire (Galvanized/PVC/Powder coated), Extension Arm (Galvanized/PVC/Powder coated), Fittings (Galvanized/PVC/Powder coated), Brace Rail (Galvanized/PVC/Powder coated)",
      "Strainer post distance: 90m (customizable)",
      "Foundation depth: 700mm–1000mm per customer requirement"
    ],
    compliance: ["ASTM", "BS", "HCIS", "Aramco"],
    applications: ["Residential property boundaries", "Commercial facilities", "Industrial compounds", "Construction sites", "Utility substations", "School perimeters", "Airports", "Parcel areas"]
  },
  {
    name: "Galvanized Chain Link Fence",
    url: "https://www.hitechfence.com/galvanized-chain-link-fence",
    aliases: ["galvanized chain link", "galvanized fence", "rust resistant chain link", "diamond mesh", "diamond mesh fencing", "hot dip galvanized chain link"],
    category: "Chain Link Fencing",
    productCode: "FENCE-CL-GALVANIZED-001",
    description: "Strong and versatile galvanized chain link fence (also called diamond mesh fencing) made from premium galvanized steel. Resists rust and provides extended service life. Suitable for schoolyards, playgrounds, defensive locations, and general perimeter security.",
    keyFeatures: [
      "Hot-dip galvanized — superior rust resistance",
      "Line Posts: 60.3mm OD Sch 40 / BS 1387 (ASTM F1083)",
      "Terminal/Corner/Pull Posts: 73mm/76mm OD Sch 40 / BS 1387 (ASTM F1083)",
      "Brace Post/Back Support: 42.2mm OD Sch 40 / BS 1387 (ASTM F1083)",
      "Top Rail: 42.2mm OD Sch 40 / BS 1387 (ASTM F1083)",
      "Fabric Height: 1.0m – 6.0m (customizable)",
      "Special mesh roll sizes available upon request"
    ],
    technicalSpecs: [
      "Line Posts: 60.3mm OD Sch 40, 60.3mm OD BS 1387 (ASTM F1083)",
      "Terminal/Corner/Pull Posts: 73mm OD Sch 40, 76mm OD BS 1387 (ASTM F1083)",
      "Brace Post: 42.2mm OD Sch 40, 42.2mm OD BS 1387 (ASTM F1083)",
      "Top Rail: 42.2mm OD Sch 40, 42.2mm OD BS 1387 (ASTM F1083)",
      "Wire Diameter: 2.0mm, 2.5mm, 3.0mm, 3.76mm, 4.0mm, 4.5mm (ASTM A641 Class 1 & 3)",
      "Tension Wire: 2.0–4.5mm (ASTM A641 Class 1 & 3)",
      "Tie Wire: 2.0–4.5mm (ASTM A641 Class 1 & 3)",
      "Stirrup Wire: 2.0–4.5mm (ASTM A641 Class 1 & 3)",
      "Chain Link Fabric Height: 1.0m – 6.0m (customizable)",
      "Finish: Hot-Dip Galvanized"
    ],
    compliance: ["ASTM F1083", "ASTM A641", "BS 1387"],
    applications: ["Schoolyards", "Playgrounds", "Defensive locations", "General perimeter security", "Farms", "Villas", "Industrial sites"]
  },
  {
    name: "Chain Link Fence Fabric",
    url: "https://www.hitechfence.com/chain-link-fence-fabric",
    aliases: ["chain link fabric", "fence fabric", "chain link mesh", "wire mesh fabric", "woven mesh"],
    category: "Chain Link Fencing",
    productCode: "FENCE-CL-FABRIC-001",
    description: "Main structural part of chain link fencing — steel wires woven into a long-lasting mesh design. Creates a strong barrier providing security, visibility, and airflow. Available in galvanized and powder-coated varieties for corrosion resistance.",
    keyFeatures: [
      "Mesh Sizes: 50x50mm, 60x60mm, 70x70mm (customizable)",
      "Wire Diameter: 2.0mm, 2.5mm, 3.0mm, 3.76mm, 4.0mm, 4.5mm (customizable)",
      "Roll Heights: 1000mm – 5000mm (customizable)",
      "Roll Lengths: 10m, 15m, 20m, 25m",
      "Zinc Coating: Per customer requirement",
      "Galvanized or powder-coated for longevity",
      "Clear sightlines and proper ventilation"
    ],
    technicalSpecs: [
      "Available Mesh Sizes: 50x50mm, 60x60mm, 70x70mm (customizable)",
      "Wire Diameter Options: 2.0mm, 2.5mm, 3.0mm, 3.76mm, 4.0mm, 4.5mm (customizable)",
      "Roll Heights: 1000mm – 5000mm (customizable)",
      "Roll Lengths: 10m, 15m, 20m, 25m",
      "Zinc Coating: Per customer requirement"
    ],
    applications: ["Residential fencing", "Commercial fencing", "Industrial fencing", "Property boundaries", "Warehouses", "Schools", "Gardens", "Parks", "Sports fields", "Coastal/high-humidity areas", "Pet enclosures", "Playgrounds", "Highways", "Temporary and permanent fencing"]
  },
  {
    name: "Chain Link Fence Posts",
    url: "https://www.hitechfence.com/chain-link-fence-posts",
    aliases: ["chain link posts", "fence posts", "line posts", "terminal posts", "brace posts", "top rail", "chain link post"],
    category: "Chain Link Fencing",
    productCode: "FENCE-CL-POSTS-001",
    description: "Essential components providing robust and dependable support for chain link fencing systems. Made from weatherproof galvanized or coated steel, ensuring durability, security, and stability across residential, industrial, and high-security applications.",
    keyFeatures: [
      "Line Posts: 60mm OD (customizable)",
      "Terminal Posts: 73mm, 76mm OD",
      "Brace Posts: 42mm OD",
      "Top Rails: 42mm OD",
      "Galvanized or coated steel for longevity",
      "ASTM, BS, Generic standards available",
      "Customizable coatings, finishes, and sizes"
    ],
    technicalSpecs: [
      "Line Posts: 60mm OD (customizable) — ASTM, BS, Generic standards",
      "Terminal Posts: 73mm, 76mm OD — ASTM, BS, Generic standards — end points handling maximum stress",
      "Brace Posts: 42mm OD — ASTM, BS, Generic standards — additional structural support",
      "Top Rails: 42mm OD — ASTM, BS, Generic standards — top reinforcement",
      "Custom coatings, finishes, and sizes available",
      "Corrosion & weather resistant"
    ],
    compliance: ["ASTM", "BS", "Generic"],
    applications: ["Residential properties", "Commercial facilities", "Industrial spaces", "High-security fencing"]
  },
  {
    name: "Chain Link Fence Accessories",
    url: "https://www.hitechfence.com/chain-link-fences-accessories",
    aliases: ["chain link accessories", "fence accessories", "fittings", "barbed wire arms", "tension bands", "post caps", "brace cups", "truss rods", "turn buckles"],
    category: "Chain Link Fencing",
    productCode: "FENCE-CL-ACCESSORIES-001",
    description: "Chain link fence accessories improve operational capabilities, longevity, and defense mechanisms. Include posts, rails, post caps, tension wires, bands, gate hardware, privacy slats, windscreens, barbed wire, and vinyl coatings. Can be ordered to match HCIS and Aramco standards.",
    keyFeatures: [
      "Barbed Wire Arms / Extension Arms — galvanized pressed steel for rust/corrosion resistance",
      "Tension & Brace Bands — secure fabric tightening to posts and gate frames",
      "Boulevard Clamp — connects two parallel fencing rails for structural integrity",
      "Post Caps — protect fence system from snow, rain, and corrosive elements",
      "Brace Cup — connects brace bands to rails, secures end points/gates/corners",
      "Tension Bars (Stretcher Bar) — galvanized steel bars for proper fabric stretching",
      "Truss Rod — 10mm mild steel with threaded attachment and bendable hook",
      "Turn Buckle — adjusts tension without distorting truss rods or cables",
      "Bolts and Nuts, Sleeves for continuous top rails"
    ],
    technicalSpecs: [
      "Barbed Wire Arms: High-quality galvanized pressed steel",
      "Truss Rod: 10mm diameter mild steel with threaded attachment",
      "Tension Bars: Galvanized steel",
      "Compliance: Can be ordered to match HCIS and Aramco standards"
    ],
    compliance: ["HCIS", "Aramco"],
    applications: ["Residential", "Commercial", "Industrial fencing"]
  },
  {
    name: "HDPE Fabric Screen",
    url: "https://www.hitechfence.com/hdpe-fabrics-screen",
    aliases: ["hdpe", "fabric screen", "privacy screen", "hdpe screen", "shading screen", "hdpe fabric"],
    category: "Chain Link Fencing",
    productCode: "FENCE-HDPE-001",
    description: "HDPE Fabric Screen provides UV protection, chemical defense, and mildew resistance for residential and commercial uses. Combines protection and flexibility, maintaining comfort and safety. Ideal for fencing privacy, shading, construction sites, and agricultural needs.",
    keyFeatures: [
      "Material: High Density Polyethylene (HDPE) — tough and stiff",
      "Density: 180 GSM — durable and long-lasting",
      "Heat Resistance: 212°F to 220°F",
      "UV-Stabilized Fabric — protects against harmful UV rays",
      "High Tensile Strength — resists stretching, tearing, and wear",
      "Breathable Design — promotes air circulation, reduces heat buildup",
      "Weather-Resistant — performs well in sun, rain, and wind",
      "Non-Corrosive — resistant to chemical exposure and moisture",
      "Lightweight — easy to transport, handle, and install"
    ],
    technicalSpecs: [
      "Material: High Density Polyethylene (HDPE)",
      "Density: 180 GSM",
      "Heat Resistance: 212°F – 220°F",
      "UV Stabilized: Yes",
      "Custom dimensions available to fit specific needs"
    ],
    applications: ["Fencing privacy screens", "Shading", "Construction sites", "Agricultural needs"]
  },
  {
    name: "Powder Coated Chain Link Fence",
    url: "https://www.hitechfence.com/powder-coated-chain-link-fence",
    aliases: ["powder coated chain link", "powder coated fence", "polyester coated chain link", "epoxy coated chain link"],
    category: "Chain Link Fencing",
    productCode: "FENCE-CL-POWDER-001",
    description: "Powder-coated chain link fences provide long-lasting quality, attractive appearance, and minimal upkeep. Polyester or epoxy baked onto steel for enhanced aesthetic. Suitable for residential, commercial, and industrial applications.",
    keyFeatures: [
      "Long-lasting quality with minimal maintenance",
      "Robust protection against rust, corrosion, and harsh weather",
      "UV resistance and sun protection",
      "Sophisticated appearance with multiple color options (black, green, brown, etc.)",
      "Superior durability — protective powder coating extends operational lifespan",
      "Low maintenance — eliminates need for regular painting or repairs",
      "Eco-friendly — more sustainable than conventional liquid paints"
    ],
    technicalSpecs: [
      "Line Posts: ASTM 60.3mm OD Sch 40 / BS 1387 (customizable)",
      "Terminal/Corner/Pull Posts: ASTM 73mm OD Sch 40 / 76mm BS 1387 (customizable)",
      "Brace Post/Back Support: ASTM 42.2mm OD Sch 40 / BS 1387 (customizable)",
      "Top Rail: ASTM 42.2mm OD Sch 40 / BS 1387 (customizable)",
      "Wire diameter and fabric height: Contact sales for technical details",
      "Finish: Polyester or epoxy powder coating over galvanized steel"
    ],
    compliance: ["ASTM"],
    applications: ["Residential", "Commercial", "Industrial facilities"]
  },
  {
    name: "PVC-Coated Chain Link Fence",
    url: "https://www.hitechfence.com/pvc-coated-chain-link-fence",
    aliases: ["pvc coated chain link", "pvc chain link", "pvc fence", "extruded bonded chain link", "pvc coated fence"],
    category: "Chain Link Fencing",
    productCode: "FENCE-CL-PVC-001",
    description: "PVC-coated chain link fencing with extruded bonded PVC coating for corrosion protection, improved appearance, and extended security. Ideal for coastal or high-humidity areas. Typical lifespan 15-25 years vs 10-15 for galvanized.",
    keyFeatures: [
      "Corrosion protection: Extra PVC layer prevents rust",
      "Enhanced aesthetics: Multiple color options",
      "Low maintenance: Occasional cleaning only",
      "Weather resistance: Withstands tough climate conditions",
      "Easy installation & affordability",
      "Lifespan: 15-25 years (PVC-coated) vs 10-15 years (galvanized)"
    ],
    technicalSpecs: [
      "Line Posts: 60.3mm OD Sch 40 / BS 1387 (ASTM F1043)",
      "Terminal/Corner/Pull Posts: 73mm OD Sch 40 / 76mm BS 1387 (ASTM F1043)",
      "Brace Post/Back Support: 42.2mm OD Sch 40 / BS 1387 (ASTM F1043)",
      "Top Rail: 42.2mm OD Sch 40 / BS 1387 (ASTM F1043)",
      "Chain Link Fabric Wire: 2.5/3.55, 3.0/4.0, 3.76/4.88, 3.76/4.2mm (ASTM F668)",
      "Tension/Tie/Stirrup Wire: Same diameter options (ASTM F668)",
      "Chain Link Fabric Height: 1.0m – 6.0m (customizable)",
      "PVC Coating: Extruded bonded (ASTM F668)"
    ],
    compliance: ["ASTM F1043", "ASTM F668", "BS 1387"],
    applications: ["Residential", "Commercial", "Industrial", "Coastal projects", "High-humidity areas"]
  },

  // ============================================================
  // WELDED MESH FENCE CATEGORY
  // ============================================================
  {
    name: "Welded Mesh Fence 3D50",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d50",
    aliases: ["3d50", "welded mesh 3d50", "3d 50", "hiweld 3d50"],
    category: "Fencing",
    productCode: "FENCE-WM-3D50-001",
    description: "Medium-security welded mesh fence with 50x200mm mesh and special 3D reinforcement profile. 4-5mm galvanized steel wires. Affordable alternative to chain-link for large areas.",
    keyFeatures: [
      "Mesh Size: 50mm x 200mm",
      "Wire Diameter: 4mm or 5mm vertical and horizontal",
      "Material: Galvanized steel",
      "Standard Panel Width: 2500mm (customizable)",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Post Centers: 2500mm (customizable)",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: 50x200mm with 3D reinforcement profile",
      "Wire: 4mm or 5mm galvanized steel",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "Posts: 50x50mm, 60x60mm, 50x100mm — over-length, base plated, cranked, cap, 45° crank, double Y crank",
      "Fittings: Metal clips or flat bars, 8mm bolts at 400mm intervals",
      "Anti-climb: 30mm projecting spikes, optional 3 or 6 barbed wires, concertina roll",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438", "HCIS", "Aramco"]
  },
  {
    name: "Welded Mesh Fence 3D38",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d38",
    aliases: ["3d38", "welded mesh 3d38", "3d 38"],
    category: "Fencing",
    productCode: "FENCE-WM-3D38-001",
    description: "Industrial-grade security fencing system for public buildings and industrial sites. 38x200mm mesh with unique 3D profile. 4-5mm sturdy wires. Affordable with attractive aesthetics.",
    keyFeatures: [
      "Mesh Size: 38mm x 200mm",
      "Wire Diameter: 4mm or 5mm",
      "Standard Panel Width: 2500mm",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: 38x200mm with 3D reinforcement profile",
      "Wire: 4mm or 5mm galvanized steel",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "Posts: 50x50mm, 60x60mm, 50x100mm — multiple mounting options",
      "Anti-climb: 30mm spikes, optional 3/6 barbed wires, concertina roll",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438", "Aramco"]
  },
  {
    name: "Welded Mesh Fence 3D Extra",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d-extra",
    aliases: ["3d extra", "welded mesh 3d extra", "extra strong welded mesh"],
    category: "Fencing",
    productCode: "FENCE-WM-3DEXTRA-001",
    description: "Advanced fencing with superior security and extended lifespan. 3D structure with V-shaped supports enhancing strength while preserving visual appeal. 4mm vertical + 6mm horizontal galvanized steel with protective powder coating.",
    keyFeatures: [
      "Mesh Size: Two sections of 200x50mm and five of 200x25mm",
      "Wire Diameter: 4mm vertical and 6mm horizontal",
      "Standard Panel Width: 2500mm",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Post Dimensions: 50x50mm (≤1.5m), 60x60mm (≤3m), 50x100mm (≤6m)",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: Two sections 200x50mm + five sections 200x25mm",
      "Wire: 4mm vertical, 6mm horizontal, galvanized steel",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "3D profile with V-shaped supports for reinforcement",
      "Anti-climb: 30mm spikes, optional barbed wires (3/6 rows), concertina roll",
      "Fittings: 40x50mm metal clips or 50x5mm flat bars, 8mm bolts at 400mm",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438"]
  },
  {
    name: "Welded Mesh Fence 2D656",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d656",
    aliases: ["2d656", "welded mesh 2d656", "2d 656"],
    category: "Fencing",
    productCode: "FENCE-WM-2D656-001",
    description: "Flat design combining two 6mm horizontal wires and 5mm vertical wires for top-level protection. Inexpensive yet durable replacement for chain-link fences. Superior durability for commercial spaces.",
    keyFeatures: [
      "Mesh Size: Two sections of 200x50mm and five of 200x25mm",
      "Wire Diameter: 5mm vertical and 6mm horizontal",
      "Standard Panel Width: 2500mm",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Double 6mm horizontal wires + single 5mm vertical (flat profile)",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: Two sections 200x50mm + five sections 200x25mm",
      "Wire: 5mm vertical, 6mm horizontal (double horizontal design)",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "Post Centers: 2510mm",
      "Posts: 50x50mm, 60x60mm, 50x100mm — multiple mounting options",
      "Anti-climb: 30mm spikes, optional 3/6 barbed wires, concertina roll",
      "Fittings: 40x50mm clips or 50x5mm flat bars, 8mm bolts at 400mm",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438"]
  },
  {
    name: "Welded Mesh Fence 2D868",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d868",
    aliases: ["2d868", "welded mesh 2d868", "2d 868"],
    category: "Fencing",
    productCode: "FENCE-WM-2D868-001",
    description: "High-end security boundary with double-wire mesh structure for maximum durability and appearance. Twin 8mm horizontal wires + 6mm vertical. Suitable for commercial facilities, power plants, airports, and high-security zones.",
    keyFeatures: [
      "Mesh Size: 50mm x 200mm",
      "Wire Diameter: Twin 8mm horizontal + 6mm vertical",
      "Standard Panel Width: 2500mm",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Post Centers: 2510mm",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: 50x200mm",
      "Wire: Twin 8mm horizontal + 6mm vertical (flat profile)",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "Zinc alloy galvanization for longevity",
      "Anti-climb: 30mm spikes, optional 3/6 barbed wires, concertina roll",
      "Fittings: 40x50mm clips or 50x5mm flat bars, 8mm bolts at 400mm",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Commercial facilities", "Power plants", "Airports", "High-security zones"]
  },
  {
    name: "Welded Mesh Fence 2D868 Plus",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d868-plus",
    aliases: ["2d868 plus", "welded mesh 2d868 plus"],
    category: "Fencing",
    productCode: "FENCE-WM-2D868PLUS-001",
    description: "Enhanced 2D868 with double horizontal wires for superior structural stability and defensive functions. Twin 8mm horizontal + 6mm vertical. Ideal for maximum security — government, military installations.",
    keyFeatures: [
      "Mesh Size: 25mm x 200mm",
      "Wire Diameter: Twin 8mm horizontal + 6mm vertical",
      "Standard Panel Width: 2500mm",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "25mm vertical spacing — dense, highly resistant to cutting",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: 25x200mm (dense, highly cut-resistant)",
      "Wire: Twin 8mm horizontal + 6mm vertical",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "Anti-climb: 30mm spikes, optional 3/6 barbed wires, concertina roll",
      "Fittings: 40x50mm clips or 50x5mm flat bars, 8mm bolts at 400mm",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Government facilities", "Military installations", "Maximum security sites"]
  },
  {
    name: "Welded Mesh Secure 476",
    url: "https://www.hitechfence.com/welded-mesh-secure-476",
    aliases: ["secure 476", "secure476", "welded mesh secure 476"],
    category: "Fencing",
    productCode: "FENCE-WM-SECURE476-001",
    description: "Advanced security mesh system providing maximum protective capabilities. 76.2x12.5mm mesh with 4-5mm wires. High-strength materials with durable design. Suitable for prisons, embassies, and security-conscious buildings.",
    keyFeatures: [
      "Mesh Size: 76.2 x 12.5mm",
      "Wire Diameter: 4mm or 5mm",
      "Standard Panel Width: 2500mm",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Post Dimensions: 50x50mm (≤1.5m), 60x60mm (≤3m), 50x100mm (≤6m)",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: 76.2 x 12.5mm (extremely tight — anti-climb/anti-cut)",
      "Wire: 4mm or 5mm galvanized steel",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "Anti-climb: 30mm spikes, optional 3/6 barbed wires, concertina roll",
      "Fittings: 40x50mm clips or 50x5mm flat bars, 8mm bolts at 400mm",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Prisons", "Embassies", "Computer rooms", "Security-conscious buildings", "High-security areas"]
  },
  {
    name: "Welded Mesh Secure 476 Double",
    url: "https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl",
    aliases: ["secure 476 double", "secure476 double", "double secure 476"],
    category: "Fencing",
    productCode: "FENCE-WM-SECURE476D-001",
    description: "Maximum strength security with double-wire structure. Two overlapping 4mm wire layers for exceptional resistance against impact and cutting. For embassies, strategic facilities, and maximum security sites.",
    keyFeatures: [
      "Mesh Size: 76.2 x 12.5mm with 2D profile",
      "Wire Diameter: Dual 4mm wire layers (double-wire construction)",
      "Standard Panel Width: 2500mm",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Double-wire construction — maximum anti-climb and anti-cut",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Mesh: 76.2 x 12.5mm with special 2D profile",
      "Wire: Dual 4mm overlapping wire layers",
      "Panel: 2500mm wide x 950/1450/1950mm (stackable to 6000mm)",
      "Highly resistant to climbing and cutting",
      "Anti-climb: 30mm spikes, optional 3/6 barbed wires, concertina roll",
      "Fittings: 40x50mm clips or 50x5mm flat bars, 8mm bolts at 400mm",
      "Finishing: HDG (BS EN ISO 1461), Powder Coated (BS EN 13438), Marine-Grade, PVC Coated"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Embassies", "Strategic facilities", "Maximum security sites", "High-risk installations"]
  },
  {
    name: "Security Mesh Fence",
    url: "https://www.hitechfence.com/security-mesh-fence",
    aliases: ["security mesh", "security fence", "high security mesh"],
    category: "Fencing",
    productCode: "FENCE-SECURITYMESH-001",
    description: "Cutting-edge fencing system delivering top-tier protection for properties and public spaces. Built from durable, high-quality materials forming a strong barrier. Elegant appearance suitable for industrial zones and individual territories. HCIS (SAIS) compliant with Class 1-4 security levels. Approved Aramco vendor.",
    keyFeatures: [
      "Security, Style, Strength, Sustainability",
      "HCIS (SAIS) compliant — Class 1 (basic) to Class 4 (maximum anti-intrusion)",
      "Aramco approved vendor — Type 2 through Type 5 fencing solutions",
      "Corrosion-resistant materials",
      "Adaptable designs with environmentally friendly materials",
      "Anti-climb and anti-cut design"
    ],
    technicalSpecs: [
      "HCIS Compliance: Class 1 (basic perimeter) to Class 4 (maximum anti-intrusion)",
      "Aramco Types: Type 2 (chain link + barbed wire), Type 3 (welded mesh panels), Type 4/5 (high-security anti-climb mesh + intrusion detection)",
      "Hitech provides full documentation for project approvals",
      "Related products: Palisade, Spike Fence, Bow Top, Anti-Climb, Decorative, Ornamental, Guard Rails"
    ],
    compliance: ["HCIS", "SAIS", "Aramco"],
    applications: ["Commercial", "Residential", "Industrial", "Sports Facilities", "Public Spaces"]
  },
  {
    name: "Welded Mesh Fence Solutions",
    url: "https://www.hitechfence.com/high-quality-welded-mesh-fence-solutions",
    aliases: ["welded mesh", "weld mesh", "welded mesh fence solutions"],
    category: "Fencing",
    productCode: "FENCE-WM-001",
    description: "Complete range of welded mesh fence solutions. Made from galvanized steel providing added durability and impact resistance. High visibility, excellent ventilation, and firm security. Range from 3D50 to Secure 476 Double.",
    keyFeatures: [
      "Complete range: 3D50, 3D38, 3D Extra, 2D656, 2D868, 2D868 Plus, Secure 476, Secure 476 Double, Decorative",
      "Panel width: 2500mm (customizable)",
      "Panel heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Post dimensions: 50x50mm (≤1.5m), 60x60mm SHS (≤3m), 50x100mm RHS (≤6m)",
      "Tensile strength: Min. 500 N/mm²",
      "Welding strength: 50% of total tensile (EN 10223-7)",
      "3D panel: V-shaped bends for rigidity and modern appearance",
      "2D panel: Flat, simpler, cost-effective for large perimeters"
    ],
    technicalSpecs: [
      "3D50: 50x200mm | 5mm wire | Residential, parks, schools",
      "3D38: 38x200mm | 4mm wire | Factories, offices",
      "3D Extra: 200x25/50mm | 4mm vert/6mm horiz | Industrial, prisons, military",
      "2D656: 200x25/50mm | 5mm vert/6mm horiz | Sports, industrial",
      "2D868: 50x200mm | 8mm horiz/6mm vert | Power plants, airports, high-security",
      "2D868 Plus: 25x200mm | 8mm horiz/6mm vert | Government, military",
      "Secure 476: 76.2x12.5mm | 4mm wire | Prisons, embassies",
      "Secure 476 Double: 76.2x12.5mm | Dual 4mm | Maximum security",
      "Decorative: Custom mesh | 4-6mm wire | Parks, gardens, architectural",
      "Dual-layer protection: HDG + powder coating for Saudi climate",
      "Marine-grade for coastal locations (Jeddah, Yanbu, Jubail)"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438", "HCIS", "Aramco"]
  },

  // ============================================================
  // HIGH-SECURITY FENCING CATEGORY
  // ============================================================
  {
    name: "Anti Climb Fence",
    url: "https://www.hitechfence.com/anti-climb-fence",
    aliases: ["anti climb", "anticlimb", "anti-climb", "358 fence", "barbed top fence", "barbed top"],
    category: "High-Security Fencing",
    productCode: "FENCE-ANTICLIMB-001",
    description: "Strong security solution engineered to create a safe space. Features a fastened mesh pattern with tiny apertures, reducing the potential for intruders to gain a foothold. Complies with BS EN 1722-9 standards. Ideal for high-security environments.",
    keyFeatures: [
      "Anti-Climb & Anti-Cut Design — maximum protection against climbing and cutting",
      "BS EN 1722-9 Compliant",
      "Double Steel Combs on panels over 1500mm (25x2mm steel comb)",
      "Welded Pale-through-Rail — each pale welded through the rail for extreme durability",
      "Concealed Fixing — rail-to-post fixings hidden, tamper-resistant",
      "Versatile Mounting: wall-mounted, inset, or freestanding",
      "Terrain Adjustability: raked or stepped configurations for sloping ground",
      "Safe Pale Spacing: 150mm center-to-center, 60mm above ground"
    ],
    technicalSpecs: [
      "Posts: 60x60mm rectangular hollow section, 3mm thickness, 3000mm center-to-center spacing",
      "Panels: 3000mm width, 19 cylindrical pales (32mm dia, 2mm thickness)",
      "Rails: 60x30x2mm horizontal RHS rails",
      "Double Steel Comb: 25x2mm for panels over 1500mm, plus additional rail above pale base",
      "All joints exclusively welded (no nut-and-bolt assemblies)",
      "Post installation: ground placement or 250x250mm base plate (10mm thickness)",
      "HDS150: 1.50m height | Post 63.5x63.5x2mm | Concrete 250x250x700 | Base Plate 150x150x10mm | Rail 60x30x2mm",
      "HDS180: 1.80m height | Post 63.5x63.5x2mm | Concrete 250x250x800 | Base Plate 150x150x10mm | Rail 60x30x2mm",
      "HDS200: 2.00m height | Post 63.5x63.5x2mm | Concrete 250x250x800 | Base Plate 250x250x10mm | Rail 60x30x2mm",
      "HDS250: 2.50m height | Post 63.5x63.5x2mm | Concrete 250x250x800 | Base Plate 250x250x10mm | Rail 60x30x2mm",
      "HDS290: 2.90m height | Post 63.5x63.5x2mm | Concrete 300x250x900 | Base Plate 250x250x10mm | Rail 60x30x2mm",
      "HDS300: 3.00m height | Post 63.5x63.5x2mm | Concrete 300x250x900 | Base Plate 250x250x10mm | Rail 60x30x2mm",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade Protection, PVC Coating"
    ],
    compliance: ["BS EN 1722-9", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Residential areas (private properties)", "High-security environments", "Government buildings", "Commercial properties"]
  },
  {
    name: "Anti-Drone Fence",
    url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
    aliases: ["anti drone", "antidrone", "anti-drone", "drone fence", "uav fence", "aerial defense fence", "drone protection"],
    category: "High-Security Fencing",
    productCode: "FENCE-ANTIDRONE-001",
    description: "Strategically engineered vertical defense that protects valuable infrastructure from hostile drone incursions. The first physical aerial defense interface designed to target, pause, and eliminate drones before they reach sensitive areas. Designed according to HCIS SEC-21 guidelines.",
    keyFeatures: [
      "High-Strength Fabric Mesh: Galvanized steel wire, ≥1350 MPa tensile strength",
      "Intercepts drones at 250 km/h, weight up to 80 kg with possible 5 kg explosive payload",
      "Robust Pole Design: 3 meters above asset with 30° inward crank angle",
      "Optimized Safety Offset: 7-meter standoff from core asset as blast buffer",
      "Extreme Weather Resistance: -10°C to +60°C, 95% humidity, wind up to 112 km/h",
      "Hot-dip galvanized steel posts (ASTM A123)",
      "Mesh Width: Up to 6 meters for wide-area coverage"
    ],
    technicalSpecs: [
      "Mesh Opening: 100 × 70 mm (ensures limited drone passage)",
      "Wire Type: High-Tensile Galvanized Steel",
      "Wire Diameter: 2.70mm (balanced for flexibility and impact resistance)",
      "Tensile Strength: ≥ 1350 MPa",
      "Wire Rope: 6mm Hot-Dip Galvanized (enhanced structural tension)",
      "Post Height: 3 meters above asset (covers aerial entry zones)",
      "Crank Angle: 30° Inward (redirects or intercepts incoming drones)",
      "Coating Standard: Hot-Dip Galvanized per ASTM A123",
      "Mesh Width: Up to 6 meters (wide-area coverage)",
      "Operating Temperature: -10°C to +60°C",
      "Humidity Tolerance: Up to 95%",
      "Wind Resistance: Up to 112 km/h"
    ],
    compliance: ["HCIS SEC-21", "ASTM A123"],
    applications: ["Petrochemical plants and oil refineries", "Battery energy storage systems", "Electrical transformer yards", "IT infrastructure and data centers", "Water purification and utility plants", "Industrial and manufacturing zones"]
  },
  {
    name: "Palisade Fencing",
    url: "https://www.hitechfence.com/palisade-fencing",
    aliases: ["palisade", "palisade fence", "pale fence", "palisade fencing"],
    category: "High-Security Fencing",
    productCode: "FENCE-PALISADE-001",
    description: "Robust security fencing offering protection against intrusion. Features electrifiable potential, sharp spikes, and compact gaps. Manufactured per BS EN 1722-12. Strong barrier with sleek and robust look.",
    keyFeatures: [
      "Anti-Climb Design — prevents unauthorized access",
      "BS EN 1722-12 Compliant",
      "Electrifiable potential with sharp spikes",
      "Optimized Spacing: 152mm strategic pale gap",
      "Flexible Post Options: base plated, over-length, or cranked",
      "Customizable Tops: barbed wire, razor wire, electric fencing, or CCTV",
      "Sloped Terrain Ready: racked or stepped panels"
    ],
    technicalSpecs: [
      "Posts: 102x44mm RSJ section or 127x76mm universal beams",
      "Post Pitch: 2750mm or 3000mm center-to-center",
      "Panels: 3000mm height, vertical pales from 2mm thick MS sheet ('W' or 'D' shapes)",
      "Rails: Two RSA rails (50x50x2mm) at top and bottom",
      "Pale Gap: 152mm strategic spacing",
      "Fish Plate: 40x5x150mm loose for stability",
      "Post installation: embedded in concrete or 250x250x10mm base plate",
      "HIPLS100: 1.00m | Pale 0.95m | 2mmW/3mmD | Post 102x44mm | Rail 50x50x5mm",
      "HIPLS150: 1.50m | Pale 1.45m | 2mmW/3mmD | Post 102x44mm | Rail 50x50x5mm",
      "HIPLS200: 2.00m | Pale 1.95m | 2mmW/3mmD | Post 102x44mm | Rail 50x50x5mm",
      "HIPLS250: 2.50m | Pale 2.50m | 2mmW/3mmD | Post 102x44mm | Rail 50x50x5mm",
      "HIPLS275: 2.75m | Pale 2.70m | 2mmW/3mmD | Post 127x76mm | Rail 50x50x5mm",
      "HIPLS300: 3.00m | Pale 2.90m | 2mmW/3mmD | Post 127x76mm | Rail 50x50x5mm",
      "Single Leaf Gates: 3000x6000mm max (sliding/swing)",
      "Double Leaf Gates: 3000x12000mm max (sliding/swing)",
      "Gate Features: 180° opening, tamper-proof hinges, 50x50x4mm angle iron frame",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade, PVC Coating"
    ],
    compliance: ["BS EN 1722-12", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Residential areas", "Commercial properties", "Industrial zones", "High-security facilities"]
  },
  {
    name: "Spike Fence",
    url: "https://www.hitechfence.com/spike-fence",
    aliases: ["spike fence", "spiked fence", "spiked fence", "spike security"],
    category: "High-Security Fencing",
    productCode: "FENCE-SPIKE-001",
    description: "Spike fences constructed for added security and deterrence against unauthorized access. Features pointed spikes and imposing look. 3000mm tall with two vertical pales fastened with horizontal rails. BS EN 1722-12 compliant.",
    keyFeatures: [
      "Anti-Climb Protection with pointed spikes",
      "BS EN 1722-12 Compliant",
      "Safe Spacing: 140mm center-to-center, 122mm post-to-pale",
      "10mm diameter bar welded at 45° on each pale towards ground",
      "Multiple Post Options: base plated, over-length, or cranked",
      "Custom Tops: barbed wire, razor wire, electric fencing, or CCTV",
      "Sloped Terrain Ready"
    ],
    technicalSpecs: [
      "Posts: 60x60mm rectangular hollow section, 2mm thickness",
      "Panels: 3000mm width, 25x2mm square hollow vertical pales",
      "Rails: Two 60x30x2mm horizontal rails (three for 3000mm height)",
      "Lower rail 150mm above ground, upper rail 175mm below pale top",
      "Pale spacing: 140mm apart, 122mm post-to-pale center distance",
      "Spike: 10mm diameter bar welded at 45° angle towards ground",
      "All joints welded for tamper-resistant connection",
      "Post installation: ground or 150x150mm base plate (10mm)",
      "HDE 225: 2.25m | 25mm sq | Post 60x60x2x3050 | Concrete 250x250x800 | Rail 60x30x2mm",
      "HDE 250: 2.50m | 32mm sq | Post 60x60x2x3300 | Concrete 250x250x800 | Rail 60x30x2mm",
      "HDE 300: 3.00m | 32mm sq | Post 60x60x2x3800 | Concrete 300x250x800 | Rail 60x30x2mm",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade, PVC Coating",
      "Compatible gates: single/double leaf, swing/sliding, manual/automatic"
    ],
    compliance: ["BS EN 1722-12", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Residential areas", "High-security perimeters"]
  },

  // ============================================================
  // DECORATIVE FENCING CATEGORY
  // ============================================================
  {
    name: "Bow Top Fencing",
    url: "https://www.hitechfence.com/bow-top-fencing",
    aliases: ["bow top", "bowtop", "bow-top"],
    category: "Decorative Fencing",
    productCode: "FENCE-BOWTOP-001",
    description: "Aesthetic security solution with a pronounced bow and subtle curve, bringing sophistication and a welcoming entrance. Ideal for commercial areas like parks, malls, and schools. Complies with BS EN 1722-9 standards.",
    keyFeatures: [
      "Anti-Climb Design — deters unauthorized access",
      "BS EN 1722-9 Compliant",
      "Safe Pale Spacing — adheres to anti-entrapment building regulations",
      "Concealed Fixing — seamless and clean appearance",
      "Slope Compatible — raked or stepped configurations",
      "Matching Gates — single/double leaf, swing, sliding, tracked, manual or automatic",
      "Curved tops of pales cut at 45° angle pointing downward for enhanced security"
    ],
    technicalSpecs: [
      "Posts: 60x3mm round sections, matching fence panel height",
      "Panels: Up to 1800mm height, 19mm hollow round pales, horizontal RHS rails (60x30x2mm)",
      "Mounting: Over-length for ground fixing, base plate for concrete anchoring, or cranked for wall mounting",
      "HTB100: 1.00m height | Post 60x3mm round | Concrete 250x250x600 | Base Plate 350x300x150 | Rail 60x30x2mm",
      "HTB120: 1.20m height | Post 60x3mm round | Concrete 250x250x700 | Base Plate 350x300x230 | Rail 60x30x2mm",
      "HTB150: 1.50m height | Post 60x3mm round | Concrete 250x250x800 | Base Plate 350x300x250 | Rail 60x30x2mm",
      "HTB180: 1.80m height | Post 60x3mm round | Post 60x3mm round | Concrete 250x250x800 | Base Plate 350x300x250 | Rail 60x30x2mm",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade Protection, PVC Coating"
    ],
    compliance: ["BS EN 1722-9", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Parks", "Malls", "Schools", "Playgrounds", "Commercial areas", "Residential areas"]
  },
  {
    name: "Ornamental Fence",
    url: "https://www.hitechfence.com/ornamental-fence",
    aliases: ["ornamental", "decorative ornamental", "elegant fence", "villa fence", "ornamental fence", "seamless protecting barrier"],
    category: "Decorative Fencing",
    productCode: "FENCE-ORNAMENTAL-001",
    description: "Ornamental fences feature sturdy panels and robust posts, ensuring resilience against deterrents. Strategic arrangement of pales and pointed artistic panels adds extra layer of protection and sophistication. Compliant with BS EN 1722-12 standards.",
    keyFeatures: [
      "Anti-Climb Design — prevents unauthorized climbing",
      "BS EN 1722-12 Compliant",
      "Safe Pale Spacing — aligns with anti-luring building guidelines",
      "Multiple Post Options: base plated, over-length, or cranked",
      "Custom Post Tops: supports barbed wire, razor wire, electric fencing, or CCTV",
      "Sloping Terrain: racked or stepped panels",
      "390mm extra pales; all pales cut at 45° angle"
    ],
    technicalSpecs: [
      "Posts: 60x60mm rectangular hollow sections, 2mm thickness, 3000mm center-to-center",
      "Panels: 3000mm width, 25mm square pipes (2mm) up to 2250mm height, 32mm square for taller",
      "Rails: Two horizontal rails (60x30x2mm) — one 175mm above ground, one 175mm below top",
      "All joints welded (no nut-and-bolt mechanism)",
      "Post installation: ground or 150x150mm base plate (10mm)",
      "HDE 225: 2.25m | 25mm sq pales | Post 60x60x2x3050mm | Concrete 250x250x800 | Base Plate 350x300x430 | Rail 60x30x2mm",
      "HDE 250: 2.50m | 32mm sq pales | Post 60x60x2x3300mm | Concrete 250x250x800 | Base Plate 350x300x430 | Rail 60x30x2mm",
      "HDE 300: 3.00m | 32mm sq pales | Post 60x60x2x3800mm | Concrete 300x250x800 | Base Plate 350x300x610 | Rail 60x30x2mm",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade, PVC Coating",
      "Matching Gates: double leaf, swing, sliding, tracked — manual or automatic"
    ],
    compliance: ["BS EN 1722-12", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Residential areas", "Commercial properties"]
  },
  {
    name: "Decorative Fence",
    url: "https://www.hitechfence.com/decorative-fence",
    aliases: ["decorative", "decorative fence", "aesthetic fence"],
    category: "Decorative Fencing",
    productCode: "FENCE-DECORATIVE-001",
    description: "Decorative fences that fulfill security perimeters with architectural style. Crafted to decorate gardens, yards, and patios while exuding a welcoming atmosphere. Combines architectural beauty with high performance for modern security fencing. BS EN 1722-12 certified.",
    keyFeatures: [
      "Anti-Climb Design — prevents climbing attempts",
      "BS EN 1722-12 Certified",
      "Safe Pale Spacing — 140mm center-to-center",
      "Post Flexibility: base plated, over-length, or cranked",
      "Top Mount Options: barbed wire, razor wire, electric fencing, or CCTV",
      "Adapts to Slopes — raked and stepped panels",
      "Scalable Design — modular system for various sizes",
      "Pale tops cut at 45° angle for anti-climbing security"
    ],
    technicalSpecs: [
      "Posts: 60x60mm rectangular hollow section, 3mm thickness, 3000mm center-to-center spacing",
      "Panels: 3000mm width, 25mm dia pales (up to 2000mm height) or 32mm dia (taller), CHS round pipes, 2mm thickness",
      "Rails: 60x30x2mm horizontal RHS rails — bottom rail 150mm above ground, top rail 175mm from top pale",
      "Pale Spacing: 140mm center-to-center, 122mm between post and panel",
      "All joints exclusively welded (no nut-and-bolt system)",
      "Post installation: ground placement or 150x150mm base plate (10mm thickness)",
      "HDD150: 1.5m height | Post 60x60x3mm | Concrete 250x250x700 | Base Plate 300x300x250 | Rail 60x30x2mm",
      "HDD180: 1.8m height | Post 60x60x3mm | Concrete 250x250x700 | Base Plate 300x300x250 | Rail 60x30x2mm",
      "HDD200: 2.0m height | Post 60x60x3mm | Concrete 250x250x800 | Base Plate 300x300x350 | Rail 60x30x2mm",
      "HDD2500: 2.5m height | Post 60x60x3mm | Concrete 250x250x800 | Rail 60x30x2mm",
      "HDD2900: 2.9m height | Post 60x60x3mm | Concrete 250x250x900 | Rail 60x30x2mm",
      "HDD3000: 3.0m height | Post 60x60x3mm | Concrete 250x250x900 | Rail 60x30x2mm",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade Protection, PVC Coating",
      "Matching Gates: double leaf, swing, sliding, tracked — manual or automatic"
    ],
    compliance: ["BS EN 1722-12", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Residential areas", "Gardens", "Yards", "Patios", "Commercial properties"]
  },
  {
    name: "Decorative Welded Mesh Fence",
    url: "https://www.hitechfence.com/welded-mesh-decorative-fence",
    aliases: ["decorative welded mesh", "welded mesh decorative", "decorative mesh fence"],
    category: "Decorative Fencing",
    productCode: "FENCE-WM-DECORATIVE-001",
    description: "Welded Mesh Decorative Fence uniting aesthetic appeal with protective properties. Elaborate patterns with strong welded mesh design. Weather-proof materials with optional customization for residential, commercial, and public areas.",
    keyFeatures: [
      "Wire Diameter: 4mm, 5mm, or 6mm (vertical & horizontal)",
      "Material: Galvanized steel",
      "Post Dimensions: 50x50mm (≤1.5m), 60x60mm SHS (≤3000mm), 50x100mm RHS (≤6000mm)",
      "Standard Panel Width: 2500mm (customizable)",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable up to 6000mm)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile strength (EN 10223-7)",
      "Colors: RAL 9005 Black, RAL 6005 Green, customizable"
    ],
    technicalSpecs: [
      "Wire Diameter: 4mm, 5mm, or 6mm",
      "Panel Width: 2500mm (customizable)",
      "Panel Heights: 950mm, 1450mm, 1950mm (stackable to 6000mm)",
      "Post Centers: 2500mm (customizable)",
      "Tensile Strength: Min. 500 N/mm²",
      "Welding Strength: 50% of total tensile (EN 10223-7)",
      "Posts: 60x60mm and 40x80mm profiles, mounting: over-length, base plated, cranked, plastic cap, 45° crank, double Y crank",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade, PVC Coating"
    ],
    compliance: ["EN 10223-7", "BS EN ISO 1461", "BS EN 13438"],
    applications: ["Residential areas", "Commercial properties", "Public buildings and parks"]
  },

  // ============================================================
  // TEMPORARY FENCING CATEGORY
  // ============================================================
  {
    name: "Temporary Fence",
    url: "https://www.hitechfence.com/temp-fence",
    aliases: ["temporary fence", "temp fence", "temporary fencing", "portable fence", "temp heras", "temp fence panels", "heras panels"],
    category: "Temporary Fencing",
    productCode: "FENCE-TEMP-001",
    description: "Temp Fence system providing fast and effective temporary fencing. Panels offer security and safety through flexible, simple installation for construction sites, events, and emergency response. Smart weld technology for durability.",
    keyFeatures: [
      "Portability: Easy to transport and relocate",
      "Durability: Built for long-term results",
      "Flexibility: Adapts to various site conditions",
      "H1 Panel: 50x200 mesh, 3mm wire, 33.5mm frame, 3500mm L x 1200/2000mm H",
      "100% Stronger, Tested, Traceable, Strengthened",
      "Heavy Duty Anti-Climb Panel",
      "Impact resistant"
    ],
    technicalSpecs: [
      "H1: Temp Heras Fence | 50x200 mesh | 3mm wire | 33.5mm dia frame | 3500mm L x 1200/2000mm H",
      "H2-H4: Temp Heras Fence (Round) | 50x200 mesh | 3500mm length",
      "H5: Temp Heras Fence (Round) | Corrugated Sheet 0.5mm thick",
      "Standard Colors: Black, Green, Brown, Grey (RAL 9003) — custom available",
      "Finishing: Standard (HDG), Powder Coated (BS EN 1461 + BS EN 13438), Marine Coat, PVC Coating"
    ],
    applications: ["Event management (concerts, festivals, sporting events)", "Construction sites", "Emergency response"]
  },
  {
    name: "Heras Fencing",
    url: "https://www.hitechfence.com/heras-fencing",
    aliases: ["heras", "heras fence", "heras panels", "heras fencing", "سياج هراس"],
    category: "Temporary Fencing",
    productCode: "FENCE-HERAS-001",
    description: "Range of temporary enclosures made of Heras panels (سياج هراس), which are highly durable and adaptable. Used for temporary site security on construction sites, crowd control during events, or temporary working at height structures. Quick and easy to emplace and very sturdy.",
    keyFeatures: [
      "Featured Products: Temp Fence, Crowd Barrier, Temporary Gate",
      "Temp Fence — easily reconfigured or relocated as project needs change",
      "Crowd Barrier — safe and organized crowd control for events",
      "Temporary Gate — secure entry points, easy integration with other fencing",
      "Panels designed for reuse across multiple projects",
      "Quick-to-deploy solutions with agile and intuitive structures",
      "Built following professional safety requirements"
    ],
    technicalSpecs: [
      "Products: Temp Fence, Crowd Barrier, Temporary Gate",
      "Reusability: Panels designed for reuse across multiple projects",
      "Installation: Quick-to-deploy with intuitive structures"
    ],
    applications: ["Construction sites", "Crowd control at events", "Temporary working at height", "Site security"]
  },

  // ============================================================
  // BARRIERS CATEGORY
  // ============================================================
  {
    name: "Crowd Barriers",
    url: "https://www.hitechfence.com/crowd-barriers",
    aliases: ["crowd barrier", "crowd control", "crowd management barrier", "حاجز الحشد"],
    category: "Barriers",
    productCode: "FENCE-CROWD-001",
    description: "Hitech brand Crowd Barriers (حاجز الحشد) provide security and management solutions for indoor events and outdoor building areas. Exceptional crowd management features for secure and efficient space management. Designed for outdoor conditions and heavy usage.",
    keyFeatures: [
      "Frame Size: 1100 x 2300mm, Frame Pipe: 33mm diameter",
      "C1 Model: 18 bars, 112mm spacing — Colors: Black, Green, Gray, Brown, Custom (RAL 9003)",
      "C2 Model: 15 bars, 133mm spacing — Custom colors available",
      "100% Stronger, Tested, Strengthened than standard barriers",
      "Heavy Duty Anti-Climb Panel fabrication",
      "Impact Resistant — mesh size and material strength combined",
      "Maximum Wind Speed Tolerance: 9.59 m/s (21.46 mph)",
      "Good Color Stability through all environmental factors"
    ],
    technicalSpecs: [
      "95% Zinc / SP Aluminum Coated: 18 bars, 16mm bar dia, 112mm spacing, 1100x2300mm frame, 33mm pipe",
      "Hot Dip Galvanized: 15 bars, 16mm bar dia, 133mm spacing, 1100x2300mm frame, 33mm pipe",
      "HDG + Electrostatic Polyester: 15 bars, 16mm bar dia, 133mm spacing, 1100x2300mm frame, 33mm pipe",
      "HDG + PVC Coated: 15 bars, 16mm bar dia, 133mm spacing, 1100x2300mm frame, 33mm pipe",
      "C1: Crowd Barrier, 18 bars, 112mm spacing, 1100mm H, 2300mm W, RAL 9003",
      "C2: Crowd Barrier, 15 bars, 133mm spacing, 1100mm H, 2300mm W, Custom colors",
      "Max Wind Speed: 9.59 m/s (21.46 mph)",
      "Finishing: Standard (HDG), Powder Coated, Marine Coat, PVC Coating"
    ],
    applications: ["Residential events and large gatherings", "Industrial facilities", "Public buildings and parks", "Solar sites", "Car parks"]
  },
  {
    name: "Jersey Barriers",
    url: "https://www.hitechfence.com/jersey-barriers-in-saudi-arabia",
    aliases: ["jersey barrier", "jersey", "concrete barrier", "plastic barrier", "road barrier", "jersey barriers in saudi"],
    category: "Barriers",
    productCode: "FENCE-JERSEY-001",
    description: "Precast safety barriers designed to control traffic flow, separate lanes, and reduce accident impact. Two main types: Concrete (permanent) and Plastic (temporary). Critical for Saudi Arabia's highways carrying heavy vehicles at extreme temperatures.",
    keyFeatures: [
      "Two Types: Concrete (permanent, 15-25 year service life) and Plastic (temporary, portable)",
      "Concrete: ~3m length, ~1m height, ~0.5m width, ~4-5 tons",
      "Concrete Finish: Natural gray, Red/White stripes, Yellow/Black safety markings",
      "Plastic Models: RB100-RM (1000mm) and RB200-RM (2000mm)",
      "Plastic: Lightweight, water/sand fillable, reusable, reflective tape options",
      "SASO, ASTM C150, C39, A615, D4976 compliance",
      "Service Life: Concrete 15-25 years vs Regular 7-13 years"
    ],
    technicalSpecs: [
      "CONCRETE: Length ~3m (custom), Height ~1m, Width ~0.5m, Weight ~4-5 tons, High-strength reinforced concrete",
      "Concrete Standards: SASO, ASTM C150 (cement), ASTM C39 (compressive strength), ASTM A615 (reinforcement), ISO 9001",
      "PLASTIC RB100-RM: 1000mm L x 800mm H x 450mm Base, Plastic material",
      "PLASTIC RB200-RM: 2000mm L x 800mm H x 460mm Base, Plastic material",
      "Plastic Colors: White/Red, Yellow/Black (Saudi traffic standards)",
      "Plastic Standards: SASO, ASTM D4976 (polyethylene), ASTM D638 (tensile), ASTM D792/D1505 (density), ASTM D1238 (melt flow), ASTM D4956/EN 12899-1 (reflective)",
      "Concrete Advantages: High impact resistance, extreme heat suitable, 20-25 year service life, minimal maintenance",
      "Plastic Advantages: Lightweight & transportable, quick install & remove, water/sand fillable, reusable, reflective tape options"
    ],
    compliance: ["SASO", "ASTM C150", "ASTM C39", "ASTM A615", "ASTM D4976", "ASTM D638", "ISO 9001"],
    applications: ["Highway lane separation", "Long highway medians", "Mega construction projects", "Industrial zones", "Ports and logistics", "Road maintenance", "Event traffic management", "Parking control", "Pedestrian segregation"]
  },
  {
    name: "Guard Rails",
    url: "https://www.hitechfence.com/guard-rails",
    aliases: ["guard rail", "guardrail", "road barrier", "safety rail", "crash barrier", "w beam"],
    category: "Barriers",
    productCode: "FENCE-GUARDRAILS-001",
    description: "Effective security measure and barrier for vehicles veering off the road. Redirects impact forces, minimizing damage and protecting people and property. Installed along roads, bridges, ports, docks, and stations where deviation risks are high.",
    keyFeatures: [
      "Re-Directive End Terminal — manages vehicle impacts up to 60 km/h",
      "Posts: C channel steel, 150x75x5mm, 2000mm center-to-center spacing",
      "Rails: W-shaped 83x310mm profile, 3000mm standard length",
      "Rail Thickness: 2mm (up to 1100mm), 2.5mm (up to 1800mm), 3mm (up to 2200mm)",
      "Curved end rails: Up to 600mm for customized installations",
      "Space-Efficient, Repair-Friendly, Urban-Centric Design",
      "Terrain Flexibility — sloped, curved, or irregular surfaces"
    ],
    technicalSpecs: [
      "Posts: C channel 150x75x5mm, up to 2200mm height, 2000mm center-to-center",
      "Rails: W-shaped metal sheets 83x310mm, 2-3mm thickness, 3000mm standard length",
      "HIGR2011: Post 1.1m | C150x75x5mm | Rail 2mm | 3.0m length | Pitch 2000mm | Splice 3x83x310 L318mm | Slotted Hole 22x30mm",
      "HIGR2518: Post 1.8m | C150x75x5mm | Rail 2.5mm | 3.0m length | Pitch 2000mm | Splice 3x83x310 L318mm | Slotted Hole 22x30mm",
      "HIGR3022: Post 2.2m | C150x75x5mm | Rail 3mm | 3.0m length | Pitch 2000mm | Splice 3x83x310 L318mm | Slotted Hole 22x30mm",
      "Rail-to-rail: W-shaped sheet slice (318mm) with M1250 hexagonal bolts",
      "Rail-to-post: Optional spacer (150x75x5mm, 356mm) with M1650 hexagonal bolts",
      "Optional: Alignment plates and tie plates for reinforcement",
      "Finishing: Hot-Dip Galvanizing (BS EN ISO 1461), Powder Coating (BS EN 13438), Marine-Grade, PVC Coating"
    ],
    compliance: ["BS EN ISO 1461", "BS EN 13438"],
    applications: ["Roads", "Bridges", "Ports", "Docks", "Stations", "Residential areas"]
  },

  // ============================================================
  // GATES CATEGORY
  // ============================================================
  {
    name: "Sliding Gates",
    url: "https://www.hitechfence.com/sliding-gates",
    aliases: ["sliding gate", "sliding", "cantilever gate", "horizontal gate", "track gate"],
    category: "Gates & Automation",
    productCode: "FENCE-SLIDINGGATE-001",
    description: "Space-efficient sliding gates that open horizontally along the fence line. Available in single leaf (one panel) and double leaf (two panels from center) configurations. Compatible with HCIS fencing systems for integrated perimeter security.",
    keyFeatures: [
      "Single Leaf: one panel, 1000mm–10000mm, suited for foot traffic and light vehicles",
      "Double Leaf: two panels opening from center, 2000mm–custom, suited for trucks and forklifts",
      "SCH 40 posts for structural support",
      "High-strength steel frame",
      "Infill options: mesh or chain link",
      "Heavy-duty tracks and rollers for smooth operation",
      "Locking: padlock or automatic",
      "Compatible with HCIS fencing systems"
    ],
    technicalSpecs: [
      "Single Leaf: one panel, width 1000mm–10000mm, foot traffic/light vehicles",
      "Double Leaf: two panels from center, width 2000mm–custom, trucks/forklifts",
      "Components: SCH 40 posts, high-strength steel frame, mesh/chain link infill, heavy-duty tracks/rollers, padlock/auto locking",
      "Finishing: HDG, Powder Coated (BS EN 1461 + BS EN 13438), Marine Coat, PVC Coating",
      "Compatible with HCIS fencing for integrated perimeter solutions"
    ],
    compliance: ["BS EN 1461", "BS EN 13438", "HCIS"],
    applications: ["Residential entry", "Commercial facilities", "Industrial compounds", "Vehicle access points", "Warehouse loading docks"]
  },
  {
    name: "Swing Gates",
    url: "https://www.hitechfence.com/swing-gate",
    aliases: ["swing gate", "swing", "hinged gate", "double swing gate", "single swing gate"],
    category: "Gates & Automation",
    productCode: "FENCE-SWINGGATE-001",
    description: "Traditional hinged swing gates for pedestrian and vehicle access. Available in single leaf (1000–1800mm for pedestrian entry) and double leaf (2000mm–custom for wide openings/vehicles). Built with SCH 40 posts, 60mm OD frame, and structural reinforcements including bracing, anti-climb, and drop lock for double gates.",
    keyFeatures: [
      "Single Leaf: 1000–1800mm, pedestrian entry",
      "Double Leaf: 2000mm–custom, wide openings for vehicles",
      "SCH 40 posts for structural support",
      "60mm OD frame",
      "Infill: mesh or fabric (galvanized or PVC coated)",
      "Barbed wire: 300mm spacing optional",
      "Structural reinforcements: Bracing, Anti-Climb, Drop Lock (mechanical for double swing)"
    ],
    technicalSpecs: [
      "Single Leaf: 1000–1800mm width, pedestrian entry",
      "Double Leaf: 2000mm–custom width, vehicle access",
      "Components: SCH 40 posts, 60mm OD frame, mesh/fabric (galvanized or PVC), barbed wire (300mm spacing)",
      "Structural Reinforcements: Bracing, Anti-Climb, Drop Lock (mechanical for double swing gates)",
      "Finishing: HDG, Powder Coated (BS EN 1461 + BS EN 13438), Marine Coat"
    ],
    compliance: ["BS EN 1461", "BS EN 13438"],
    applications: ["Pedestrian entry", "Residential driveways", "Commercial vehicle access", "Industrial entry points"]
  },
  {
    name: "Temporary Gates",
    url: "https://www.hitechfence.com/temporary-gate",
    aliases: ["temporary gate", "temp gate", "portable gate", "temp gate", "heras gate"],
    category: "Gates & Automation",
    productCode: "FENCE-TEMPGATE-001",
    description: "Cutting-edge temporary gate solutions for secure entry control for pedestrians and vehicles. Functions as integral part of temporary fencing maintaining complete security and operational effectiveness.",
    keyFeatures: [
      "Portability and Flexibility: integrates with existing fencing",
      "Durability and Strength: resists challenging conditions",
      "Customizable: single/double leaf, swing/sliding variants",
      "G1: Single Leaf Sliding Gate 1000mm | G2: Double Leaf Sliding 3000mm",
      "G3: Single Leaf Swing 1000mm | G4: Double Leaf Swing 3000mm",
      "100% Stronger, Tested, Traceable, Strengthened"
    ],
    technicalSpecs: [
      "G1: Single Leaf Sliding Gate | 1000mm | 33mm frame | Black RAL 9003",
      "G2: Double Leaf Sliding Gate | 3000mm | 33mm frame | Green RAL 9003",
      "G3: Single Leaf Swing Gate | 1000mm | 33mm frame | Brown RAL 9003",
      "G4: Double Leaf Swing Gate | 3000mm | 33mm frame | Gray RAL 9003",
      "Custom options available",
      "Finishing: Standard (HDG), Powder Coated (BS EN 1461 + BS EN 13438), Marine Coat, PVC Coating"
    ],
    applications: ["Event management", "Construction sites", "Emergency areas", "Public events"]
  },
  {
    name: "Electric Gates",
    url: "https://www.hitechfence.com/electric-sliding-gates",
    aliases: ["gate automation", "automated gate", "electric gate", "motorized gate", "electric sliding gate", "motorized swing gate", "FAAC gate", "FAAC400", "FAAC 844"],
    category: "Gates & Automation",
    productCode: "FENCE-ELECTRICGATE-001",
    description: "Motorized electric gate systems featuring FAAC hydraulic and gearmotor technology. Available as Motorized Swing Gates (single/double leaf with FAAC400 SBC motor and hydraulic controls) and Motorized Sliding Gates (horizontal opening with FAAC 844 Gearmotors, single/double leaf). Single-phase power for residential/light commercial, three-phase for industrial. Includes structural reinforcements: bracing (Sch 40 pipe), anti-climb (barbed wire 300mm spacing), and drop lock (mechanical for double swing).",
    keyFeatures: [
      "Motorized Swing Gate: Single/double leaf, FAAC400 SBC motor with hydraulic controls",
      "Motorized Sliding Gate: Horizontal opening, FAAC 844 Gearmotors, single/double leaf",
      "Electrical: Single-phase (simpler, residential/light commercial) or Three-phase (greater power, industrial)",
      "Structural Reinforcements: Bracing (Sch 40 pipe), Anti-Climb (barbed wire 300mm spacing), Drop Lock (mechanical for double swing)",
      "Components: Gate Posts (SCH 40), Frame (high-strength steel), Infill (mesh/galvanized/PVC steel wire), Tracks/Rollers, Locking Mechanism",
      "Single Swing: 1000–1800mm, Double Swing: 2000mm–custom"
    ],
    technicalSpecs: [
      "Motorized Swing Gate: Single/double leaf, FAAC400 SBC motor with hydraulic controls",
      "Motorized Sliding Gate: Horizontal opening, FAAC 844 Gearmotors, single/double leaf",
      "Single-phase: simpler installation, residential/light commercial use",
      "Three-phase: greater power output, industrial/heavy-duty use",
      "Structural Reinforcements: Bracing (Sch 40 pipe), Anti-Climb (barbed wire 300mm spacing), Drop Lock (mechanical for double swing)",
      "Components: Gate Posts (SCH 40), Frame (high-strength steel), Infill (mesh/galvanized/PVC steel wire), Tracks/Rollers, Locking Mechanism",
      "Dimensions: Single Swing 1000–1800mm, Double Swing 2000mm–custom",
      "Finishing: HDG, Powder Coated (BS EN 1461 + BS EN 13438), Marine Coat, PVC Coating"
    ],
    compliance: ["BS EN 1461", "BS EN 13438"],
    applications: ["Residential properties", "Commercial facilities", "Industrial compounds", "High-traffic entry points", "Automated perimeter security"]
  },

  // ============================================================
  // ACCESS CONTROL CATEGORY
  // ============================================================
  {
    name: "Parking Locks",
    url: "https://www.hitechfence.com/parking-lock",
    aliases: ["parking lock", "parking barrier", "parking post", "parking bollard", "car lock"],
    category: "Access Control",
    productCode: "FENCE-PARKINGLOCK-001",
    description: "Advanced parking lock systems offering secure access regulation for parking areas. Features DC6V motor with remote and app control, weather-resistant construction, removable battery, and automatic operation. Operates from -10°C to +55°C with pressure resistance and auto-locking capability.",
    keyFeatures: [
      "Automatic operation with remote/app control",
      "DC6V, ≤1mA quiescent current, ≤1.2A operating current",
      "Arm rise/fall time ≤4s, blocker height 390mm, body height 75mm",
      "Remote control range ≤15m",
      "Weather-resistant: -10°C to +55°C operating range",
      "Removable battery with battery display",
      "Pressure resistance and auto-locking",
      "Manual override available",
      "External pressure notifications"
    ],
    technicalSpecs: [
      "Power: DC6V",
      "Quiescent Current: ≤1mA",
      "Operating Current: ≤1.2A",
      "Arm Rise/Fall Time: ≤4s",
      "Blocker Height: 390mm",
      "Body Height: 75mm",
      "Remote Control Range: ≤15m",
      "Operating Temperature: -10°C to +55°C",
      "Dimensions: 450x450x80mm",
      "Weight: 8kg",
      "Battery: Removable"
    ],
    applications: ["Parking lots", "Residential parking", "Commercial parking", "VIP parking spaces", "Access-regulated areas"]
  },
  {
    name: "Hitech Barrier Solutions",
    url: "https://www.hitechfence.com/hitech-barrier-solutions",
    aliases: ["barrier", "boom barrier", "traffic barrier", "road barrier", "parking barrier", "gate barrier", "HB140", "HB145", "HB150", "HB160", "turnstile", "flap barrier", "HSB60", "HFB100"],
    category: "Access Control",
    productCode: "FENCE-BARRIER-001",
    description: "Comprehensive range of boom barriers, turnstiles, and flap barriers for traffic management and access control. Includes standard and rapid boom barriers (HB140/HB145/HB150/HB160A), turnstiles (HSB60), and flap barriers (HFB100) with anti-ram and crash prevention capabilities.",
    keyFeatures: [
      "HB140 Standard: 6m boom, 5s opening, 140W, 220-240V",
      "HB140 Rapid: 3m boom, 1.5s opening, 140W",
      "HB145 Rapid: 4m boom, 3s opening, 140W, hydraulic, anti-ram",
      "HB150: 3m boom, 0.9s opening, 150W, anti-ram/crash prevention",
      "HB160A: 3m boom, 3s opening, 160W, advertising platform with LED",
      "HSB60 Turnstile: 1000mm width, 1s opening, 60W, bi-directional",
      "HFB100 Flap Barrier: 550mm width, 1s opening, 100W, bi-directional, anti-theft, wireless sync"
    ],
    technicalSpecs: [
      "HB140 Standard: Boom 6m | Opening 5s | 140W | 220-240V",
      "HB140 Rapid: Boom 3m | Opening 1.5s | 140W",
      "HB145 Rapid: Boom 4m | Opening 3s | 140W | Hydraulic | Anti-ram",
      "HB150: Boom 3m | Opening 0.9s | 150W | Anti-ram/Crash prevention",
      "HB160A: Boom 3m | Opening 3s | 160W | Advertising platform with LED",
      "HSB60 Turnstile: Width 1000mm | Opening 1s | 60W | Bi-directional",
      "HFB100 Flap Barrier: Width 550mm | Opening 1s | 100W | Bi-directional | Anti-theft | Wireless sync"
    ],
    applications: ["Government facilities", "Parking lots", "Toll booths", "Buildings", "Sports facilities", "Corporate areas", "High-security access points"]
  },
  {
    name: "Safety Bollards",
    url: "https://www.hitechfence.com/safety-bollards",
    aliases: ["bollard", "safety bollard", "security bollard", "HB600", "hydraulic bollard", "retractable bollard", "rising bollard"],
    category: "Access Control",
    productCode: "FENCE-BOLLARDS-001",
    description: "Hydraulic safety bollards for access control and perimeter security. HB600 model features 600mm height, 219mm diameter, 3.5s opening, and 350W hydraulic system. Strong corrosion resistance, high waterproof level, high cold resistance, and ultra-high synchronization with warning LEDs and reflective stickers.",
    keyFeatures: [
      "HB600: 600mm height, 219mm diameter, 3.5s opening, 350W hydraulic",
      "Strong corrosion resistance",
      "High waterproof level",
      "High cold resistance",
      "Ultra-high synchronization for multi-bollard installations",
      "Warning LEDs for visibility",
      "Reflective stickers for enhanced safety"
    ],
    technicalSpecs: [
      "Model: HB600",
      "Height: 600mm",
      "Diameter: 219mm",
      "Opening Time: 3.5s",
      "Power: 350W hydraulic"
    ],
    applications: ["Security and access control", "Pedestrian zones", "Government facilities", "Historical sites", "High-security perimeters"]
  },

  // ============================================================
  // CABLE TRAY SYSTEMS CATEGORY
  // ============================================================
  {
    name: "Cable Tray System",
    url: "https://www.hitechfence.com/cable-tray-system",
    aliases: ["cable tray", "cable management", "trunking", "cable routing", "cable tray system", "cable support", "cable tray solutions", "cable tray catalogue", "cable tray saudi", "cable tray ksa", "cable tray riyadh"],
    category: "Cable Tray Systems",
    productCode: "BLDG-CABLETRAY-001",
    description: "Hitech cable tray systems deliver reliable and efficient cable management solutions, including perforated trays, ladder-type trays, wire mesh trays, trunking trays, and customized support systems. Engineered for durability and easy installation, they ensure safe routing and organized distribution of power and data cables. Available in light, medium, and heavy duty variants with finishes: Hot Dip Galvanized (HDG), Pre-Galvanized (GI), Aluminum, and Powder Coated.",
    keyFeatures: [
      "4 tray types: Perforated, Trunking, Ladder, Wire Mesh",
      "Light / Medium / Heavy duty variants",
      "Finishes: Hot Dip Galvanized (HDG), Pre-Galvanized (GI), Aluminum, Powder Coated (RAL colors)",
      "Width: 50mm – 1000mm (custom up to 900mm standard)",
      "Height (Flange): 50mm – 150mm",
      "Thickness: 1.0mm (light), 1.5mm (medium), 2.0mm (heavy duty)",
      "Wire Diameter (Wire Mesh): 4mm standard, 5mm heavy reinforced",
      "Standard Length: 2.44m (8ft) or 3.0m (10ft)",
      "Standards: NEMA VE-1, IEC 61537, BS 1449",
      "Full accessories: bends, tees, crosses, reducers, risers, supports",
      "Designed for Saudi climate – extreme temperatures and UV exposure"
    ],
    technicalSpecs: [
      "Material: Mild Steel / GI / HDG / Aluminum",
      "Width Options: 50mm – 1000mm (custom up to 900mm)",
      "Height (Flange): 50mm – 150mm",
      "Thickness: 1.0mm (light duty), 1.5mm (medium duty), 2.0mm (heavy duty)",
      "Wire Diameter (Wire Mesh): 4mm (standard), 5mm (heavy reinforced)",
      "Standard Length: 2.44m (8ft) or 3.0m (10ft) – custom available",
      "Finish: Hot Dip Galvanized (HDG), Pre-Galvanized (GI), Aluminum, Powder Coated (RAL colors)",
      "Load Capacity: Light, Medium, Heavy Duty (per NEMA VE-1 / IEC 61537)",
      "Standards: NEMA VE-1, IEC 61537, BS 1449 (steel sheet)"
    ],
    compliance: ["NEMA VE-1", "IEC 61537", "BS 1449"],
    applications: ["Industrial factories & manufacturing plants", "Commercial buildings (offices, malls, hotels)", "Data centers & IT facilities", "Oil & gas facilities (refineries, petrochemicals)", "Infrastructure & government projects", "Hospitals & universities", "Renewable energy (solar, wind)", "Telecommunications sector"]
  },
  {
    name: "Perforated Cable Tray",
    url: "https://www.hitechfence.com/cable-tray-system",
    aliases: ["perforated tray", "perforated cable tray", "ventilated tray", "perforated type", "htps"],
    category: "Cable Tray Systems",
    description: "Perforated cable tray with uniform holes along base and sides for ventilation and heat dissipation. Available in light, medium, and heavy duty. Best for data centers, control rooms, commercial buildings, and industrial plants.",
    keyFeatures: [
      "Uniform holes for ventilation & heat dissipation",
      "Light / Medium / Heavy duty variants",
      "Product codes: HTPS series (e.g., HTPS50/50-10, HTPS100/300-15, HTPS100/900-20)",
      "Width: 50mm – 900mm",
      "Height: 50mm – 150mm",
      "Thickness: 1.0mm / 1.5mm / 2.0mm",
      "Best for: Data centers, control rooms, commercial buildings"
    ],
    technicalSpecs: [
      "Thickness: 1.0mm (light), 1.5mm (medium), 2.0mm (heavy)",
      "Width range: 50mm – 900mm",
      "Height range: 50mm – 150mm",
      "Standard Length: 2.44m or 3.0m",
      "Finish: HDG, GI, Aluminum, Powder Coated",
      "Components: Straight tray, 90° bend, Tee, Cross, Risers, Reducer"
    ],
    compliance: ["NEMA VE-1", "IEC 61537"],
    applications: ["Data centers", "Control rooms", "Commercial buildings", "Industrial plants"]
  },
  {
    name: "Trunking Cable Tray",
    url: "https://www.hitechfence.com/cable-tray-system",
    aliases: ["trunking tray", "trunking cable tray", "enclosed tray", "trunking type", "covered tray", "trunking system"],
    category: "Cable Tray Systems",
    description: "Enclosed trunking cable tray with removable covers for protection and security. Provides robust support for high-density cabling. Best for manufacturing, data centers, outdoor corridors, and high-density cabling.",
    keyFeatures: [
      "Enclosed design with removable covers",
      "Protection & security for cables",
      "Robust support for high-density cabling",
      "Best for: Manufacturing, data centers, outdoor corridors"
    ],
    technicalSpecs: [
      "Enclosed design with removable covers",
      "Available in light, medium, heavy duty",
      "Standard Length: 2.44m or 3.0m",
      "Finish: HDG, GI, Aluminum, Powder Coated",
      "Components: Straight tray, 90° bend, Tee, Cross, Risers, Reducer"
    ],
    compliance: ["NEMA VE-1", "IEC 61537"],
    applications: ["Manufacturing plants", "Data centers", "High-density cabling", "Outdoor corridors"]
  },
  {
    name: "Ladder Cable Tray",
    url: "https://www.hitechfence.com/cable-tray-system",
    aliases: ["ladder tray", "ladder cable tray", "ladder type", "htls", "rung tray", "heavy cable tray"],
    category: "Cable Tray Systems",
    description: "Ladder cable tray with two parallel side rails connected by cross rungs. High load-bearing capacity with excellent ventilation. Best for heavy power cables, industrial plants, substations, and large MEP projects.",
    keyFeatures: [
      "Two parallel side rails with cross rungs",
      "High load-bearing capacity",
      "Excellent ventilation",
      "Product codes: HTLS series (e.g., HTLS50/50-10, HTLS100/150-10)",
      "Best for: Heavy power cables, substations, large MEP projects"
    ],
    technicalSpecs: [
      "Side rails with cross rungs design",
      "Available in light, medium, heavy duty",
      "Standard Length: 2.44m or 3.0m",
      "Finish: HDG, GI, Aluminum, Powder Coated",
      "Components: Straight ladder, 90° bend, Tee, Cross, Risers"
    ],
    compliance: ["NEMA VE-1", "IEC 61537"],
    applications: ["Heavy power cables", "Industrial plants", "Substations", "Large MEP projects"]
  },
  {
    name: "Wire Mesh Cable Tray",
    url: "https://www.hitechfence.com/cable-tray-system",
    aliases: ["wire mesh tray", "wire mesh cable tray", "basket tray", "mesh tray", "htms", "cable basket", "open grid tray"],
    category: "Cable Tray Systems",
    description: "Wire mesh cable tray (basket tray) with open-grid design using 4mm or 5mm wire diameter. Excellent airflow and easy reconfiguration for frequent cable changes. Best for data centers, telecom rooms, office buildings.",
    keyFeatures: [
      "Open-grid (basket) design",
      "Wire diameter: 4mm (standard), 5mm (heavy reinforced)",
      "Excellent airflow & easy reconfiguration",
      "Product codes: HTMS series (e.g., HTMS50/50-4, HTMS150/150-4)",
      "Best for: Data centers, telecom rooms, frequent cable changes"
    ],
    technicalSpecs: [
      "Wire Diameter: 4mm (standard), 5mm (heavy reinforced)",
      "Width range: 50mm – 150mm",
      "Height range: 50mm – 150mm",
      "Standard Length: 3.0m",
      "Finish: HDG, GI, Aluminum, Powder Coated",
      "Components: Straight mesh, 90° bend, Tee, Cross, Riser, Reducer"
    ],
    compliance: ["NEMA VE-1", "IEC 61537"],
    applications: ["Data centers", "Telecom rooms", "Office buildings", "Frequent cable changes"]
  },

  // ============================================================
  // INFRASTRUCTURE & SERVICES
  // ============================================================
  {
    name: "BIS Metal Pipe Accessories",
    url: "https://www.hitechfence.com/metal-pipe-accessories-in-saudi-arabia",
    aliases: ["bis", "metal pipe", "pipe accessories", "pipe fittings"],
    category: "Infrastructure",
    description: "BIS metal pipe accessories for industrial and construction applications in Saudi Arabia.",
    keyFeatures: ["Industrial grade", "Construction suitable", "BIS certified", "Various fittings"]
  },
  {
    name: "Powder Coating Services",
    url: "https://www.hitechfence.com/powder-coating-services-in-saudi-arabia",
    aliases: ["powder coating", "coating", "surface treatment", "painting", "powder coat", "polyester coating", "PVC coating"],
    category: "Services",
    productCode: "SVC-POWDER-001",
    description: "Professional powder coating services for durable metal finishing. Full process: surface preparation → powder application → curing → quality inspection. Capabilities include metal/stainless steel coating, industrial solutions, and custom finishes. Polyester vs PVC options compared across UV resistance, corrosion, color retention, impact, weather, and finish quality.",
    keyFeatures: [
      "Full process: Surface prep → Powder application → Curing → Quality inspection",
      "Polyester vs PVC options: UV resistance, corrosion, color retention, impact, weather, finish comparison",
      "Powder coating vs galvanized comparison available",
      "Powder coating vs liquid paint comparison available",
      "Capabilities: Metal/stainless steel, industrial, custom solutions",
      "Durability: Long-lasting, minimal maintenance",
      "Aesthetics: Multiple colors and professional finish",
      "Eco-friendly: Low VOCs, sustainable alternative to liquid paints"
    ],
    technicalSpecs: [
      "Process: Surface preparation → Powder application → Curing → Quality inspection",
      "Coating Types: Polyester (UV resistant, good color retention, weather resistant, smooth/gloss finish) vs PVC (corrosion resistant, good impact, weather resistant, textured finish)",
      "Comparison: Powder coating vs galvanized — superior aesthetics and color, vs liquid paint — better durability and eco-friendly (low VOCs)",
      "Materials: Metal, stainless steel, industrial applications",
      "Custom solutions available for specific project requirements"
    ],
    applications: ["Fencing and gates", "Industrial equipment", "Architectural metalwork", "Construction materials", "Custom fabrication projects"]
  },
  {
    name: "Laser Cutting Fabrication",
    url: "https://www.hitechfence.com/laser-cutting-fabrication",
    aliases: ["laser cutting", "fabrication", "custom cutting", "steel fabrication", "CNC laser", "tube laser", "metal fabrication", "custom metal work"],
    category: "Services",
    productCode: "SVC-LASER-001",
    description: "Precision CNC laser cutting and custom metal fabrication services. 6000W laser with 1515x3030mm working area. Cuts carbon steel up to 25mm. Tube cutting: 10–220mm round, 15x15–150x150mm square, up to 6000mm length. Positioning accuracy ±0.03mm, repeatability ±0.02mm, max speed 140m/min.",
    keyFeatures: [
      "Working area: 1515x3030mm, 6000W laser power",
      "Carbon steel up to 25mm thickness",
      "Tube cutting: up to 220mm diameter round, 150x150mm square",
      "Positioning accuracy: ±0.03mm",
      "Repeatability: ±0.02mm",
      "Max speed: 140m/min",
      "Z-axis travel: 370mm",
      "Tube working length: 6000mm",
      "Pneumatic clamp mode",
      "Multi-material: stainless steel, carbon steel, aluminium"
    ],
    technicalSpecs: [
      "Working Area: 1515x3030mm",
      "Laser Power: 6000W",
      "Carbon Steel Cutting: Up to 25mm thickness",
      "Tube Diameter Range: 10–220mm round, 15x15–150x150mm square",
      "Tube Working Length: 6000mm",
      "Positioning Accuracy: ±0.03mm",
      "Repeatability: ±0.02mm",
      "Max Speed: 140m/min",
      "Z-axis Travel: 370mm",
      "Clamp Mode: Pneumatic",
      "Services: CNC laser cutting, custom metal fabrication, multi-material (stainless, carbon, aluminium), advanced laser cut fabric designs"
    ],
    applications: ["Custom fence panel fabrication", "Decorative metalwork", "Industrial component cutting", "Construction materials", "Architectural metal fabrication"]
  }
];

// COMPLIANCE-TO-PRODUCTS MAP — Full product data for compliance queries
export const COMPLIANCE_PRODUCTS_MAP: Record<string, Array<{
  name: string;
  url: string;
  compliance: string;
  description: string;
  keyFeatures: string[];
}>> = {
  "aramco": [
    {
      name: "Welded Mesh Fence 3D50",
      url: "https://www.hitechfence.com/welded-mesh-fence-3d50",
      compliance: "Saudi Aramco Approved",
      description: "Medium-security welded mesh fence. 50x200mm mesh, 4-5mm galvanized steel. HCIS and Aramco compliant.",
      keyFeatures: ["Mesh: 50x200mm", "Wire: 4-5mm", "HCIS & Aramco Compliant", "HDG + Powder Coated", "Stackable panels to 6000mm"]
    },
    {
      name: "Welded Mesh Fence 3D38",
      url: "https://www.hitechfence.com/welded-mesh-fence-3d38",
      compliance: "Aramco Compliant",
      description: "Industrial-grade security fencing. 38x200mm mesh with 3D profile, 4-5mm wires.",
      keyFeatures: ["Mesh: 38x200mm", "Wire: 4-5mm", "3D profile", "Aramco Compliant"]
    },
    {
      name: "Anti-Drone Fence",
      url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
      compliance: "HCIS SEC-21 / Aramco",
      description: "Physical aerial defense fence. HCIS SEC-21 certified. 100x70mm mesh, 2.70mm high-tensile galvanized steel, 3m post height, 30° inward crank.",
      keyFeatures: ["3m post height above asset", "HCIS SEC-21 certified", "100x70mm mesh", "≥1350 MPa tensile strength", "Wind resistant to 112 km/h"]
    },
    {
      name: "Security Mesh Fence",
      url: "https://www.hitechfence.com/security-mesh-fence",
      compliance: "HCIS Class 1-4 / Aramco Type 2-5",
      description: "HCIS (SAIS) Class 1-4 compliant. Approved Aramco vendor for Type 2-5 fencing.",
      keyFeatures: ["HCIS Class 1-4", "Aramco Type 2-5 approved", "Anti-climb and anti-cut", "Corrosion-resistant"]
    },
    {
      name: "Chain Link Fence",
      url: "https://www.hitechfence.com/chain-link-fence-products",
      compliance: "ASTM / BS / HCIS / Aramco",
      description: "Most widely used perimeter fencing. HCIS and Aramco compliant. 1.0m–5.0m height range.",
      keyFeatures: ["Height: 1.0m–5.0m", "Galvanized / PVC / Powder coated", "HCIS & Aramco compliant", "ASTM / BS standards"]
    },
    {
      name: "Anti Climb Fence",
      url: "https://www.hitechfence.com/anti-climb-fence",
      compliance: "BS EN 1722-9",
      description: "Anti-climb and anti-cut fence with 32mm cylindrical pales, 19 pales per 3000mm panel. BS EN 1722-9 compliant.",
      keyFeatures: ["BS EN 1722-9 compliant", "32mm dia pales", "Concealed fixing", "Double steel comb for panels >1500mm"]
    },
    {
      name: "Palisade Fencing",
      url: "https://www.hitechfence.com/palisade-fencing",
      compliance: "BS EN 1722-12",
      description: "Robust palisade with W/D section pales. BS EN 1722-12 compliant. Electrifiable. 152mm strategic pale gap.",
      keyFeatures: ["BS EN 1722-12 compliant", "Electrifiable", "152mm pale gap", "Posts: 102x44mm RSJ or 127x76mm UB"]
    }
  ],
  "hcis": [
    {
      name: "Anti-Drone Fence",
      url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
      compliance: "HCIS SEC-21",
      description: "Primary HCIS SEC-21 certified product. Physical aerial defense, 100x70mm mesh, 2.70mm wire, 3m post height with 30° inward crank, wind resistant to 112 km/h.",
      keyFeatures: ["HCIS SEC-21 certified", "3m post height above asset", "100x70mm mesh", "2.70mm wire diameter", "≥1350 MPa tensile strength"]
    },
    {
      name: "Security Mesh Fence",
      url: "https://www.hitechfence.com/security-mesh-fence",
      compliance: "HCIS Class 1-4",
      description: "HCIS (SAIS) compliant Class 1 (basic) to Class 4 (maximum anti-intrusion). Aramco approved Type 2-5.",
      keyFeatures: ["HCIS Class 1-4 compliant", "Aramco Type 2-5", "Anti-climb and anti-cut", "Full documentation for approvals"]
    },
    {
      name: "Welded Mesh Fence 3D50",
      url: "https://www.hitechfence.com/welded-mesh-fence-3d50",
      compliance: "HCIS Compliant",
      description: "50x200mm welded mesh, 4-5mm galvanized steel. HCIS compliant, stackable to 6000mm.",
      keyFeatures: ["Mesh: 50x200mm", "Wire: 4-5mm", "HCIS compliant", "HDG + Powder Coated"]
    },
    {
      name: "Welded Mesh Secure 476",
      url: "https://www.hitechfence.com/welded-mesh-secure-476",
      compliance: "HCIS / BS Standards",
      description: "76.2x12.5mm tight mesh, 4-5mm wires. Prisons, embassies, security-conscious buildings. Max anti-climb/anti-cut.",
      keyFeatures: ["Mesh: 76.2x12.5mm", "Wire: 4-5mm", "Maximum anti-climb/anti-cut", "Suitable for prisons and embassies"]
    },
    {
      name: "Welded Mesh Secure 476 Double",
      url: "https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl",
      compliance: "HCIS / BS Standards",
      description: "Double-layer 76.2x12.5mm mesh, dual 4mm overlapping wires. Ultimate anti-climb and anti-cut for maximum security sites.",
      keyFeatures: ["Dual 4mm wire layers", "Anti-climb & anti-cut", "Maximum security sites", "Embassies and strategic facilities"]
    },
    {
      name: "Chain Link Fence",
      url: "https://www.hitechfence.com/chain-link-fence-products",
      compliance: "HCIS / Aramco / ASTM / BS",
      description: "1.0m–5.0m height chain link fence. HCIS and Aramco compliant, ASTM and BS standards.",
      keyFeatures: ["Height: 1.0m–5.0m", "HCIS & Aramco compliant", "ASTM / BS standards"]
    },
    {
      name: "Sliding Gates",
      url: "https://www.hitechfence.com/sliding-gates",
      compliance: "HCIS / BS EN 1461 / BS EN 13438",
      description: "Compatible with HCIS fencing systems. Single or double leaf, 1000mm–custom width.",
      keyFeatures: ["HCIS compatible", "Single/double leaf", "Width: 1000mm–custom", "Padlock or automatic locking"]
    }
  ],
  "bs en": [
    {
      name: "Anti Climb Fence",
      url: "https://www.hitechfence.com/anti-climb-fence",
      compliance: "BS EN 1722-9",
      description: "Anti-climb and anti-cut fence with small mesh pattern. BS EN 1722-9 compliant.",
      keyFeatures: ["BS EN 1722-9 compliant", "32mm cylindrical pales", "Double steel comb", "Concealed fixing"]
    },
    {
      name: "Palisade Fencing",
      url: "https://www.hitechfence.com/palisade-fencing",
      compliance: "BS EN 1722-12",
      description: "Palisade with W/D section pales. BS EN 1722-12, BS EN ISO 1461, BS EN 13438 compliant.",
      keyFeatures: ["BS EN 1722-12 compliant", "W/D section pales", "152mm strategic pale gap", "Electrifiable"]
    },
    {
      name: "Spike Fence",
      url: "https://www.hitechfence.com/spike-fence",
      compliance: "BS EN 1722-12",
      description: "Spike fence with anti-climb protection. BS EN 1722-12 compliant. 3000mm tall, 140mm pale spacing.",
      keyFeatures: ["BS EN 1722-12 compliant", "140mm pale spacing", "45° spike on each pale", "BS EN ISO 1461 finishing"]
    },
    {
      name: "Ornamental Fence",
      url: "https://www.hitechfence.com/ornamental-fence",
      compliance: "BS EN 1722-12",
      description: "Ornamental fence with anti-climb design. BS EN 1722-12 compliant.",
      keyFeatures: ["BS EN 1722-12 compliant", "Anti-climb design", "390mm extra pales", "45° angle pale tops"]
    },
    {
      name: "Bow Top Fencing",
      url: "https://www.hitechfence.com/bow-top-fencing",
      compliance: "BS EN 1722-9",
      description: "Bow-top decorative fence with anti-climb. BS EN 1722-9 compliant. Heights 1.0m–1.8m.",
      keyFeatures: ["BS EN 1722-9 compliant", "Anti-climb bow tops", "19mm hollow round pales", "Parks, schools, malls"]
    },
    {
      name: "Decorative Fence",
      url: "https://www.hitechfence.com/decorative-fence",
      compliance: "BS EN 1722-12",
      description: "Decorative security fence. BS EN 1722-12 certified. 25/32mm diameter pales.",
      keyFeatures: ["BS EN 1722-12 certified", "140mm pale spacing", "Sloping terrain compatible"]
    }
  ],
  "astm": [
    {
      name: "Chain Link Fence",
      url: "https://www.hitechfence.com/chain-link-fence-products",
      compliance: "ASTM / BS",
      description: "ASTM and BS compliant chain link fence in galvanized, PVC, and powder-coated options.",
      keyFeatures: ["ASTM / BS compliant", "Height: 1.0m–5.0m", "3 fabric options"]
    },
    {
      name: "Galvanized Chain Link Fence",
      url: "https://www.hitechfence.com/galvanized-chain-link-fence",
      compliance: "ASTM F1083 / ASTM A641 / BS 1387",
      description: "ASTM F1083, A641 Class 1 & 3 compliant. Hot-dip galvanized. Wire 2.0–4.5mm, height 1.0m–6.0m.",
      keyFeatures: ["ASTM F1083 / A641 / BS 1387", "Wire: 2.0–4.5mm", "Height: 1.0m–6.0m", "Hot-dip galvanized"]
    },
    {
      name: "PVC-Coated Chain Link Fence",
      url: "https://www.hitechfence.com/pvc-coated-chain-link-fence",
      compliance: "ASTM F1043 / ASTM F668 / BS 1387",
      description: "ASTM F1043, F668 compliant PVC extruded bonded coating. Lifespan 15-25 years.",
      keyFeatures: ["ASTM F1043 / F668 / BS 1387", "PVC extruded bonded", "Lifespan: 15-25 years", "Coastal / high-humidity ideal"]
    },
    {
      name: "Anti-Drone Fence",
      url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
      compliance: "ASTM A123 / HCIS SEC-21",
      description: "ASTM A123 hot-dip galvanized coating. HCIS SEC-21 certified physical aerial defense fence.",
      keyFeatures: ["ASTM A123 coating", "HCIS SEC-21 certified", "≥1350 MPa tensile strength"]
    },
    {
      name: "Jersey Barriers",
      url: "https://www.hitechfence.com/jersey-barriers-in-saudi-arabia",
      compliance: "SASO / ASTM C150 / ASTM C39 / ASTM A615 / ASTM D4976",
      description: "Concrete and plastic jersey barriers. SASO, ASTM C150/C39/A615 (concrete) and ASTM D4976/D638 (plastic).",
      keyFeatures: ["Concrete: SASO / ASTM C150/C39/A615", "Plastic: ASTM D4976/D638", "Service life: 15-25 years (concrete)"]
    }
  ],
  "iso": [
    {
      name: "Welded Mesh Fence 3D50",
      url: "https://www.hitechfence.com/welded-mesh-fence-3d50",
      compliance: "BS EN ISO 1461 / BS EN 13438",
      description: "Hot-dip galvanized (BS EN ISO 1461) and powder-coated (BS EN 13438) welded mesh fence.",
      keyFeatures: ["BS EN ISO 1461 finishing", "BS EN 13438 powder coat", "Marine-grade option"]
    },
    {
      name: "Jersey Barriers",
      url: "https://www.hitechfence.com/jersey-barriers-in-saudi-arabia",
      compliance: "ISO 9001",
      description: "ISO 9001 certified concrete jersey barriers for road safety.",
      keyFeatures: ["ISO 9001 certified", "Concrete: 15-25 year service life"]
    }
  ]
};

// VERIFIED URL WHITELIST - Only these domains are allowed in responses
export const ALLOWED_DOMAINS = [
  "www.hitechfence.com",
  "hitechfence.com"
];

// Contact information for redirection
export const CONTACT_INFO = {
  email: "sales@hitechfence.com",
  phone: "+966 55 501 5798",
  whatsapp: "+966555015798",
  contactPage: "https://www.hitechfence.com/contact-us"
};

// Product categories for quick reference
export const PRODUCT_CATEGORIES = [
  { name: "Chain Link Fencing", products: ["Chain Link Fence", "Galvanized Chain Link Fence", "Chain Link Fence Fabric", "Chain Link Fence Posts", "Chain Link Fence Accessories", "HDPE Fabric Screen", "Powder Coated Chain Link Fence", "PVC-Coated Chain Link Fence"] },
  { name: "Welded Mesh Fences", products: ["Welded Mesh Fence 3D50", "Welded Mesh Fence 3D38", "Welded Mesh Fence 3D Extra", "Welded Mesh Fence 2D656", "Welded Mesh Fence 2D868", "Welded Mesh Fence 2D868 Plus", "Welded Mesh Secure 476", "Welded Mesh Secure 476 Double", "Security Mesh Fence", "Welded Mesh Fence Solutions", "Decorative Welded Mesh Fence"] },
  { name: "High-Security Fences", products: ["Anti Climb Fence", "Anti-Drone Fence", "Palisade Fencing", "Spike Fence"] },
  { name: "Decorative Fences", products: ["Ornamental Fence", "Bow Top Fencing", "Decorative Fence", "Decorative Welded Mesh Fence"] },
  { name: "Temporary Fencing", products: ["Temporary Fence", "Heras Fencing"] },
  { name: "Gates & Automation", products: ["Sliding Gates", "Swing Gates", "Temporary Gates", "Electric Gates"] },
  { name: "Barriers", products: ["Crowd Barriers", "Jersey Barriers", "Guard Rails"] },
  { name: "Access Control", products: ["Parking Locks", "Hitech Barrier Solutions", "Safety Bollards"] },
  { name: "Cable Tray Systems", products: ["Cable Tray System", "Perforated Cable Tray", "Trunking Cable Tray", "Ladder Cable Tray", "Wire Mesh Cable Tray"] },
  { name: "Infrastructure", products: ["BIS Metal Pipe Accessories"] },
  { name: "Services", products: ["Powder Coating Services", "Laser Cutting Fabrication"] }
];

// Search for a product by query string
export function findProduct(query: string): ProductEntry | null {
  const lower = query.toLowerCase().trim();
  
  // Exact match first
  const exactMatch = PRODUCTS.find(p => p.name.toLowerCase() === lower);
  if (exactMatch) return exactMatch;
  
  // Alias match - longest alias first for specificity
  let bestMatch: ProductEntry | null = null;
  let bestAliasLength = 0;
  
  for (const product of PRODUCTS) {
    for (const alias of product.aliases) {
      if (lower.includes(alias) && alias.length > bestAliasLength) {
        bestMatch = product;
        bestAliasLength = alias.length;
      }
      if (alias.includes(lower) && alias.length > bestAliasLength) {
        bestMatch = product;
        bestAliasLength = alias.length;
      }
    }
  }
  
  return bestMatch;
}

// Find multiple products by category
export function findProductsByCategory(categoryName: string): ProductEntry[] {
  const category = PRODUCT_CATEGORIES.find(c => 
    c.name.toLowerCase().includes(categoryName.toLowerCase())
  );
  if (!category) return [];
  return PRODUCTS.filter(p => category.products.includes(p.name));
}

// Validate URL against whitelist
export function isValidUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return ALLOWED_DOMAINS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

// Extract and validate any URL from text
export function extractValidUrls(text: string): string[] {
  const urlRegex = /https?:\/\/[^\s\])"'<>]+/g;
  const matches = text.match(urlRegex) || [];
  return matches
    .map(u => u.replace(/[.,;:!?]+$/, ''))
    .filter(isValidUrl);
}

// Get product URL - only returns VERIFIED URLs
export function getProductUrl(productName: string): string | null {
  const product = findProduct(productName);
  if (product && isValidUrl(product.url)) {
    return product.url;
  }
  return null;
}

// Find products by compliance term — returns enriched data with descriptions
export function findProductsByCompliance(term: string): Array<{
  name: string;
  url: string;
  compliance: string;
  description: string;
  keyFeatures: string[];
}> {
  const lower = term.toLowerCase().trim();
  for (const [key, products] of Object.entries(COMPLIANCE_PRODUCTS_MAP)) {
    if (lower.includes(key) || key.includes(lower)) {
      return products;
    }
  }
  return [];
}

// Check if a query is compliance-related
export function isComplianceQuery(query: string): boolean {
  const lower = query.toLowerCase();
  return Object.keys(COMPLIANCE_PRODUCTS_MAP).some(key => lower.includes(key));
}

// Get the complete product-URL mapping for system prompts
export function getProductUrlMap(): string {
  return PRODUCTS
    .map(p => `${p.name} → ${p.url}`)
    .join('\n');
}

// Get a product's full compliance standards list
export function getProductCompliance(productName: string): string[] {
  const product = findProduct(productName);
  return product?.compliance ?? [];
}

// Search products by application keyword
export function findProductsByApplication(applicationKeyword: string): ProductEntry[] {
  const lower = applicationKeyword.toLowerCase();
  return PRODUCTS.filter(p =>
    p.applications?.some(app => app.toLowerCase().includes(lower))
  );
}
