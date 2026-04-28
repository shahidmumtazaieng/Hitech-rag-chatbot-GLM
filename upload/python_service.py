import os
import json
from fastapi import FastAPI, HTTPException, Query, BackgroundTasks
from pydantic import BaseModel
from typing import Optional, List
import httpx
from duckduckgo_search import DDGS
from dotenv import load_dotenv
import warnings
from datetime import datetime, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
import psycopg2
from psycopg2.extras import RealDictCursor

# Suppress DuckDuckGo rename warning
warnings.filterwarnings('ignore', message='This package.*has been renamed')

load_dotenv()

app = FastAPI(title="Hitech RAG Helper Service")

# ============================================
# Database connection for Zep cleanup (PostgreSQL)
# ============================================
ZEP_DATABASE_URL = os.getenv("ZEP_DATABASE_URL") or os.getenv("DATABASE_URL")
if ZEP_DATABASE_URL:
    try:
        # Test connection
        conn = psycopg2.connect(ZEP_DATABASE_URL)
        conn.close()
        print("✅ PostgreSQL connection for Zep cleanup available")
        db_available = True
    except Exception as e:
        print(f"⚠️ Cannot connect to PostgreSQL for Zep cleanup: {e}")
        db_available = False
else:
    print("⚠️ ZEP_DATABASE_URL or DATABASE_URL not set, cleanup disabled")
    db_available = False

# ============================================
# Neo4j Integration
# ============================================
try:
    from neo4j_service import get_neo4j_service
    neo4j_available = True
except ImportError:
    neo4j_available = False
    print("⚠️ Neo4j service not available, using fallback mode")

# ------------------------------
# Optional Tavily
# ------------------------------
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")
tavily_client = None
if TAVILY_API_KEY:
    try:
        from tavily import TavilyClient
        tavily_client = TavilyClient(api_key=TAVILY_API_KEY)
    except ImportError:
        print("Tavily not installed, search fallback disabled")

# ------------------------------
# Optional Zep
# ------------------------------
ZEP_API_URL = os.getenv("ZEP_API_URL", "http://localhost:8000")
zep_client = None
try:
    from zep_python import Zep
    zep_client = Zep(base_url=ZEP_API_URL)
except ImportError:
    try:
        from zep_python import ZepClient
        zep_client = ZepClient(base_url=ZEP_API_URL)
    except ImportError:
        print("Zep not installed or import failed, memory disabled")

# ============================================
# Background Cleanup Scheduler (runs daily at 2 AM)
# ============================================
def cleanup_old_zep_data(days: int = 2):
    """Delete Zep messages, facts, and sessions older than `days` days."""
    if not db_available:
        print("❌ Cleanup skipped – database not available")
        return

    try:
        conn = psycopg2.connect(ZEP_DATABASE_URL)
        cur = conn.cursor()
        cutoff = datetime.utcnow() - timedelta(days=days)

        # Delete messages older than cutoff
        cur.execute("DELETE FROM messages WHERE created_at < %s", (cutoff,))
        deleted_messages = cur.rowcount

        # Delete facts (these are derived from messages, but may not have a direct timestamp;
        # we'll delete facts linked to old messages via session last_active)
        # Simpler: delete sessions older than cutoff (sessions have last_message_at)
        cur.execute("DELETE FROM sessions WHERE last_message_at < %s", (cutoff,))
        deleted_sessions = cur.rowcount

        # Also delete orphaned facts that might remain (optional)
        cur.execute("""
            DELETE FROM facts 
            WHERE session_id IN (
                SELECT id FROM sessions WHERE deleted = TRUE
            )
        """)
        deleted_facts = cur.rowcount

        conn.commit()
        cur.close()
        conn.close()

        print(f"✅ Zep cleanup completed: deleted {deleted_messages} messages, {deleted_sessions} sessions, {deleted_facts} facts")
    except Exception as e:
        print(f"❌ Zep cleanup error: {e}")

# Schedule the cleanup to run daily at 2:00 AM
scheduler = BackgroundScheduler()
scheduler.add_job(
    cleanup_old_zep_data,
    'cron',
    hour=2,
    minute=0,
    id='daily_zep_cleanup',
    replace_existing=True
)
scheduler.start()
print("✅ Background scheduler started – Zep cleanup will run daily at 02:00")

