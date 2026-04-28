import { NextRequest, NextResponse } from "next/server";
import { PRODUCTS, COMPANY_INFO, CONTACT_INFO, PRODUCT_CATEGORIES } from "@/lib/knowledge-base";
import { ingestDocuments, getIndexStats, deleteAllRecords, type RAGDocument } from "@/lib/pinecone-rag";

/**
 * Indexer API - Populate Pinecone with hitechfence.com knowledge base
 * POST /api/indexer?action=seed   - Seed the index with product data
 * POST /api/indexer?action=stats  - Get index statistics
 * POST /api/indexer?action=reset  - Delete all records and re-seed
 * GET  /api/indexer               - Get index status
 */

export async function GET() {
  try {
    const stats = await getIndexStats();
    return NextResponse.json({
      status: 'ok',
      indexName: process.env.PINECONE_INDEX_NAME,
      totalRecords: stats.totalRecords,
      message: stats.totalRecords > 0
        ? `Index has ${stats.totalRecords} records. Use POST with action=seed to add more.`
        : 'Index is empty. Use POST with action=seed to populate.'
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({
      status: 'error',
      message: msg
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const action = body.action || 'seed';

    switch (action) {
      case 'stats': {
        const stats = await getIndexStats();
        return NextResponse.json({ status: 'ok', stats });
      }

      case 'reset': {
        await deleteAllRecords();
        console.log('[Indexer] Index cleared, re-seeding...');
        const count = await seedKnowledgeBase();
        return NextResponse.json({
          status: 'ok',
          message: `Index reset and re-seeded with ${count} documents`
        });
      }

      case 'seed':
      default: {
        const count = await seedKnowledgeBase();
        return NextResponse.json({
          status: 'ok',
          message: `Seeded ${count} documents to Pinecone`
        });
      }
    }
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error('[Indexer] Error:', msg);
    return NextResponse.json({
      status: 'error',
      message: msg
    }, { status: 500 });
  }
}

async function seedKnowledgeBase(): Promise<number> {
  const docs: RAGDocument[] = [];

  // 1. Add company information
  docs.push({
    id: 'company_info',
    text: `Company: ${COMPANY_INFO.name} (${COMPANY_INFO.legalName})
Website: ${COMPANY_INFO.website}
Description: ${COMPANY_INFO.description}
CEO: ${COMPANY_INFO.ceo}
Address: ${COMPANY_INFO.address}, ${COMPANY_INFO.city}, ${COMPANY_INFO.country}
Phone: ${CONTACT_INFO.phone}
Email: ${CONTACT_INFO.email}
WhatsApp: ${CONTACT_INFO.whatsapp}
Contact Page: ${CONTACT_INFO.contactPage}
Certifications: ${COMPANY_INFO.certifications.join(', ')}`,
    metadata: { type: 'company_info', url: COMPANY_INFO.website }
  });

  // 2. Add each product as a separate document
  for (const product of PRODUCTS) {
    docs.push({
      id: `product_${product.name.toLowerCase().replace(/\s+/g, '_')}`,
      text: `Product: ${product.name}
Category: ${product.category}
URL: ${product.url}
Description: ${product.description}
Key Features: ${product.keyFeatures.join('. ')}
Aliases: ${product.aliases.join(', ')}`,
      metadata: {
        type: 'product',
        url: product.url,
        category: product.category,
        productName: product.name
      }
    });
  }

  // 3. Add product categories overview
  for (const category of PRODUCT_CATEGORIES) {
    docs.push({
      id: `category_${category.name.toLowerCase().replace(/\s+/g, '_')}`,
      text: `Category: ${category.name}
Products: ${category.products.join(', ')}
Type: Product Category`,
      metadata: {
        type: 'category',
        categoryName: category.name
      }
    });
  }

  // 4. Add detailed product information
  const detailedProducts = [
    {
      name: "Chain Link Fence Details",
      text: `Chain Link Fence by Hitech Steel Industries. Available in galvanized and PVC-coated options. Galvanized chain link provides excellent corrosion resistance and is ideal for farms, villas, and industrial sites. PVC coated chain link comes in various colors for aesthetic appeal. Standard heights range from 1.2m to 3m. Wire gauge options: 2.5mm, 3mm, 3.5mm, 4mm. Mesh sizes: 50mm, 60mm. Applications: Residential perimeters, farm enclosures, sports courts, industrial compounds, military bases, airport boundaries. URL: https://www.hitechfence.com/chain-link-fence`,
      url: "https://www.hitechfence.com/chain-link-fence"
    },
    {
      name: "Welded Mesh 3D50 Details",
      text: `Welded Mesh Fence 3D50 by Hitech Steel Industries. This is our most popular welded mesh fence. Mesh Spacing: 50mm x 200mm. Wire Thickness: 5mm. V-shaped profiles for additional rigidity. HCIS Compliant and Saudi Aramco compliant. Available in galvanized and PVC coated. Anti-climb design. Ideal for residential compounds, public parks, schools, and commercial properties. Panel dimensions: 2.5m x 2.03m standard. Post options: 60mm x 40mm rectangular or 60mm round. URL: https://www.hitechfence.com/welded-mesh-fence-3d50`,
      url: "https://www.hitechfence.com/welded-mesh-fence-3d50"
    },
    {
      name: "Welded Mesh 2D868 Details",
      text: `Welded Mesh Fence 2D868 by Hitech Steel Industries. Double horizontal wire design for maximum security. Wire configuration: 2 x 8mm horizontal + 6mm vertical. Mesh spacing: 50mm x 200mm. High-end security boundary with aesthetic design. Used for military bases, government buildings, airports, and critical infrastructure. Available galvanized and PVC coated. URL: https://www.hitechfence.com/welded-mesh-fence-2d868`,
      url: "https://www.hitechfence.com/welded-mesh-fence-2d868"
    },
    {
      name: "Anti Climb Fence Details",
      text: `Anti Climb Fence by Hitech Steel Industries. Also known as 358 fence. Small mesh openings make it extremely difficult to climb. Mesh size: 76.2mm x 12.7mm. Wire thickness: 4mm. Prison-grade security. Used for government buildings, military installations, prisons, and high-security facilities. Available in galvanized and PVC coated options. URL: https://www.hitechfence.com/anti-climb-fence`,
      url: "https://www.hitechfence.com/anti-climb-fence"
    },
    {
      name: "Anti-Drone Fence Details",
      text: `Anti-Drone Fence by Hitech Steel Industries. Specialized fence designed to prevent unauthorized drone access to restricted areas. Height: 3m above ground. Physical aerial defense system. Anti-UAV design. Used for airports, military bases, government compounds, and sensitive facilities. URL: https://www.hitechfence.com/anti-drone-fence-saudi-arabia`,
      url: "https://www.hitechfence.com/anti-drone-fence-saudi-arabia"
    },
    {
      name: "Palisade Fencing Details",
      text: `Palisade Fencing by Hitech Steel Industries. Robust security fencing offering protection against intrusion. Available in W-section and D-section pales. Pale heights: 2.0m, 2.4m, 3.0m. Used for industrial sites, commercial properties, and high-security perimeters. Galvanized steel construction with optional powder coating. URL: https://www.hitechfence.com/palisade-fencing`,
      url: "https://www.hitechfence.com/palisade-fencing"
    },
    {
      name: "Sliding Gates Details",
      text: `Sliding Gates by Hitech Steel Industries. Space-efficient sliding gates for secure access control. Available in manual and automated options. Cantilever design - no ground track required. Suitable for residential, commercial, and industrial applications. Compatible with chain link, welded mesh, and other fence types. URL: https://www.hitechfence.com/sliding-gates`,
      url: "https://www.hitechfence.com/sliding-gates"
    },
    {
      name: "Swing Gates Details",
      text: `Swing Gates by Hitech Steel Industries. Custom swing gates for homes and sites in KSA. Available in single or double gate configurations. Compatible with chain link, welded mesh, steel, and HCIS installations. Manual and automated options available. URL: https://www.hitechfence.com/swing-gate`,
      url: "https://www.hitechfence.com/swing-gate"
    },
    {
      name: "Ornamental Fence Details",
      text: `Ornamental Fence by Hitech Steel Industries. Elegant ornamental fences for villas and commercial properties in Saudi Arabia. Durable, stylish, and custom designs available. Powder coated for long-lasting beauty. Various styles and colors. Combines aesthetics with security. URL: https://www.hitechfence.com/ornamental-fence`,
      url: "https://www.hitechfence.com/ornamental-fence"
    },
    {
      name: "Gate Automation Details",
      text: `Gate Automation by Hitech Steel Industries. Comprehensive gate automation range including swing gates, sliding gates, and electric sliding gates. Precision-engineered for exceptional performance. Remote control operation. Safety sensors included. Compatible with existing gates. URL: https://www.hitechfence.com/gate-automation`,
      url: "https://www.hitechfence.com/gate-automation"
    },
    {
      name: "Powder Coating Services Details",
      text: `Powder Coating Services by Hitech Steel Industries. Professional powder coating for durable metal finishing. Available in multiple colors and finishes. Electrostatic application for even coverage. Oven-baked for maximum durability. Corrosion protection for Saudi climate. URL: https://www.hitechfence.com/powder-coating-services-in-saudi-arabia`,
      url: "https://www.hitechfence.com/powder-coating-services-in-saudi-arabia"
    },
    {
      name: "Cable Tray System Details",
      text: `Cable Tray System by Hitech Steel Industries. Complete cable management solutions. Types: Perforated cable trays, Ladder type cable trays, Wire mesh cable trays, Trunking systems. Galvanized steel construction. Saudi Aramco compliant options available. URL: https://www.hitechfence.com/cable-tray-system`,
      url: "https://www.hitechfence.com/cable-tray-system"
    }
  ];

  for (const detail of detailedProducts) {
    docs.push({
      id: `detail_${detail.name.toLowerCase().replace(/\s+/g, '_')}`,
      text: detail.text,
      metadata: { type: 'product_detail', url: detail.url }
    });
  }

  // 5. Add common Q&A pairs
  const qaDocs = [
    {
      question: "What is the best fence for a villa?",
      answer: "For villas in Saudi Arabia, we recommend our Ornamental Fence for its elegant design and durability, or Chain Link Fence (PVC coated) for a more economical option. Both offer excellent security and are designed for the Saudi climate. Contact our sales team for a customized recommendation."
    },
    {
      question: "What fence is recommended for farms and livestock?",
      answer: "For farms and animal enclosures, Chain Link Fence is the most popular choice — it's corrosion-resistant and available in various heights (1.2m to 1.8m). Welded Mesh Fence is also an excellent option for stronger enclosures. PVC coating is recommended for the harsh Saudi climate."
    },
    {
      question: "What fence meets Saudi Aramco standards?",
      answer: "Our Welded Mesh Fence 3D50 is HCIS Compliant and Saudi Aramco aligned. The Anti Climb Fence (358) is also approved for high-security Aramco facilities. Both are manufactured in our Riyadh factory to the highest standards."
    },
    {
      question: "What is anti-drone fence?",
      answer: "Anti-Drone Fence is a specialized 3m high fence system designed to physically prevent unauthorized drones from entering restricted airspace. It's used for airports, military bases, and government compounds. Manufactured by Hitech Steel Industries in Saudi Arabia."
    },
    {
      question: "Do you provide installation services?",
      answer: "Yes, Hitech Steel Industries provides professional installation services across Saudi Arabia. Our expert team handles everything from site survey to final installation. Contact our sales team for installation quotes."
    },
    {
      question: "What is the difference between 3D50 and 2D868?",
      answer: "Welded Mesh 3D50 has single wire construction (5mm) with V-shaped profiles for rigidity — ideal for residential and commercial use. Welded Mesh 2D868 has double horizontal wire (2x8mm + 6mm vertical) for maximum security — used for military, government, and critical infrastructure."
    },
    {
      question: "Are your products manufactured in Saudi Arabia?",
      answer: "Yes, all Hitech Steel Industries products are manufactured in our factory in Riyadh, Saudi Arabia. We are a Saudi-based manufacturer with ISO certification and HCIS compliance."
    }
  ];

  for (const qa of qaDocs) {
    docs.push({
      id: `qa_${qa.question.toLowerCase().replace(/\s+/g, '_').substring(0, 50)}`,
      text: `Question: ${qa.question}\nAnswer: ${qa.answer}`,
      metadata: { type: 'faq' }
    });
  }

  console.log(`[Indexer] Seeding ${docs.length} documents to Pinecone...`);
  const count = await ingestDocuments(docs);
  console.log(`[Indexer] Successfully seeded ${count} chunks`);
  return count;
}
