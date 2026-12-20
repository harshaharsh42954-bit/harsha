import os
import sqlite3
from datetime import datetime

DB_PATH = os.path.join(os.path.dirname(__file__), "smart_meal_flask.db")

SEED_FOODS = [
    ("Rice", "Grains & Staples", 100.0, "grams", 130.0, 2.7, 28.2, 0.3, "Cooked white rice; primary carbohydrate energy staple.", "Dal, Sambar, Curd, Vegetables"),
    ("Idli", "South Indian Breakfast", 1.0, "pieces", 58.0, 2.0, 11.6, 0.2, "Steamed fermented rice and black gram cake.", "Sambar, Dosa, Curd"),
    ("Dosa", "South Indian Breakfast", 1.0, "pieces", 168.0, 3.9, 29.0, 3.7, "Crisp fermented rice and lentil crepe.", "Idli, Sambar, Curd"),
    ("Chapati", "Whole Wheat Flatbread", 1.0, "pieces", 104.0, 3.1, 20.5, 1.2, "Whole-wheat flatbread providing complex carbs and fiber.", "Dal, Vegetables, Curd"),
    ("Dal", "Lentils & Protein", 100.0, "grams", 116.0, 7.6, 19.6, 0.8, "Simmered yellow lentils rich in plant protein.", "Rice, Chapati, Vegetables"),
    ("Sambar", "Lentils & Vegetable Stew", 100.0, "grams", 65.0, 2.8, 10.4, 1.4, "Tamarind-based lentil and mixed-vegetable stew.", "Idli, Dosa, Rice"),
    ("Banana", "Fresh Fruits", 1.0, "pieces", 105.0, 1.3, 27.0, 0.4, "Medium ripe banana rich in potassium and natural carbs.", "Apple, Oats, Milk"),
    ("Apple", "Fresh Fruits", 1.0, "pieces", 95.0, 0.5, 25.1, 0.3, "Crisp fresh apple with soluble pectin fiber.", "Banana, Oats, Curd"),
    ("Milk", "Dairy & Beverages", 100.0, "ml", 60.0, 3.1, 4.8, 3.0, "Toned dairy milk providing calcium and protein.", "Oats, Banana, Curd"),
    ("Eggs", "High-Protein Staples", 1.0, "pieces", 78.0, 6.3, 0.6, 5.3, "Whole boiled egg with complete protein.", "Bread, Milk, Vegetables"),
    ("Vegetables", "Mixed Produce", 100.0, "grams", 48.0, 2.2, 9.6, 0.4, "Steamed seasonal mixed vegetables.", "Chapati, Dal, Rice"),
    ("Oats", "Whole Grains", 100.0, "grams", 389.0, 16.9, 66.3, 6.9, "Dry rolled oats rich in beta-glucan soluble fiber.", "Milk, Banana, Apple"),
    ("Bread", "Bakery & Grains", 1.0, "pieces", 79.0, 3.6, 13.8, 1.1, "Whole-wheat bread slice.", "Eggs, Milk, Banana"),
    ("Curd", "Dairy & Probiotics", 100.0, "grams", 61.0, 3.5, 4.7, 3.3, "Plain fermented yogurt supporting gut health.", "Rice, Chapati, Sambar"),
]


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_connection()
    cur = conn.cursor()

    cur.execute("""
        CREATE TABLE IF NOT EXISTS foods (
            food_id INTEGER PRIMARY KEY AUTOINCREMENT,
            food_name TEXT UNIQUE NOT NULL,
            food_category TEXT NOT NULL,
            serving_size REAL NOT NULL,
            serving_unit TEXT NOT NULL,
            calories REAL NOT NULL,
            protein REAL NOT NULL,
            carbohydrates REAL NOT NULL,
            fat REAL NOT NULL,
            description TEXT NOT NULL,
            related_foods TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS meal_records (
            meal_id INTEGER PRIMARY KEY AUTOINCREMENT,
            food_name TEXT NOT NULL,
            meal_category TEXT NOT NULL,
            quantity REAL NOT NULL,
            calories REAL NOT NULL,
            protein REAL NOT NULL,
            carbohydrates REAL NOT NULL,
            fat REAL NOT NULL,
            date TEXT NOT NULL,
            time TEXT NOT NULL
        )
    """)

    cur.execute("""
        CREATE TABLE IF NOT EXISTS label_analysis (
            record_id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_name TEXT NOT NULL,
            barcode TEXT,
            extracted_label_text TEXT NOT NULL,
            analysis_date TEXT NOT NULL
        )
    """)

    existing = cur.execute("SELECT COUNT(*) FROM foods").fetchone()[0]
    if existing == 0:
        cur.executemany(
            """
            INSERT INTO foods (
                food_name, food_category, serving_size, serving_unit,
                calories, protein, carbohydrates, fat, description, related_foods
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            SEED_FOODS,
        )

    conn.commit()
    conn.close()


if __name__ == "__main__":
    init_db()
    print(f"Initialized SQLite database at {DB_PATH} ({datetime.now().isoformat()})")
