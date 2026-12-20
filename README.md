# SMART MEAL — SMART MEAL ANALYZER

**Tagline:** *Analyze Your Food. Understand Your Nutrition. Eat Smart.*  
**Domain:** Artificial Intelligence and Machine Learning (College Mini-Project Prototype)

---

## Project Overview

SMART MEAL is a web-based food analysis prototype that brings five core nutrition and food-inspection workflows into a single platform:

1. **Module 1 – Food Image Analysis**: Upload JPG/JPEG/PNG food images, inspect basic image properties, and review food category, description, reference nutrition, and related foods (with manual selection whenever no trained food classification model is configured).
2. **Module 2 – Nutrition Analyzer**: Calculate estimated Calories, Protein, Carbohydrates, and Fat for common daily foods (`Rice`, `Idli`, `Dosa`, `Chapati`, `Dal`, `Sambar`, `Banana`, `Apple`, `Milk`, `Eggs`, `Vegetables`, `Oats`, `Bread`, `Curd`) using proportional serving math (`Estimated = Reference × Selected / Reference Serving`).
3. **Module 3 – Freshness & Food Appearance Analysis**: Inspect visible RGB color balance, brightness, contrast spread, and sharpness observations with an explicit food-safety disclaimer.
4. **Module 4 – Barcode & OCR Label Scanner**: Extract packaged-food nutrition label text using OCR (`Tesseract.js` in the live web app / `pytesseract` in the Flask reference), parse nutrition fields, allow manual corrections, and log barcodes.
5. **Module 5 – Smart Diet Tracker & Nutrition Dashboard**: Add, edit, and delete daily meals across Breakfast, Lunch, Evening Snacks, and Dinner, backed by SQLite and four interactive Chart.js visualizations.

---

## Project Structure

- `server.ts` — Express backend server with Vite integration, SQLite API routes, Sharp image processing, and Tesseract.js OCR
- `src/db/database.ts` — SQLite schema (`foods`, `meal_records`, `label_analysis`, `contact_messages`) and seeded nutrition dataset
- `src/App.tsx` & `src/pages/*` — Responsive React + Tailwind CSS frontend with Chart.js dashboard
- `flask_app/` — Equivalent Python Flask + SQLite + Pillow/OpenCV + pytesseract reference implementation for local Python execution:
  - `flask_app/app.py`
  - `flask_app/database.py`
  - `flask_app/templates/index.html`
  - `flask_app/static/styles.css`
  - `flask_app/static/app.js`

---

## Running the Live Full-Stack Web App (Node.js + Express + SQLite + React)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

For production build:

```bash
npm run build
npm start
```

---

## Running the Python Flask Reference Backend (Optional)

1. Install Python 3.10+ and Tesseract OCR on your system (`sudo apt install tesseract-ocr` on Linux, or install Tesseract for Windows/macOS).
2. Create and activate a virtual environment:

```bash
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

3. Run the Flask server:

```bash
python flask_app/app.py
```

4. Open `http://127.0.0.1:5000` in your browser.

---

## Limitations & Disclaimers

- Food identification depends on whether a trained model and dataset are configured; without one, SMART MEAL provides manual selection rather than fabricated predictions.
- Nutrition figures are estimates calculated from reference serving tables.
- Image-based freshness observations cannot certify food safety.
- OCR output can contain recognition errors and must always be verified against original product packaging.
- Live barcode lookup requires connecting an external product database.
- SMART MEAL is an educational prototype and does not provide medical diagnosis or clinical dietary advice.
