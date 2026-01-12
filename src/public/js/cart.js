// src/public/js/cart.js

document.addEventListener("DOMContentLoaded", () => {
  // ======================
  // PLUS / MINUS BUTTON
  // ======================
  document.querySelectorAll(".qty-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const wrapper = btn.closest(".cart-qty");
      const variantId = wrapper.dataset.variant;

      const delta = btn.dataset.action === "inc" ? 1 : -1;

      await adjustQuantity(variantId, delta);
    });
  });

  // ======================
  // INPUT CHANGE (MANUAL)
  // ======================
  document.querySelectorAll(".qty-input").forEach((input) => {
    input.addEventListener("change", async () => {
      const wrapper = input.closest(".cart-qty");
      const variantId = wrapper.dataset.variant;

      const oldQty = Number(wrapper.dataset.current);
      let newQty = Number(input.value);

      if (!newQty || newQty < 1) newQty = 1;

      const delta = newQty - oldQty;

      if (delta === 0) {
        input.value = oldQty;
        return;
      }

      await adjustQuantity(variantId, delta);
    });
  });

  // ======================
  // REMOVE ITEM
  // ======================
  document.querySelectorAll(".cart-remove-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const variantId = form.querySelector('input[name="variant_id"]').value;

      await fetch("/cart/remove", {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({ variant_id: variantId }),
      });

      window.location.reload();
    });
  });
});

// ======================
// HELPER: ADJUST QUANTITY
// ======================
async function adjustQuantity(variantId, delta) {
  await fetch("/cart/update", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      variant_id: variantId,
      quantity: delta, // ±N (BE xử lý)
    }),
  });

  window.location.reload();
}