# ============================================
# Manual cleanup endpoint
# ============================================
@app.post("/cleanup")
async def trigger_cleanup(days: int = Query(2, description="Delete data older than N days")):
    """Manually trigger Zep data cleanup"""
    if not db_available:
        raise HTTPException(status_code=503, detail="Database not available for cleanup")
    
    try:
        cleanup_old_zep_data(days)
        return {"status": "success", "message": f"Deleted data older than {days} days"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ============================================
# Shutdown event to stop scheduler
# ============================================
@app.on_event("shutdown")
def shutdown_event():
    scheduler.shutdown()
    print("🛑 Scheduler shut down")

# ------------------------------
# Models (unchanged)
# ------------------------------
class SearchRequest(BaseModel):
    query: str
    max_results: int = 3
    search_depth: str = "advanced"

class SearchResponse(BaseModel):
    answer: Optional[str] = None
    results: List[str] = []

class MemorySaveRequest(BaseModel):
    session_id: str
    input: str
    output: str

class MemoryRetrieveRequest(BaseModel):
    session_id: str
    query: str
    top_k: int = 5

# ------------------------------
# Web Search (unchanged)
# ------------------------------
async def duckduckgo_search(query: str, max_results: int = 3) -> list:
    try:
        with DDGS() as ddgs:
            results = list(ddgs.text(query, max_results=max_results))
            return [r["body"] for r in results if "body" in r]
    except Exception as e:
        print(f"DuckDuckGo search error: {e}")
        return []

async def tavily_search(query: str, max_results: int = 3, search_depth: str = "advanced") -> dict:
    if not tavily_client:
        return {"answer": None, "results": []}
    try:
        response = tavily_client.search(
            query=query,
            search_depth=search_depth,
            max_results=max_results,
            include_answer=True
        )
        results = [res["content"] for res in response.get("results", []) if "content" in res]
        return {"answer": response.get("answer"), "results": results}
    except Exception as e:
        print(f"Tavily search error: {e}")
        return {"answer": None, "results": []}

@app.post("/search", response_model=SearchResponse)
async def search(request: SearchRequest):
    ddg_results = await duckduckgo_search(request.query, request.max_results)
    if ddg_results:
        return SearchResponse(answer=None, results=ddg_results)
    if tavily_client:
        tavily_res = await tavily_search(request.query, request.max_results, request.search_depth)
        return SearchResponse(answer=tavily_res["answer"], results=tavily_res["results"])
    raise HTTPException(status_code=503, detail="No search engine available")

@app.get("/search")
async def search_get(query: str = Query(...), max_results: int = Query(3), search_depth: str = Query("advanced")):
    ddg_results = await duckduckgo_search(query, max_results)
    if ddg_results:
        return {"answer": None, "results": ddg_results}
    if tavily_client:
        tavily_res = await tavily_search(query, max_results, search_depth)
        return {"answer": tavily_res["answer"], "results": tavily_res["results"]}
    raise HTTPException(status_code=503, detail="No search engine available")

# ------------------------------
# Zep Memory Endpoints (unchanged)
# ------------------------------
@app.post("/memory/save")
async def save_memory(request: MemorySaveRequest):
    if not zep_client:
        return {"status": "no_zep", "message": "Zep not configured"}
    try:
        from zep_python.memory import Memory, Message
        memory = Memory(
            messages=[
                Message(role="human", content=request.input),
                Message(role="assistant", content=request.output)
            ]
        )
        await zep_client.memory.add_memory(request.session_id, memory)
        return {"status": "saved"}
    except Exception as e:
        print(f"Zep save error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/memory/retrieve")
async def retrieve_memory(request: MemoryRetrieveRequest):
    if not zep_client:
        return {"messages": []}
    try:
        search_result = await zep_client.memory.search_memory(
            request.session_id,
            query=request.query,
            limit=request.top_k
        )
        messages = [fact.get("fact", "") for fact in search_result.get("facts", [])]
        return {"messages": messages}
    except AttributeError:
        try:
            search_result = await zep_client.memory.search(
                request.session_id,
                query=request.query,
                limit=request.top_k
            )
            messages = [msg.get("content", "") for msg in search_result.get("messages", [])]
            return {"messages": messages}
        except Exception as e:
            print(f"Zep retrieve error: {e}")
            return {"messages": []}
    except Exception as e:
        print(f"Zep retrieve error: {e}")
        return {"messages": []}

# ------------------------------
# Health check (updated)
# ------------------------------
@app.get("/health")
async def health():
    neo4j_status = "unknown"
    if neo4j_available:
        try:
            service = get_neo4j_service()
            neo4j_status = "connected" if service.is_connected else "disconnected"
        except:
            neo4j_status = "error"
    
    return {
        "status": "ok",
        "service": "Hitech RAG Helper",
        "cleanup_scheduled": True,
        "search_engines": {
            "duckduckgo": True,
            "tavily": tavily_client is not None,
            "zep": zep_client is not None,
            "neo4j": neo4j_status
        }
    }

@app.get("/")
async def root():
    return {
        "service": "Hitech RAG Helper Service",
        "version": "2.0.0",
        "endpoints": {
            "POST /search": "Search with JSON body",
            "GET /search?query=": "Search with query params",
            "POST /memory/save": "Save conversation memory",
            "POST /memory/retrieve": "Retrieve conversation memory",
            "POST /cleanup?days=2": "Manually delete old Zep data (default 2 days)",
            "GET /health": "Health check"
        }
    }

@app.get("/favicon.ico")
async def favicon():
    return Response(status_code=204)

# ============================================
# Neo4j Endpoints (unchanged)
# ============================================

@app.get("/product-url")
async def get_product_url(product_name: str = Query(...)):
    if not neo4j_available:
        raise HTTPException(status_code=503, detail="Neo4j service not available")
    try:
        service = get_neo4j_service()
        url = service.get_product_url(product_name)
        if url:
            return {"product": product_name, "url": url, "source": "neo4j_verified"}
        raise HTTPException(status_code=404, detail=f"Product not found: {product_name}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/product-url")
async def get_product_url_post(request: dict):
    product_name = request.get("product_name")
    if not product_name:
        raise HTTPException(status_code=400, detail="product_name required")
    if not neo4j_available:
        raise HTTPException(status_code=503, detail="Neo4j service not available")
    try:
        service = get_neo4j_service()
        url = service.get_product_url(product_name)
        if url:
            return {"product": product_name, "url": url, "source": "neo4j_verified"}
        raise HTTPException(status_code=404, detail=f"Product not found: {product_name}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/product-specs")
async def get_product_specs(product_name: str = Query(...)):
    if not neo4j_available:
        raise HTTPException(status_code=503, detail="Neo4j service not available")
    try:
        service = get_neo4j_service()
        specs = service.get_product_specs(product_name)
        if specs:
            return {"product": product_name, "specs": specs, "source": "neo4j_verified"}
        raise HTTPException(status_code=404, detail=f"Product not found: {product_name}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/recommend-fence")
async def recommend_fence(application: str = Query(...), height: float = None, length: float = None):
    if not neo4j_available:
        raise HTTPException(status_code=503, detail="Neo4j service not available")
    try:
        service = get_neo4j_service()
        recommendations = service.recommend_for_estimation(application, height, length)
        if recommendations:
            return {"recommendations": recommendations, "source": "neo4j_verified"}
        raise HTTPException(status_code=404, detail="No recommendations found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/all-products")
async def get_all_products():
    if not neo4j_available:
        raise HTTPException(status_code=503, detail="Neo4j service not available")
    try:
        service = get_neo4j_service()
        products = service.get_all_products_with_urls()
        if products:
            return {"products": products, "count": len(products)}
        raise HTTPException(status_code=404, detail="No products found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ingest-neo4j")
async def ingest_neo4j_data():
    if not neo4j_available:
        raise HTTPException(status_code=503, detail="Neo4j service not available")
    try:
        import subprocess
        script_path = os.path.join(os.path.dirname(__file__), 'ingest-neo4j.py')
        if not os.path.exists(script_path):
            raise HTTPException(status_code=404, detail="ingest-neo4j.py not found")
        result = subprocess.run(['python', script_path], capture_output=True, text=True, timeout=120)
        if result.returncode == 0:
            return {"status": "success", "message": "Data ingested successfully", "output": result.stdout[-500:]}
        else:
            raise HTTPException(status_code=500, detail=f"Ingestion failed: {result.stderr}")
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Ingestion timed out")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))