import React from 'react';
import { ResilientImage } from '../components/ResilientImage';
import { NoticeBanner } from '../components/NoticeBanner';
import ScrollFloat from '../components/ScrollFloat';

const ARCHITECTURE_STEPS = [
  {
    step: '01',
    title: 'User Input',
    detail: 'Food image, packaged-food label or barcode, food name, and serving quantity.',
  },
  {
    step: '02',
    title: 'Web Interface',
    detail: 'Responsive HTML5, CSS3, Tailwind, JavaScript/React, and Chart.js frontend.',
  },
  {
    step: '03',
    title: 'Processing Layer',
    detail: 'Image pixel processing, nutrition formula calculation, OCR text extraction, and diet logic.',
  },
  {
    step: '04',
    title: 'Validation & Checks',
    detail: 'Validates image formats (JPG/JPEG/PNG), size limits, positive quantities, and label fields.',
  },
  {
    step: '05',
    title: 'SQLite Database',
    detail: 'Stores reference foods, meal_records diary entries, and verified label_analysis records.',
  },
  {
    step: '06',
    title: 'Results Dashboard',
    detail: 'Displays food details, macro estimates, OCR summaries, and live daily intake charts.',
  },
];

const DISCLAIMERS = [
  'Food identification depends on the available model and dataset; when no trained model is configured, manual food selection is used rather than fabricating predictions.',
  'Nutrition values are estimates calculated from reference serving tables and selected quantities.',
  'Freshness observations reflect visible pixel properties only and cannot certify food safety.',
  'OCR may extract incorrect text from curved, blurry, or low-contrast packaging and must always be checked manually.',
  'Live barcode lookup requires connecting an external product database.',
  'SMART MEAL is an informational college prototype and does not provide medical diagnosis or personalized clinical dietary advice.',
];

