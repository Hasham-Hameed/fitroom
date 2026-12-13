import os, re, json, secrets
from datetime import datetime
from fastapi import FastAPI, Header, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import NullPool

url = os.environ.get("DATABASE_URL") or "sqlite:///./local.db"
url = re.sub(r"^postgres(ql)?://", "postgresql+psycopg2://", url)
engine = create_engine(url, poolclass=NullPool, pool_pre_ping=True)
Session = sessionmaker(engine, expire_on_commit=False)
Base = declarative_base()

class Product(Base):
    __tablename__ = "products"
    id = Column(Integer, primary_key=True)
    name = Column(String(80), nullable=False)
    category = Column(String(20), nullable=False)
    description = Column(String(200), default="")
    colors = Column(Text, nullable=False)
    type = Column(String(20))          # built-in drawn items
    image = Column(Text)               # uploaded product image (data URL)

class Preview(Base):
    __tablename__ = "previews"
    id = Column(Integer, primary_key=True)
    owner = Column(String(64), index=True, nullable=False)
    title = Column(String(120), nullable=False)
    image = Column(Text, nullable=False)
    created = Column(DateTime, default=datetime.utcnow)

SEED = [("Classic Tee", "tee", ["#e11d48", "#2563eb", "#111827", "#f59e0b"], "Soft cotton crew-neck tee."),
        ("Summer Dress", "dress", ["#10b981", "#ec4899", "#6366f1"], "Light, flowy dress."),
        ("Long-Sleeve Top", "long", ["#f97316", "#14b8a6", "#64748b"], "Relaxed long-sleeve top.")]
_ready = False

def init():
    global _ready
    if _ready: return
    Base.metadata.create_all(engine)
    with Session() as s:
        if not s.query(Product).first():
            s.add_all(Product(name=n, category="fashion", type=t, colors=json.dumps(c), description=d) for n, t, c, d in SEED)
            s.commit()
    _ready = True

def db():
    init()
    s = Session()
    try: yield s
    finally: s.close()

def owner(x_owner: str = Header(None)):
    if not x_owner or not re.fullmatch(r"[A-Za-z0-9-]{16,64}", x_owner):
        raise HTTPException(400, "Missing or invalid X-Owner header")
    return x_owner

def admin(x_admin_key: str = Header(None)):
    key = os.environ.get("ADMIN_KEY", "")
    if not key or not x_admin_key or not secrets.compare_digest(x_admin_key, key):
        raise HTTPException(401, "Wrong admin key")

def check_img(d):
    if not re.match(r"^data:image/(jpeg|png|webp);base64,", d or ""):
        raise HTTPException(400, "Image must be a JPG, PNG or WebP")
    if len(d) > 1_500_000:
        raise HTTPException(413, "Image is too large (max about 1 MB)")

class ProductIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    category: str = Field(pattern="^(fashion|furniture)$")
    description: str = Field("", max_length=200)
    colors: list[str] = Field(min_length=1, max_length=8)
    image: str

class PreviewIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)
    image: str

pout = lambda p: dict(id=p.id, name=p.name, category=p.category, description=p.description,
                      colors=json.loads(p.colors), type=p.type, image=p.image)

app = FastAPI(title="Fitroom API")
origins = [o.strip() for o in os.environ.get("FRONTEND_ORIGIN", "*").split(",")]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])

@app.get("/api/health")
def health(): return {"ok": True}

@app.get("/api/products")
def products(s=Depends(db)): return [pout(p) for p in s.query(Product).order_by(Product.id)]

@app.get("/api/products/{pid}/similar")
def similar(pid: int, s=Depends(db)):
    p = s.get(Product, pid)
    if not p: raise HTTPException(404, "Product not found")
    cols = set(json.loads(p.colors))
    rest = s.query(Product).filter(Product.category == p.category, Product.id != pid).all()
    rest.sort(key=lambda r: -len(cols & set(json.loads(r.colors))))
    return [pout(r) for r in rest[:5]]

@app.post("/api/products", status_code=201)
def add_product(b: ProductIn, s=Depends(db), _=Depends(admin)):
    check_img(b.image)
    if any(len(c) > 20 for c in b.colors): raise HTTPException(400, "Colour names must be under 20 characters")
    p = Product(name=b.name, category=b.category, description=b.description, colors=json.dumps(b.colors), image=b.image)
    s.add(p); s.commit()
    return pout(p)

@app.delete("/api/products/{pid}", status_code=204)
def del_product(pid: int, s=Depends(db), _=Depends(admin)):
    p = s.get(Product, pid)
    if not p: raise HTTPException(404, "Product not found")
    s.delete(p); s.commit()

@app.get("/api/previews")
def previews(o=Depends(owner), s=Depends(db)):
    q = s.query(Preview).filter(Preview.owner == o).order_by(Preview.id.desc()).limit(50)
    return [dict(id=p.id, title=p.title, image=p.image, created=p.created.isoformat()) for p in q]

@app.post("/api/previews", status_code=201)
def save_preview(b: PreviewIn, o=Depends(owner), s=Depends(db)):
    check_img(b.image)
    if s.query(Preview).filter(Preview.owner == o).count() >= 50:
        raise HTTPException(400, "You can keep up to 50 previews. Delete some first.")
    p = Preview(owner=o, title=b.title, image=b.image)
    s.add(p); s.commit()
    return dict(id=p.id)

@app.delete("/api/previews/{pid}", status_code=204)
def del_preview(pid: int, o=Depends(owner), s=Depends(db)):
    p = s.get(Preview, pid)
    if not p or p.owner != o: raise HTTPException(404, "Preview not found")
    s.delete(p); s.commit()
