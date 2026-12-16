import os
import re
import secrets
import sqlite3
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

DB_PATH = "/workspace/data/app.db"

def get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn

def init_db():
    with get_db() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS categories (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS words (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            category_id INTEGER NOT NULL,
            word TEXT NOT NULL,
            meaning TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE CASCADE
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS share_links (
            token TEXT PRIMARY KEY,
            category_id INTEGER,
            quiz_mode TEXT NOT NULL DEFAULT 'puzzle',
            case_sensitive INTEGER NOT NULL DEFAULT 1,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(category_id) REFERENCES categories(id) ON DELETE SET NULL
        )""")
        existing = conn.execute("SELECT COUNT(*) AS count FROM categories").fetchone()["count"]
        if existing == 0:
            starter_sets = {
                "기초 단어": [("apple", "사과"), ("happy", "행복한"), ("water", "물")],
                "동물 친구": [("tiger", "호랑이"), ("rabbit", "토끼"), ("penguin", "펭귄")],
                "여행 단어": [("ticket", "표"), ("hotel", "호텔"), ("passport", "여권")],
            }
            for category_name, starter_words in starter_sets.items():
                cursor = conn.execute("INSERT INTO categories (name) VALUES (?)", (category_name,))
                conn.executemany("INSERT INTO words (category_id, word, meaning) VALUES (?, ?, ?)", [(cursor.lastrowid, word, meaning) for word, meaning in starter_words])

class CategoryInput(BaseModel):
    name: str
class WordInput(BaseModel):
    word: str
    meaning: str
class ImportRow(BaseModel):
    category: str
    word: str
    meaning: str
class ImportInput(BaseModel):
    rows: list[ImportRow]
class ShareLinkInput(BaseModel):
    category_id: int | None = None
    quiz_mode: str = "puzzle"
    case_sensitive: bool = True

app = FastAPI()
init_db()

@app.get("/api/health")
def health():
    return {"ok": True}

@app.get("/api/categories")
def list_categories(sort: str = "alphabet"):
    order_by = {
        "number": "c.id ASC",
        "alphabet": "CASE WHEN unicode(substr(c.name, 1, 1)) BETWEEN 65 AND 90 OR unicode(substr(c.name, 1, 1)) BETWEEN 97 AND 122 THEN 0 ELSE 1 END, c.name COLLATE NOCASE ASC, c.id ASC",
        "korean": "CASE WHEN unicode(substr(c.name, 1, 1)) BETWEEN 44032 AND 55203 OR unicode(substr(c.name, 1, 1)) BETWEEN 12593 AND 12643 THEN 0 ELSE 1 END, c.name COLLATE NOCASE ASC, c.id ASC",
    }.get(sort, "c.name COLLATE NOCASE ASC, c.id ASC")
    with get_db() as conn:
        rows = conn.execute(f"""SELECT c.id, c.name, c.created_at, COUNT(w.id) AS word_count
            FROM categories c LEFT JOIN words w ON w.category_id = c.id
            GROUP BY c.id ORDER BY {order_by}""").fetchall()
        return [dict(row) for row in rows]

@app.post("/api/categories")
def create_category(data: CategoryInput):
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="카테고리 이름을 입력해 주세요.")
    try:
        with get_db() as conn:
            cursor = conn.execute("INSERT INTO categories (name) VALUES (?)", (name,))
            return {"id": cursor.lastrowid, "name": name, "word_count": 0}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="같은 이름의 카테고리가 이미 있어요.")

@app.put("/api/categories/{category_id}")
def update_category(category_id: int, data: CategoryInput):
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="카테고리 이름을 입력해 주세요.")
    try:
        with get_db() as conn:
            if not conn.execute("UPDATE categories SET name = ? WHERE id = ?", (name, category_id)).rowcount:
                raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없어요.")
            return {"id": category_id, "name": name}
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="같은 이름의 카테고리가 이미 있어요.")

@app.delete("/api/categories/{category_id}")
def delete_category(category_id: int):
    with get_db() as conn:
        if not conn.execute("SELECT id FROM categories WHERE id = ?", (category_id,)).fetchone():
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없어요.")
        conn.execute("DELETE FROM words WHERE category_id = ?", (category_id,))
        conn.execute("DELETE FROM categories WHERE id = ?", (category_id,))
    return {"ok": True}

@app.get("/api/categories/{category_id}/words")
def list_words(category_id: int):
    with get_db() as conn:
        if not conn.execute("SELECT id FROM categories WHERE id = ?", (category_id,)).fetchone():
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없어요.")
        return [dict(row) for row in conn.execute("SELECT * FROM words WHERE category_id = ? ORDER BY id DESC", (category_id,)).fetchall()]

@app.post("/api/categories/{category_id}/words")
def create_word(category_id: int, data: WordInput):
    word, meaning = data.word.strip(), data.meaning.strip()
    if not word or not meaning:
        raise HTTPException(status_code=400, detail="영어 단어와 뜻을 모두 입력해 주세요.")
    if not re.fullmatch(r"[A-Za-z]+(?:[ '\-][A-Za-z]+)*", word):
        raise HTTPException(status_code=400, detail="영어 알파벳으로 된 단어를 입력해 주세요.")
    with get_db() as conn:
        if not conn.execute("SELECT id FROM categories WHERE id = ?", (category_id,)).fetchone():
            raise HTTPException(status_code=404, detail="카테고리를 찾을 수 없어요.")
        cursor = conn.execute("INSERT INTO words (category_id, word, meaning) VALUES (?, ?, ?)", (category_id, word, meaning))
        return dict(conn.execute("SELECT * FROM words WHERE id = ?", (cursor.lastrowid,)).fetchone())

@app.post("/api/import")
def import_words(data: ImportInput):
    if not data.rows:
        raise HTTPException(status_code=400, detail="가져올 단어가 없어요.")
    if len(data.rows) > 1000:
        raise HTTPException(status_code=400, detail="한 번에 최대 1,000개까지 가져올 수 있어요.")
    prepared = []
    for index, row in enumerate(data.rows, start=1):
        category, word, meaning = re.sub(r"\s+", " ", row.category.replace("\ufeff", "")).strip(), re.sub(r"\s+", " ", row.word).strip(), re.sub(r"\s+", " ", row.meaning).strip()
        if not category or not word or not meaning:
            raise HTTPException(status_code=400, detail=f"{index}번째 줄의 카테고리·영어 단어·뜻을 확인해 주세요.")
        if not re.fullmatch(r"[A-Za-z]+(?:[ '\-][A-Za-z]+)*", word):
            raise HTTPException(status_code=400, detail=f"{index}번째 줄의 영어 단어를 확인해 주세요.")
        prepared.append((category, word, meaning))
    try:
        with get_db() as conn:
            category_ids, created_category_ids = {}, []
            for category, word, meaning in prepared:
                key = category.casefold()
                if key not in category_ids:
                    found = conn.execute("SELECT id FROM categories WHERE name = ? COLLATE NOCASE", (category,)).fetchone()
                    if found: category_ids[key] = found["id"]
                    else:
                        cursor = conn.execute("INSERT INTO categories (name) VALUES (?)", (category,))
                        category_ids[key] = cursor.lastrowid
                        created_category_ids.append(cursor.lastrowid)
                conn.execute("INSERT INTO words (category_id, word, meaning) VALUES (?, ?, ?)", (category_ids[key], word, meaning))
    except sqlite3.IntegrityError:
        raise HTTPException(status_code=400, detail="카테고리 또는 단어 정보를 다시 확인해 주세요.")
    return {"ok": True, "count": len(prepared), "category_ids": list(dict.fromkeys(category_ids.values())), "created_category_ids": created_category_ids}

@app.post("/api/share-links")
def create_share_link(data: ShareLinkInput):
    mode = data.quiz_mode if data.quiz_mode in ("puzzle", "choice") else "puzzle"
    with get_db() as conn:
        if data.category_id is not None and not conn.execute("SELECT id FROM categories WHERE id = ?", (data.category_id,)).fetchone():
            raise HTTPException(status_code=404, detail="공유할 카테고리를 찾을 수 없어요.")
        token = secrets.token_urlsafe(12)
        conn.execute("INSERT INTO share_links (token, category_id, quiz_mode, case_sensitive) VALUES (?, ?, ?, ?)", (token, data.category_id, mode, int(data.case_sensitive)))
    return {"token": token}

@app.get("/api/share-links/{token}")
def get_share_link(token: str):
    with get_db() as conn:
        row = conn.execute("SELECT category_id, quiz_mode, case_sensitive FROM share_links WHERE token = ?", (token,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="공유 링크를 찾을 수 없어요.")
        return {"category_id": row["category_id"], "quiz_mode": row["quiz_mode"], "case_sensitive": bool(row["case_sensitive"])}

@app.delete("/api/words/{word_id}")
def delete_word(word_id: int):
    with get_db() as conn:
        word = conn.execute("SELECT category_id FROM words WHERE id = ?", (word_id,)).fetchone()
        if not word:
            raise HTTPException(status_code=404, detail="단어를 찾을 수 없어요.")
        category_id = word["category_id"]
        conn.execute("DELETE FROM words WHERE id = ?", (word_id,))
        remaining = conn.execute("SELECT COUNT(*) AS count FROM words WHERE category_id = ?", (category_id,)).fetchone()["count"]
        if remaining == 0:
            conn.execute("DELETE FROM categories WHERE id = ?", (category_id,))
    return {"ok": True, "category_deleted": remaining == 0}