export const AboutPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
      {/* Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-sm font-medium text-[#15803d] mb-2">
            College Mini-Project Synopsis · AI & Machine Learning
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14221b] tracking-tight text-balance mb-4">
            About SMART MEAL ANALYZER
          </h1>
          <p className="text-base text-[#43564b] leading-relaxed mb-4">
            Food choices affect everyday nutrition, but users may find it difficult to estimate the
            nutritional content of meals, interpret packaged-food labels, and maintain consistent
            meal records.
          </p>
          <p className="text-base text-[#43564b] leading-relaxed">
            SMART MEAL is a web-based food analysis prototype that combines food image input,
            nutrition estimation, basic image processing, packaged-food label text extraction, and
            diet tracking through a single interface.
          </p>
        </div>
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#e4e8e1] min-h-[240px]">
          <ResilientImage
            src="/src/assets/images/about_kitchen_prep_1797530137597.jpg"
            alt="Kitchen countertop with glass jars of oats and lentils, fresh apples, vegetables, and digital kitchen scale"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Problem Statement & Objectives */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8">
          <ScrollFloat
            effect="float"
            splitBy="chars"
            fromColor="#15803d"
            scrollStart="top bottom+=10%"
            scrollEnd="bottom center+=20%"
            stagger={0.02}
            distance={70}
            stretch={1.45}
            containerClassName="mb-3"
            textClassName="font-display text-xl font-bold text-[#14221b]"
          >
            Problem Statement
          </ScrollFloat>
          <p className="text-sm sm:text-base text-[#43564b] leading-relaxed">
            Nutrition information, packaged-food label details, and meal records are often handled
            using separate tools or manual methods. This makes food information difficult to compare
            and daily food tracking inconvenient. SMART MEAL aims to provide a single web platform
            to combine food-image analysis, nutrition estimation, label-text extraction, and diet
            tracking.
          </p>
        </section>

        <section className="bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8">
          <ScrollFloat
            effect="float"
            splitBy="chars"
            fromColor="#15803d"
            scrollStart="top bottom+=10%"
            scrollEnd="bottom center+=20%"
            stagger={0.02}
            distance={70}
            stretch={1.45}
            containerClassName="mb-3"
            textClassName="font-display text-xl font-bold text-[#14221b]"
          >
            Project Objectives
          </ScrollFloat>
          <ul className="space-y-2.5 text-sm sm:text-base text-[#43564b]">
            <li>1. Provide an accessible interface to upload food images and explore food reference data.</li>
            <li>2. Estimate Calories, Protein, Carbohydrates, and Fat using proportional serving math.</li>
            <li>3. Inspect visible color and sharpness properties of food images without false safety claims.</li>
            <li>4. Extract packaged-food label text via OCR with manual correction and barcode entry.</li>
            <li>5. Store daily meals in SQLite and summarize nutrition dynamically with Chart.js.</li>
          </ul>
        </section>
      </div>

      {/* Project Scope & Technologies */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#14221b] mb-3">Project Scope</h2>
          <p className="text-sm text-[#43564b] leading-relaxed mb-4">
            SMART MEAL is scoped strictly as a software-based web application focusing on image
            analysis, reference nutrition computation, OCR label extraction, and SQLite diet
            logging. It intentionally excludes external hardware sensors, IoT modules, or clinical
            diagnostics.
          </p>
          <div className="pt-4 border-t border-[#e4e8e1] space-y-2 text-sm text-[#43564b]">
            <p className="font-semibold text-[#14221b]">Expected Outcomes</p>
            <p>
              Users can inspect food photos, calculate serving macros, digitize Nutrition Facts
              labels, and track Breakfast, Lunch, Evening Snacks, and Dinner totals in real time.
            </p>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#14221b] mb-4">Technologies Used</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
              <p className="font-semibold text-[#14221b] mb-1">Frontend Layer</p>
              <p className="text-[#43564b]">HTML5, CSS3, Tailwind CSS, JavaScript / TypeScript, React, Chart.js</p>
            </div>
            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
              <p className="font-semibold text-[#14221b] mb-1">Backend & Reference Stack</p>
              <p className="text-[#43564b]">Express API (live runtime) & Python Flask reference implementation</p>
            </div>
            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
              <p className="font-semibold text-[#14221b] mb-1">Database Management</p>
              <p className="text-[#43564b]">SQLite (foods, meal_records, and label_analysis tables)</p>
            </div>
            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
              <p className="font-semibold text-[#14221b] mb-1">Image Processing & OCR</p>
              <p className="text-[#43564b]">Sharp / Pillow & OpenCV pixel stats + Tesseract OCR (Tesseract.js / pytesseract)</p>
            </div>
          </div>
        </section>
      </div>

      {/* System Architecture */}
      <section className="bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8">
        <ScrollFloat
          effect="float"
          splitBy="chars"
          fromColor="#15803d"
          scrollStart="top bottom+=10%"
          scrollEnd="bottom center+=20%"
          stagger={0.02}
          distance={70}
          stretch={1.45}
          containerClassName="mb-2"
          textClassName="font-display text-xl font-bold text-[#14221b]"
        >
          System Architecture
        </ScrollFloat>
        <p className="text-sm text-[#43564b] mb-6">
          End-to-end processing pipeline from user upload or serving selection to SQLite persistence
          and visual dashboard summaries.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ARCHITECTURE_STEPS.map((item) => (
            <div key={item.step} className="p-4 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
              <p className="font-mono text-xs font-semibold text-[#15803d] mb-1">{item.step}.</p>
              <h3 className="font-display font-semibold text-[#14221b] mb-1">{item.title}</h3>
              <p className="text-sm text-[#43564b] leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Advantages & Future Enhancements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#14221b] mb-3">Key Advantages</h2>
          <ul className="space-y-2.5 text-sm text-[#43564b]">
            <li>All five food and nutrition utilities operate from a single consistent interface.</li>
            <li>Transparent reference calculations with zero fabricated AI confidence scores.</li>
            <li>SQLite persistence keeps meal records structured and immediately queryable.</li>
            <li>Modular backend design makes swapping in future ML models straightforward.</li>
          </ul>
        </section>

        <section className="bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-[#14221b] mb-3">Future Enhancements</h2>
          <ul className="space-y-2.5 text-sm text-[#43564b]">
            <li>Integrating a trained TensorFlow or Keras food image classification model.</li>
            <li>Expanding the food reference dataset and regional meal categories.</li>
            <li>Connecting a live barcode product database and validated freshness datasets.</li>
            <li>Adding weekly/monthly nutrition reports, CSV exports, and user authentication.</li>
          </ul>
        </section>
      </div>

      {/* Limitations & Disclaimers */}
      <section className="bg-white border border-[#e4e8e1] rounded-2xl p-6 sm:p-8 space-y-4">
        <ScrollFloat
          effect="float"
          splitBy="words"
          fromColor="#15803d"
          scrollStart="top bottom+=10%"
          scrollEnd="bottom center+=20%"
          stagger={0.04}
          distance={70}
          stretch={1.45}
          textClassName="font-display text-xl font-bold text-[#14221b]"
        >
          Limitations &amp; Educational Disclaimers
        </ScrollFloat>
        <NoticeBanner
          variant="warning"
          title="Informational Prototype Notice"
          message="SMART MEAL is an educational mini-project prototype. Please review these technical boundaries before interpreting any output."
        />
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-[#43564b] pt-2">
          {DISCLAIMERS.map((d) => (
            <li key={d} className="p-3.5 rounded-xl bg-[#faf9f5] border border-[#e4e8e1]">
              {d}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
