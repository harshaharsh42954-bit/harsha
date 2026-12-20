import io
import os
import re
from datetime import datetime
import cv2
import numpy as np
from PIL import Image
from flask import Flask, jsonify, render_template, request
from database import get_connection, init_db

try:
    import pytesseract
    TESSERACT_AVAILABLE = True
except ImportError:
    TESSERACT_AVAILABLE = False

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024  # 8 MB upload limit
ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
VALID_CATEGORIES = {"Breakfast", "Lunch", "Evening Snacks", "Dinner"}

init_db()


def is_allowed_image(filename: str) -> bool:
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


def extract_image_characteristics(file_bytes: bytes) -> dict:
    pil_img = Image.open(io.BytesIO(file_bytes)).convert("RGB")
    width, height = pil_img.size
    np_img = np.array(pil_img)

    mean_r, mean_g, mean_b = np_img.mean(axis=(0, 1))
    std_dev = float(np_img.std())
    brightness = float((0.299 * mean_r + 0.587 * mean_g + 0.114 * mean_b) / 255.0 * 100.0)

    gray = cv2.cvtColor(np_img, cv2.COLOR_RGB2GRAY)
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    return {
        "width": int(width),
        "height": int(height),
        "mean_rgb": {"r": round(float(mean_r), 1), "g": round(float(mean_g), 1), "b": round(float(mean_b), 1)},
        "brightness_percent": round(brightness, 1),
        "contrast_spread": round(std_dev, 1),
        "sharpness_variance": round(sharpness, 1),
    }


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/foods", methods=["GET"])
def list_foods():
    conn = get_connection()
    rows = conn.execute("SELECT * FROM foods ORDER BY food_name ASC").fetchall()
    conn.close()
    return jsonify({"foods": [dict(r) for r in rows]})


@app.route("/api/foods/analyze", methods=["POST"])
def analyze_food_image():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided."}), 400
    file = request.files["image"]
    if not file.filename or not is_allowed_image(file.filename):
        return jsonify({"error": "Only JPG, JPEG, and PNG images are supported."}), 400

    props = extract_image_characteristics(file.read())
    selected_food = request.form.get("selectedFood", "").strip()
    food_details = None
    if selected_food:
        conn = get_connection()
        row = conn.execute("SELECT * FROM foods WHERE LOWER(food_name) = LOWER(?)", (selected_food,)).fetchone()
        conn.close()
        if row:
            food_details = dict(row)

    return jsonify({
        "model_available": False,
        "notice": "No trained food recognition model is configured. Please select a food manually.",
        "image_properties": props,
        "food_details": food_details,
    })


@app.route("/api/nutrition/calculate", methods=["POST"])
def calculate_nutrition():
    data = request.get_json(silent=True) or {}
    food_name = str(data.get("foodName", "")).strip()
    try:
        quantity = float(data.get("quantity", 0))
    except (TypeError, ValueError):
        return jsonify({"error": "Quantity must be a valid number."}), 400

    if not food_name or quantity <= 0 or quantity > 50000:
        return jsonify({"error": "Provide a valid food name and positive quantity."}), 400

    conn = get_connection()
    food = conn.execute("SELECT * FROM foods WHERE LOWER(food_name) = LOWER(?)", (food_name,)).fetchone()
    conn.close()
    if not food:
        return jsonify({"error": "Food item not found."}), 404

    ratio = quantity / food["serving_size"]
    return jsonify({
        "food_name": food["food_name"],
        "calories": round(food["calories"] * ratio, 1),
        "protein": round(food["protein"] * ratio, 1),
        "carbohydrates": round(food["carbohydrates"] * ratio, 1),
        "fat": round(food["fat"] * ratio, 1),
    })


