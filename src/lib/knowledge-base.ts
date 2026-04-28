/**
 * Hitech Fence - Zero-Hallucination Knowledge Base
 * V2: Updated with complete Neo4j knowledge graph data
 *
 * ALL URLs are VERIFIED from web search results and Neo4j data.
 * ALL facts are from official hitechfence.com sources.
 * Technical specs from verified product data sheets.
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

// VERIFIED PRODUCT URLS - All confirmed from hitechfence.com and Neo4j knowledge graph
export const PRODUCTS: ProductEntry[] = [
  {
    name: "Anti-Drone Fence",
    url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
    aliases: ["anti drone", "antidrone", "anti-drone", "drone fence", "uav fence", "sec-21", "drone defense", "uav defense", "anti uav", "drone protection"],
    category: "High-Security Fencing",
    description: "Specialized fence system designed to prevent unauthorized drone access to restricted areas. HCIS SEC-21 compliant with 3m height, tight mesh, and high-tensile galvanized steel. Primary HCIS SEC-21 certified product for critical infrastructure.",
    keyFeatures: ["3m height", "Physical aerial defense", "HCIS SEC-21 compliant", "100x70mm mesh opening", "2.70mm wire diameter", "Restricted area protection", "Anti-UAV design"],
    technicalSpecs: [
      "Height: 3m (HCIS SEC-21 standard)",
      "Mesh Opening: 100mm x 70mm",
      "Wire Diameter: 2.70mm",
      "Material: High-tensile galvanized steel",
      "Standard: HCIS SEC-21",
      "Application: Critical infrastructure, military, government"
    ],
    compliance: ["HCIS SEC-21", "Aramco"],
    applications: ["Critical infrastructure", "Military bases", "Government facilities", "Airports", "Restricted zones"]
  },
  {
    name: "Anti Climb Fence",
    url: "https://www.hitechfence.com/anti-climb-fence",
    aliases: ["anti climb", "anticlimb", "anti-climb", "358 fence", "358 mesh", "358", "prison fence"],
    category: "High-Security Fencing",
    description: "Specially designed fence with small openings making it extremely difficult to climb. BS EN 1722-9 compliant. Ideal for high-security environments like prisons and government buildings.",
    keyFeatures: ["Small mesh openings", "Impossible to grip", "Prison-grade security", "Government building suitable", "BS EN 1722-9 compliant"],
    technicalSpecs: [
      "Mesh Pattern: 358 (3\" x 0.5\" x 8 gauge)",
      "Wire Diameter: 4mm",
      "Mesh Opening: 76.2mm x 12.7mm",
      "Standard: BS EN 1722-9",
      "Material: Galvanized steel with PVC coating",
      "Application: High-security perimeters"
    ],
    compliance: ["BS EN 1722-9"],
    applications: ["Prisons", "Government buildings", "Military installations", "Critical infrastructure"]
  },
  {
    name: "Welded Mesh Fence 3D50",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d50",
    aliases: ["3d50", "welded mesh 3d50", "3d 50", "hiweld 3d50"],
    category: "Welded Mesh Fencing",
    description: "High-quality welded mesh fence for homes and industries. HCIS and Saudi Aramco compliant, secure, durable, anti-climb, corrosion resistant, and customizable. The most versatile welded mesh solution.",
    keyFeatures: ["Mesh Spacing: 50mm x 200mm", "Wire Thickness: 5mm", "HCIS Compliant", "Aramco Compliant", "Galvanized and PVC coated", "Anti-climb design"],
    technicalSpecs: [
      "Mesh Spacing: 50mm x 200mm",
      "Wire Thickness: 5mm",
      "V-profile for rigidity",
      "Panel width: 2508mm / 3008mm",
      "Heights: 1030mm to 2430mm",
      "Standard: HCIS Compliant, Saudi Aramco Approved",
      "Coating: Galvanized + PVC",
      "Application: Residential, commercial, industrial"
    ],
    compliance: ["HCIS", "Saudi Aramco"],
    applications: ["Residential compounds", "Industrial facilities", "Aramco projects", "HCIS-compliant sites"]
  },
  {
    name: "Welded Mesh Fence 3D38",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d38",
    aliases: ["3d38", "welded mesh 3d38", "3d 38"],
    category: "Welded Mesh Fencing",
    description: "Industrial-grade security fencing system for public buildings and industrial sites. V-shaped profiles for additional rigidity. Aramco compliant for oil & gas sector projects.",
    keyFeatures: ["Industrial grade", "V-shaped profile", "High rigidity", "Public building suitable", "Anti-climb"],
    technicalSpecs: [
      "Mesh Spacing: 38mm x 200mm",
      "Wire Thickness: 5mm",
      "V-profile for rigidity",
      "Standard: Aramco Compliant",
      "Coating: Galvanized + PVC",
      "Application: Public buildings, industrial sites"
    ],
    compliance: ["Aramco"],
    applications: ["Public buildings", "Industrial sites", "Aramco projects"]
  },
  {
    name: "Welded Mesh Fence 3D Extra",
    url: "https://www.hitechfence.com/welded-mesh-fence-3d-extra",
    aliases: ["3d extra", "welded mesh 3d extra", "extra strong welded mesh"],
    category: "Welded Mesh Fencing",
    description: "Extra strong welded mesh fence using high-quality galvanized steel combined with protective powder coating to resist corrosion, rust, and harsh weather.",
    keyFeatures: ["Extra strong", "Galvanized steel", "Powder coated", "Weather resistant", "Corrosion resistant"],
    technicalSpecs: [
      "Wire Thickness: 6mm",
      "Double V-profile reinforcement",
      "Coating: Galvanized + Powder coat",
      "Application: High-wind and harsh weather areas"
    ],
    applications: ["Harsh weather environments", "High-security areas", "Coastal regions"]
  },
  {
    name: "Welded Mesh Fence 2D656",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d656",
    aliases: ["2d656", "welded mesh 2d656", "2d 656"],
    category: "Welded Mesh Fencing",
    description: "Reliable replacement over chain-link fences by delivering superior durability and security benefits. Double horizontal wire design.",
    keyFeatures: ["Double horizontal wire", "Superior to chain link", "High durability", "Enhanced security"],
    technicalSpecs: [
      "Mesh Spacing: 65mm x 60mm (6/5/6 wire config)",
      "Horizontal wire: 2 x 6mm",
      "Vertical wire: 1 x 5mm",
      "Coating: Galvanized + PVC",
      "Application: Boundary security, chain-link replacement"
    ],
    applications: ["Boundary security", "Chain-link replacement", "Commercial perimeters"]
  },
  {
    name: "Welded Mesh Fence 2D868",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d868",
    aliases: ["2d868", "welded mesh 2d868", "2d 868"],
    category: "Welded Mesh Fencing",
    description: "High-end security boundary with double-wire mesh structure engineered for maximum durability and appearance.",
    keyFeatures: ["Double-wire mesh", "Maximum durability", "Aesthetic design", "High-end security"],
    technicalSpecs: [
      "Mesh Spacing: 80mm x 60mm (8/6/8 wire config)",
      "Horizontal wire: 2 x 8mm",
      "Vertical wire: 1 x 6mm",
      "Coating: Galvanized + PVC",
      "Application: High-end residential, commercial"
    ],
    applications: ["High-end residential", "Commercial perimeters", "Premium security"]
  },
  {
    name: "Welded Mesh Fence 2D868 Plus",
    url: "https://www.hitechfence.com/welded-mesh-fence-2d868-plus",
    aliases: ["2d868 plus", "welded mesh 2d868 plus"],
    category: "Welded Mesh Fencing",
    description: "Enhanced version of the 2D868 with additional security features for high-security applications.",
    keyFeatures: ["Enhanced 2D868", "Additional security", "High-security applications"],
    technicalSpecs: [
      "Based on 2D868 with enhanced features",
      "Reinforced wire configuration",
      "Coating: Galvanized + PVC",
      "Application: Maximum security perimeters"
    ],
    applications: ["Maximum security sites", "Critical boundaries"]
  },
  {
    name: "Welded Mesh Secure 476",
    url: "https://www.hitechfence.com/welded-mesh-secure-476",
    aliases: ["secure 476", "secure476", "welded mesh secure 476"],
    category: "Welded Mesh Fencing",
    description: "High-security welded mesh fence system with tight mesh spacing for maximum anti-climb protection. HCIS compliant for critical infrastructure.",
    keyFeatures: ["Tight mesh spacing", "Maximum anti-climb", "High-security rated", "HCIS compliant"],
    technicalSpecs: [
      "Mesh Spacing: 4mm x 76.2mm",
      "Wire Diameter: 4mm horizontal, 4mm vertical",
      "Standard: HCIS Compliant",
      "Coating: Galvanized + PVC",
      "Application: Critical infrastructure, HCIS sites"
    ],
    compliance: ["HCIS"],
    applications: ["Critical infrastructure", "HCIS-compliant sites", "Government facilities"]
  },
  {
    name: "Welded Mesh Secure 476 Double",
    url: "https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl",
    aliases: ["secure 476 double", "secure476 double", "double secure 476"],
    category: "Welded Mesh Fencing",
    description: "Double-layer secure 476 mesh for ultimate security applications requiring maximum anti-climb and anti-cut protection. HCIS compliant.",
    keyFeatures: ["Double-layer", "Ultimate security", "Anti-climb & anti-cut", "HCIS compliant"],
    technicalSpecs: [
      "Double-layer Secure 476 mesh",
      "Wire Diameter: 4mm per layer",
      "Standard: HCIS Compliant",
      "Coating: Galvanized + PVC",
      "Application: Maximum security, anti-cut required"
    ],
    compliance: ["HCIS"],
    applications: ["Maximum security sites", "Anti-cut requirements", "HCIS sites"]
  },
  {
    name: "Security Mesh Fence",
    url: "https://www.hitechfence.com/security-mesh-fence",
    aliases: ["security mesh", "security fence", "high security mesh", "high security fence", "critical infrastructure fence"],
    category: "High-Security Fencing",
    description: "Cutting-edge security mesh fence designed to deliver top-tier protection for properties and public spaces. HCIS compliant for critical infrastructure security.",
    keyFeatures: ["Top-tier protection", "Property security", "Public space suitable", "HCIS compliant", "Critical infrastructure rated"],
    technicalSpecs: [
      "Tight mesh design for anti-climb",
      "HCIS Compliant standard",
      "Coating: Galvanized + PVC",
      "Application: Critical infrastructure, public spaces"
    ],
    compliance: ["HCIS"],
    applications: ["Critical infrastructure", "Public spaces", "HCIS-compliant projects"]
  },
  {
    name: "Chain Link Fence",
    url: "https://www.hitechfence.com/chain-link-fence-products",
    aliases: ["chain link", "chainlink", "chain-link", "pvc chain link", "wire mesh fence", "chain link products", "wire netting", "cyclone fence", "diamond mesh"],
    category: "Chain Link Fencing",
    description: "High-quality chain link fence for security, privacy, and yard enclosure. Available in galvanized and PVC-coated options. Most popular and versatile fencing solution.",
    keyFeatures: ["Galvanized steel", "PVC coated options", "Various heights available", "Corrosion resistant", "Ideal for residential, commercial, and industrial use"],
    technicalSpecs: [
      "Wire gauge: 2.5mm - 4.0mm",
      "Mesh size: 25mm - 75mm",
      "Height: 1.0m - 3.0m",
      "Coating: Hot-dip galvanized or PVC coated",
      "Application: Residential, commercial, industrial, sports fields"
    ],
    applications: ["Residential yards", "Sports fields", "Farms", "Industrial perimeters", "Construction sites"]
  },
  {
    name: "Galvanized Chain Link Fence",
    url: "https://www.hitechfence.com/galvanized-chain-link-fence",
    aliases: ["galvanized chain link", "galvanized fence", "rust resistant chain link"],
    category: "Chain Link Fencing",
    description: "Secure and rust-resistant galvanized chain link fence. Ideal for farms, villas, and industrial sites in Saudi Arabia.",
    keyFeatures: ["Hot-dip galvanized", "Rust resistant", "Farm & villa suitable", "Industrial grade"],
    technicalSpecs: [
      "Coating: Hot-dip galvanized (zinc coating)",
      "Wire gauge: 2.5mm - 4.0mm",
      "Zinc coating: 40-60 g/m² minimum",
      "Application: Farms, villas, industrial"
    ],
    applications: ["Farms", "Villas", "Industrial sites", "Agricultural enclosures"]
  },
  {
    name: "Palisade Fencing",
    url: "https://www.hitechfence.com/palisade-fencing",
    aliases: ["palisade", "palisade fence", "pale fence", "w section", "d section"],
    category: "High-Security Fencing",
    description: "Robust security fencing offering added security and protection against any intrusion. BS EN 1722-12 compliant. A trusted high-security solution for industrial and commercial perimeters.",
    keyFeatures: ["Robust construction", "Anti-intrusion", "High-security rated", "Industrial & commercial", "BS EN 1722-12 compliant"],
    technicalSpecs: [
      "Pale profiles: W-section or D-section",
      "Pale height: 1.8m to 3.0m",
      "Standard: BS EN 1722-12",
      "Material: Hot-rolled steel",
      "Coating: Galvanized + Polyester powder coat",
      "Application: Industrial, commercial, high-security"
    ],
    compliance: ["BS EN 1722-12"],
    applications: ["Industrial perimeters", "Commercial sites", "Utility substations", "High-security boundaries"]
  },
  {
    name: "Ornamental Fence",
    url: "https://www.hitechfence.com/ornamental-fence",
    aliases: ["ornamental", "decorative ornamental", "elegant fence", "villa fence"],
    category: "Decorative Fencing",
    description: "Elegant ornamental fences for villas & commercial properties in Saudi Arabia. Durable, stylish & custom designs.",
    keyFeatures: ["Elegant design", "Villa suitable", "Commercial properties", "Custom designs", "Durable"],
    technicalSpecs: [
      "Material: Steel with ornamental pickets",
      "Finish: Powder coated",
      "Height: 1.0m to 2.4m",
      "Style: Various picket designs available",
      "Application: Villas, commercial, residential"
    ],
    applications: ["Villas", "Commercial properties", "Residential complexes", "Gardens"]
  },
  {
    name: "Bow Top Fencing",
    url: "https://www.hitechfence.com/bow-top-fencing",
    aliases: ["bow top", "bowtop", "bow-top"],
    category: "Decorative Fencing",
    description: "Decorative bow-top fencing combining safety with aesthetic appeal. Ideal for parks, schools, and playgrounds.",
    keyFeatures: ["Decorative bow-top", "Safe design", "Park & school suitable", "Aesthetic appeal"],
    technicalSpecs: [
      "Design: Bow-top verticals with rounded tops",
      "Material: Steel tubing",
      "Finish: Galvanized + PVC coated",
      "Height: 1.0m to 2.0m",
      "Application: Parks, schools, playgrounds"
    ],
    applications: ["Parks", "Schools", "Playgrounds", "Public spaces", "Sports facilities"]
  },
  {
    name: "Decorative Fence",
    url: "https://www.hitechfence.com/decorative-fence",
    aliases: ["decorative", "decorative fence", "aesthetic fence"],
    category: "Decorative Fencing",
    description: "Beautiful decorative fencing that combines aesthetic appeal with security functionality.",
    keyFeatures: ["Aesthetic appeal", "Security functionality", "Custom designs", "Color options"],
    technicalSpecs: [
      "Material: Steel with decorative elements",
      "Finish: Powder coated, multiple colors",
      "Custom designs available",
      "Application: Residential, commercial aesthetics"
    ],
    applications: ["Residential", "Commercial aesthetics", "Landscaping"]
  },
  {
    name: "Spike Fence",
    url: "https://www.hitechfence.com/spike-fence",
    aliases: ["spike fence", "spiked fence"],
    category: "High-Security Fencing",
    description: "Deterrent spike fencing for enhanced perimeter security. Effective visual and physical deterrent.",
    keyFeatures: ["Spike deterrent", "Enhanced security", "Visual deterrent", "Perimeter protection"],
    technicalSpecs: [
      "Design: Spike-topped pales or post caps",
      "Material: Galvanized steel",
      "Finish: Galvanized or powder coated",
      "Application: High-security perimeters"
    ],
    applications: ["High-security perimeters", "Industrial sites", "Restricted areas"]
  },
  {
    name: "Temporary Fence",
    url: "https://www.hitechfence.com/temp-fence",
    aliases: ["temporary fence", "temp fence", "temporary fencing", "portable fence"],
    category: "Temporary Fencing",
    description: "Temporary fencing solutions for construction sites and events. Easy to deploy and relocate.",
    keyFeatures: ["Easy deployment", "Relocatable", "Construction sites", "Events suitable"],
    technicalSpecs: [
      "Panel size: 2.1m x 2.4m standard",
      "Material: Galvanized steel tubing + mesh",
      "Foot: Concrete or steel base",
      "Application: Construction sites, events"
    ],
    applications: ["Construction sites", "Events", "Crowd management", "Safety barriers"]
  },
  {
    name: "Heras Fencing",
    url: "https://www.hitechfence.com/heras-fencing",
    aliases: ["heras", "heras fence", "heras panels"],
    category: "Temporary Fencing",
    description: "Industry-standard Heras fencing panels for construction sites, events, and crowd management.",
    keyFeatures: ["Industry standard", "Construction sites", "Event management", "Interlocking panels"],
    technicalSpecs: [
      "Panel size: 3.5m x 2.0m",
      "Material: Galvanized steel",
      "System: Interlocking panels + concrete feet",
      "Application: Construction, events, crowd control"
    ],
    applications: ["Construction sites", "Events", "Crowd control", "Temporary enclosures"]
  },
  {
    name: "Sliding Gates",
    url: "https://www.hitechfence.com/sliding-gates",
    aliases: ["sliding gate", "sliding", "cantilever gate"],
    category: "Gates",
    description: "Space-efficient sliding gates for secure access control. Available in manual and automated options.",
    keyFeatures: ["Space efficient", "Manual & automated", "Secure access control", "Cantilever design"],
    technicalSpecs: [
      "Type: Cantilever sliding gate",
      "Operation: Manual or automated",
      "Material: Steel frame with infill",
      "Application: Industrial, commercial, residential"
    ],
    applications: ["Industrial entrances", "Commercial properties", "Residential compounds"]
  },
  {
    name: "Swing Gates",
    url: "https://www.hitechfence.com/swing-gate",
    aliases: ["swing gate", "swing", "hinged gate"],
    category: "Gates",
    description: "Custom swing gates for homes & sites in KSA. Available in single or double gate configurations with chain link, welded mesh, steel, and HCIS installations.",
    keyFeatures: ["Single & double options", "Chain link compatible", "Welded mesh compatible", "HCIS installations"],
    technicalSpecs: [
      "Configuration: Single or double leaf",
      "Infill options: Chain link, welded mesh, steel",
      "Operation: Manual or automated",
      "Application: Residential, commercial, HCIS sites"
    ],
    applications: ["Residential entrances", "Commercial properties", "HCIS-compliant sites"]
  },
  {
    name: "Temporary Gates",
    url: "https://www.hitechfence.com/temporary-gate",
    aliases: ["temporary gate", "temp gate", "portable gate"],
    category: "Gates",
    description: "Cutting-edge temporary gate solutions for secure entry control for pedestrians and vehicles across multiple environments.",
    keyFeatures: ["Pedestrian & vehicle", "Multi-environment", "Temporary installation", "Secure entry"],
    technicalSpecs: [
      "Type: Pedestrian and vehicle gates",
      "Material: Galvanized steel",
      "Application: Construction sites, events"
    ],
    applications: ["Construction sites", "Events", "Temporary access control"]
  },
  {
    name: "Gate Automation",
    url: "https://www.hitechfence.com/gate-automation",
    aliases: ["gate automation", "automated gate", "electric gate", "motorized gate"],
    category: "Gates",
    description: "Comprehensive gate automation range including precision-engineered swing gates, sliding gates, and electric sliding gates for exceptional performance.",
    keyFeatures: ["Electric operation", "Swing & sliding", "Remote control", "Precision engineered"],
    technicalSpecs: [
      "Types: Swing, sliding, electric",
      "Control: Remote, keypad, smartphone",
      "Safety: Auto-reverse, obstacle detection",
      "Application: All gate types"
    ],
    applications: ["Residential", "Commercial", "Industrial gates"]
  },
  {
    name: "Parking Locks",
    url: "https://www.hitechfence.com/parking-lock",
    aliases: ["parking lock", "parking barrier", "parking post"],
    category: "Access Control",
    description: "Advanced parking lock systems offering security solutions to effectively regulate access in parking areas.",
    keyFeatures: ["Access regulation", "Parking security", "Remote operation", "Durable construction"],
    applications: ["Parking areas", "Commercial buildings", "Residential complexes"]
  },
  {
    name: "Cable Tray System",
    url: "https://www.hitechfence.com/cable-tray-system",
    aliases: ["cable tray", "cable management", "trunking"],
    category: "Infrastructure",
    description: "Cable tray systems including perforated, ladder, wire mesh, and trunking options for cable management.",
    keyFeatures: ["Perforated trays", "Ladder type", "Wire mesh trays", "Trunking systems"],
    applications: ["Industrial cable management", "Commercial buildings", "Power distribution"]
  },
  {
    name: "BIS Metal Pipe Accessories",
    url: "https://www.hitechfence.com/metal-pipe-accessories-in-saudi-arabia",
    aliases: ["bis", "metal pipe", "pipe accessories", "pipe fittings"],
    category: "Infrastructure",
    description: "BIS metal pipe accessories for industrial and construction applications in Saudi Arabia.",
    keyFeatures: ["Industrial grade", "Construction suitable", "BIS certified", "Various fittings"],
    applications: ["Industrial piping", "Construction", "Infrastructure projects"]
  },
  {
    name: "Crowd Barriers",
    url: "https://www.hitechfence.com/crowd-barriers",
    aliases: ["crowd barrier", "crowd control", "crowd management barrier"],
    category: "Barriers",
    description: "Reliable crowd barriers for events, festivals & work zones in KSA. Easy to deploy & stack securely.",
    keyFeatures: ["Events & festivals", "Work zones", "Easy deployment", "Secure stacking"],
    technicalSpecs: [
      "Type: Steel crowd barrier",
      "Length: 2.0m - 2.5m standard",
      "Finish: Hot-dip galvanized",
      "Application: Events, festivals, work zones"
    ],
    applications: ["Events", "Festivals", "Work zones", "Crowd management"]
  },
  {
    name: "Jersey Barriers",
    url: "https://www.hitechfence.com/jersey-barriers",
    aliases: ["jersey barrier", "jersey", "concrete barrier"],
    category: "Barriers",
    description: "Concrete jersey barriers for road safety and traffic management. Heavy-duty protection for work zones.",
    keyFeatures: ["Concrete construction", "Road safety", "Traffic management", "Heavy-duty"],
    technicalSpecs: [
      "Material: Reinforced concrete",
      "Length: 3.0m standard",
      "Weight: 2000-3000 kg",
      "Application: Road safety, traffic management"
    ],
    applications: ["Road safety", "Traffic management", "Work zones", "Perimeter defense"]
  },
  {
    name: "Guard Rails",
    url: "https://www.hitechfence.com/guard-rails",
    aliases: ["guard rail", "guardrail", "road barrier", "safety rail"],
    category: "Barriers",
    description: "Road safety guard rails for highways and industrial sites. Impact-resistant and weather-proof.",
    keyFeatures: ["Highway grade", "Impact resistant", "Weather proof", "Industrial suitable"],
    technicalSpecs: [
      "Material: Galvanized steel W-beam",
      "Standard: AASHTO M180",
      "Finish: Hot-dip galvanized",
      "Application: Highways, industrial, roads"
    ],
    applications: ["Highways", "Industrial sites", "Road safety", "Bridge approaches"]
  },
  {
    name: "Powder Coating Services",
    url: "https://www.hitechfence.com/powder-coating-services-in-saudi-arabia",
    aliases: ["powder coating", "coating", "surface treatment", "painting"],
    category: "Services",
    description: "Professional powder coating services for durable metal finishing. Available in multiple colors and finishes.",
    keyFeatures: ["Durable finish", "Multiple colors", "Corrosion protection", "Professional application"],
    applications: ["Metal finishing", "Corrosion protection", "Custom colors"]
  },
  {
    name: "Laser Cutting Fabrication",
    url: "https://www.hitechfence.com/laser-cutting-fabrication",
    aliases: ["laser cutting", "fabrication", "custom cutting", "steel fabrication"],
    category: "Services",
    description: "Precision laser cutting and custom steel fabrication services for any project requirement.",
    keyFeatures: ["Precision cutting", "Custom fabrication", "Any project size", "Steel specialist"],
    applications: ["Custom fabrication", "Precision cutting", "Project-specific solutions"]
  },
  {
    name: "Welded Mesh Fence Solutions",
    url: "https://www.hitechfence.com/high-quality-welded-mesh-fence-solutions",
    aliases: ["welded mesh solutions"],
    category: "Welded Mesh Fencing",
    description: "Complete range of welded mesh fence solutions. Mesh Spacing: 50mm x 200mm, Wire Thickness: 5mm. Ideal for residential, public parks, and schools. Both galvanized and PVC coated.",
    keyFeatures: ["Complete range", "Various specifications", "Galvanized & PVC coated", "Residential & commercial"],
    applications: ["Residential", "Public parks", "Schools", "Commercial"]
  }
];

// COMPLIANCE-TO-PRODUCTS MAP — Enhanced with full product data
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
      description: "High-quality welded mesh fence. HCIS and Saudi Aramco compliant, secure, durable, anti-climb, corrosion resistant.",
      keyFeatures: ["Mesh Spacing: 50mm x 200mm", "Wire Thickness: 5mm", "HCIS & Aramco Compliant", "Galvanized + PVC coated"]
    },
    {
      name: "Welded Mesh Fence 3D38",
      url: "https://www.hitechfence.com/welded-mesh-fence-3d38",
      compliance: "Aramco Compliant",
      description: "Industrial-grade security fencing for public buildings and industrial sites. V-shaped profiles for rigidity.",
      keyFeatures: ["Industrial grade", "V-shaped profile", "Aramco Compliant", "High rigidity"]
    },
    {
      name: "Anti-Drone Fence",
      url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
      compliance: "HCIS SEC-21 / Aramco",
      description: "Specialized anti-drone fence. HCIS SEC-21 compliant, 3m height, 100x70mm mesh, high-tensile galvanized steel.",
      keyFeatures: ["3m height", "HCIS SEC-21 compliant", "Anti-UAV design", "100x70mm mesh"]
    },
    {
      name: "Anti Climb Fence",
      url: "https://www.hitechfence.com/anti-climb-fence",
      compliance: "BS EN 1722-9",
      description: "Small mesh openings make climbing impossible. BS EN 1722-9 compliant for high-security environments.",
      keyFeatures: ["358 mesh pattern", "Prison-grade security", "BS EN 1722-9 compliant", "Anti-climb"]
    },
    {
      name: "Palisade Fencing",
      url: "https://www.hitechfence.com/palisade-fencing",
      compliance: "BS EN 1722-12",
      description: "Robust security fencing with W or D section pales. BS EN 1722-12 compliant for industrial and commercial.",
      keyFeatures: ["Robust construction", "Anti-intrusion", "BS EN 1722-12 compliant", "W/D section pales"]
    },
    {
      name: "Security Mesh Fence",
      url: "https://www.hitechfence.com/security-mesh-fence",
      compliance: "HCIS",
      description: "Cutting-edge security mesh fence for top-tier protection. HCIS compliant for critical infrastructure.",
      keyFeatures: ["Top-tier protection", "HCIS compliant", "Critical infrastructure rated", "Anti-climb mesh"]
    },
  ],
  "hcis": [
    {
      name: "Anti-Drone Fence",
      url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia",
      compliance: "HCIS SEC-21",
      description: "Specialized anti-drone fence. HCIS SEC-21 certified, 3m height, 100x70mm mesh, high-tensile galvanized steel. Primary HCIS SEC-21 product.",
      keyFeatures: ["3m height", "HCIS SEC-21 certified", "Anti-UAV design", "100x70mm mesh", "2.70mm wire diameter"]
    },
    {
      name: "Welded Mesh Fence 3D50",
      url: "https://www.hitechfence.com/welded-mesh-fence-3d50",
      compliance: "HCIS Compliant",
      description: "Versatile welded mesh fence. HCIS and Aramco compliant, anti-climb, corrosion resistant.",
      keyFeatures: ["Mesh Spacing: 50mm x 200mm", "Wire Thickness: 5mm", "HCIS Compliant", "Galvanized + PVC coated"]
    },
    {
      name: "Security Mesh Fence",
      url: "https://www.hitechfence.com/security-mesh-fence",
      compliance: "HCIS",
      description: "High-security mesh fence for critical infrastructure. HCIS compliant.",
      keyFeatures: ["Tight mesh anti-climb", "HCIS compliant", "Critical infrastructure rated", "Top-tier protection"]
    },
    {
      name: "Welded Mesh Secure 476",
      url: "https://www.hitechfence.com/welded-mesh-secure-476",
      compliance: "HCIS",
      description: "High-security welded mesh with tight mesh spacing for maximum anti-climb protection. HCIS compliant.",
      keyFeatures: ["4mm x 76.2mm mesh", "Maximum anti-climb", "HCIS compliant", "High-security rated"]
    },
    {
      name: "Welded Mesh Secure 476 Double",
      url: "https://www.hitechfence.com/welded-mesh-fence-secure-476-doubl",
      compliance: "HCIS",
      description: "Double-layer secure 476 mesh for ultimate security. HCIS compliant.",
      keyFeatures: ["Double-layer", "Anti-climb & anti-cut", "HCIS compliant", "Ultimate security"]
    },
  ],
  "bs en": [
    {
      name: "Anti Climb Fence",
      url: "https://www.hitechfence.com/anti-climb-fence",
      compliance: "BS EN 1722-9",
      description: "358 mesh fence with small openings. BS EN 1722-9 compliant for high-security environments.",
      keyFeatures: ["358 mesh pattern", "BS EN 1722-9 compliant", "Prison-grade security"]
    },
    {
      name: "Palisade Fencing",
      url: "https://www.hitechfence.com/palisade-fencing",
      compliance: "BS EN 1722-12",
      description: "Robust palisade fencing with W/D section pales. BS EN 1722-12 compliant.",
      keyFeatures: ["W/D section pales", "BS EN 1722-12 compliant", "Anti-intrusion"]
    },
  ],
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
  { name: "Chain Link Fences", products: ["Chain Link Fence", "Galvanized Chain Link Fence"] },
  { name: "Welded Mesh Fences", products: ["Welded Mesh Fence 3D50", "Welded Mesh Fence 3D38", "Welded Mesh Fence 3D Extra", "Welded Mesh Fence 2D656", "Welded Mesh Fence 2D868", "Welded Mesh Fence 2D868 Plus", "Welded Mesh Secure 476", "Welded Mesh Secure 476 Double", "Security Mesh Fence", "Welded Mesh Fence Solutions"] },
  { name: "High-Security Fences", products: ["Anti Climb Fence", "Anti-Drone Fence", "Palisade Fencing", "Spike Fence"] },
  { name: "Decorative Fences", products: ["Ornamental Fence", "Bow Top Fencing", "Decorative Fence"] },
  { name: "Temporary Fencing", products: ["Temporary Fence", "Heras Fencing"] },
  { name: "Gates", products: ["Sliding Gates", "Swing Gates", "Temporary Gates", "Gate Automation"] },
  { name: "Barriers", products: ["Crowd Barriers", "Jersey Barriers", "Guard Rails"] },
  { name: "Access Control", products: ["Parking Locks"] },
  { name: "Infrastructure", products: ["Cable Tray System", "BIS Metal Pipe Accessories"] },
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

// Find products by compliance term — returns enriched data with descriptions
export function findProductsByCompliance(term: string): Array<{ name: string; url: string; compliance: string; description: string; keyFeatures: string[] }> {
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

// Get the complete product-URL mapping for system prompts
export function getProductUrlMap(): string {
  return PRODUCTS
    .map(p => `${p.name} → ${p.url}`)
    .join('\n');
}
