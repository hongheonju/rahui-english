"""
backend/excel_to_json.py

- data/words.xlsx 파일을 읽어서
- 카테고리별로 단어를 묶은 data/words.json 파일을 생성합니다.
- 각 카테고리당 최대 50개의 단어만 포함합니다.
"""

import json
from pathlib import Path

import pandas as pd  # pip install pandas openpyxl

# 프로젝트 루트 기준 경로 설정
ROOT_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT_DIR / "data"
EXCEL_PATH = DATA_DIR / "words.xlsx"
JSON_PATH = DATA_DIR / "words.json"

# 카테고리/단어 제한
MAX_CATEGORIES = 100
MAX_WORDS_PER_CATEGORY = 50


def excel_to_json():
  if not EXCEL_PATH.exists():
    raise FileNotFoundError(f"엑셀 파일을 찾을 수 없습니다: {EXCEL_PATH}")

  # 엑셀 읽기
  df = pd.read_excel(EXCEL_PATH)

  # 필수 컬럼이 있는지 확인
  required_columns = {"category_id", "category_name", "word", "meaning"}
  missing = required_columns - set(df.columns)
  if missing:
    raise ValueError(f"엑셀에 다음 열이 필요합니다: {', '.join(missing)}")

  # level 컬럼이 없으면 기본값 1로 채우기
  if "level" not in df.columns:
    df["level"] = 1

  # 공백/결측값 제거
  df = df.dropna(subset=["category_id", "category_name", "word", "meaning"])

  # category_id, category_name, word, meaning을 문자열로 정리
  df["category_id"] = df["category_id"].astype(str).str.strip()
  df["category_name"] = df["category_name"].astype(str).str.strip()
  df["word"] = df["word"].astype(str).str.strip()
  df["meaning"] = df["meaning"].astype(str).str.strip()

  # level은 정수로 시도
  try:
    df["level"] = df["level"].astype(int)
  except Exception:
    df["level"] = 1

  # 카테고리별로 그룹화
  result = {}
  # 카테고리 수 제한
  unique_categories = df[["category_id", "category_name"]].drop_duplicates()
  if len(unique_categories) > MAX_CATEGORIES:
    print(f"⚠ 경고: 카테고리가 {len(unique_categories)}개입니다. "
          f"앞에서 {MAX_CATEGORIES}개만 사용합니다.")
    unique_categories = unique_categories.head(MAX_CATEGORIES)

  allowed_category_ids = set(unique_categories["category_id"])

  for _, row in unique_categories.iterrows():
    cid = row["category_id"]
    cname = row["category_name"]

    # 해당 카테고리의 단어들 필터링
    words_df = df[df["category_id"] == cid].head(MAX_WORDS_PER_CATEGORY)

    words = []
    for _, w in words_df.iterrows():
      words.append(
        {
          "word": w["word"],
          "meaning": w["meaning"],
          "level": int(w["level"]),
        }
      )

    result[cid] = {
      "category_id": cid,
      "category_name": cname,
      "words": words,
    }

  # JSON 저장
  JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
  with open(JSON_PATH, "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

  print(f"JSON 파일이 생성되었습니다: {JSON_PATH}")


if __name__ == "__main__":
  excel_to_json()