document.addEventListener("DOMContentLoaded", async () => {
  const select = document.getElementById("foodSelect");
  const qtyInput = document.getElementById("qtyInput");
  const calcBtn = document.getElementById("calcBtn");
  const calcResult = document.getElementById("calcResult");
  const mealList = document.getElementById("mealList");

  const foodsRes = await fetch("/api/foods");
  const foodsData = await foodsRes.json();
  foodsData.foods.forEach((f) => {
    const opt = document.createElement("option");
    opt.value = f.food_name;
    opt.textContent = `${f.food_name} (${f.serving_size} ${f.serving_unit})`;
    select.appendChild(opt);
  });

  calcBtn.addEventListener("click", async () => {
    const res = await fetch("/api/nutrition/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ foodName: select.value, quantity: Number(qtyInput.value) }),
    });
    const data = await res.json();
    calcResult.textContent = data.error
      ? data.error
      : `${data.food_name}: ${data.calories} kcal · Protein ${data.protein}g · Carbs ${data.carbohydrates}g · Fat ${data.fat}g`;
  });

  const mealsRes = await fetch("/api/meals");
  const mealsData = await mealsRes.json();
  mealsData.meals.forEach((m) => {
    const li = document.createElement("li");
    li.textContent = `${m.date} ${m.time} — ${m.food_name} (${m.meal_category}): ${m.calories} kcal`;
    mealList.appendChild(li);
  });
});