@app.route("/api/freshness/analyze", methods=["POST"])
def analyze_freshness():
    if "image" not in request.files:
        return jsonify({"error": "No image file provided."}), 400
    file = request.files["image"]
    if not file.filename or not is_allowed_image(file.filename):
        return jsonify({"error": "Only JPG, JPEG, and PNG images are supported."}), 400

    props = extract_image_characteristics(file.read())
    return jsonify({
        "freshness_model_available": False,
        "image_properties": props,
        "safety_warning": (
            "Image-based freshness observations are not a food-safety test. Lighting, camera quality, "
            "packaging and food variety can affect the results. Always follow proper food-storage "
            "practices and do not rely on this analysis alone to decide whether food is safe."
        ),
    })


@app.route("/api/labels/analyze", methods=["POST"])
def analyze_label():
    if "image" not in request.files:
        return jsonify({"error": "No label image provided."}), 400
    file = request.files["image"]
    if not file.filename or not is_allowed_image(file.filename):
        return jsonify({"error": "Only JPG, JPEG, and PNG images are supported."}), 400

    pil_img = Image.open(io.BytesIO(file.read())).convert("L")
    extracted_text = ""
    if TESSERACT_AVAILABLE:
        try:
            extracted_text = pytesseract.image_to_string(pil_img)
        except Exception:
            extracted_text = ""

    return jsonify({
        "extracted_text": extracted_text.strip(),
        "barcode_lookup_available": False,
        "ocr_warning": "OCR results may contain errors. Always verify extracted information against the original product packaging.",
    })


@app.route("/api/meals", methods=["GET", "POST"])
def meals_collection():
    conn = get_connection()
    if request.method == "GET":
        date_filter = request.args.get("date")
        if date_filter and re.match(r"^\d{4}-\d{2}-\d{2}$", date_filter):
            rows = conn.execute("SELECT * FROM meal_records WHERE date = ? ORDER BY time DESC", (date_filter,)).fetchall()
        else:
            rows = conn.execute("SELECT * FROM meal_records ORDER BY date DESC, time DESC").fetchall()
        conn.close()
        return jsonify({"meals": [dict(r) for r in rows]})

    data = request.get_json(silent=True) or {}
    category = data.get("mealCategory")
    if category not in VALID_CATEGORIES:
        conn.close()
        return jsonify({"error": "Invalid meal category."}), 400

    cur = conn.execute(
        """
        INSERT INTO meal_records (food_name, meal_category, quantity, calories, protein, carbohydrates, fat, date, time)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            data.get("foodName", "").strip(),
            category,
            float(data.get("quantity", 0)),
            float(data.get("calories", 0)),
            float(data.get("protein", 0)),
            float(data.get("carbohydrates", 0)),
            float(data.get("fat", 0)),
            data.get("date", datetime.now().strftime("%Y-%m-%d")),
            data.get("time", datetime.now().strftime("%H:%M")),
        ),
    )
    conn.commit()
    new_row = conn.execute("SELECT * FROM meal_records WHERE meal_id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return jsonify({"meal": dict(new_row)}), 201


@app.route("/api/meals/<int:meal_id>", methods=["PUT", "DELETE"])
def meal_item(meal_id: int):
    conn = get_connection()
    if request.method == "DELETE":
        conn.execute("DELETE FROM meal_records WHERE meal_id = ?", (meal_id,))
        conn.commit()
        conn.close()
        return jsonify({"deleted": True})

    data = request.get_json(silent=True) or {}
    conn.execute(
        """
        UPDATE meal_records
        SET food_name = ?, meal_category = ?, quantity = ?, calories = ?, protein = ?, carbohydrates = ?, fat = ?, date = ?, time = ?
        WHERE meal_id = ?
        """,
        (
            data.get("foodName", "").strip(),
            data.get("mealCategory", "Lunch"),
            float(data.get("quantity", 0)),
            float(data.get("calories", 0)),
            float(data.get("protein", 0)),
            float(data.get("carbohydrates", 0)),
            float(data.get("fat", 0)),
            data.get("date"),
            data.get("time"),
            meal_id,
        ),
    )
    conn.commit()
    updated = conn.execute("SELECT * FROM meal_records WHERE meal_id = ?", (meal_id,)).fetchone()
    conn.close()
    return jsonify({"meal": dict(updated)})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)), debug=True)
