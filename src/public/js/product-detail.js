var variants = window.PRODUCT_DATA.variants || [];
var images = window.PRODUCT_DATA.images || [];
var selected = {};
var currentVariant = null;

var mainImage = document.getElementById("mainImage");
if (images.length) mainImage.src = images[0];

var thumbs = document.getElementsByClassName("thumbnail");
for (var i = 0; i < thumbs.length; i++) {
  (function (i) {
    thumbs[i].onclick = function () {
      mainImage.src = images[i];
    };
  })(i);
}

var attributesMap = {};
for (var i = 0; i < variants.length; i++) {
  var attrs = variants[i].attributes;
  for (var key in attrs) {
    if (!attributesMap[key]) attributesMap[key] = [];
    if (attributesMap[key].indexOf(attrs[key]) === -1) {
      attributesMap[key].push(attrs[key]);
    }
  }
}

var variantArea = document.getElementById("variantArea");

for (var attr in attributesMap) {
  var wrap = document.createElement("div");
  wrap.className = "mb-3";

  var label = document.createElement("strong");
  label.innerHTML = attr;
  wrap.appendChild(label);

  var row = document.createElement("div");
  row.className = "d-flex gap-2 mt-2";

  for (var i = 0; i < attributesMap[attr].length; i++) {
    (function (attr, val) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-outline-secondary btn-sm";
      btn.innerHTML = val;

      btn.onclick = function () {
        if (selected[attr] === val) {
          delete selected[attr];
        } else {
          selected[attr] = val;
        }
        updateUI();
      };

      row.appendChild(btn);
    })(attr, attributesMap[attr][i]);
  }

  wrap.appendChild(row);
  variantArea.appendChild(wrap);
}

function variantMatch(variant, sel) {
  for (var k in sel) {
    if (variant.attributes[k] !== sel[k]) return false;
  }
  return true;
}

function updateUI() {
  var buttons = variantArea.getElementsByTagName("button");

  for (var i = 0; i < buttons.length; i++) {
    var btn = buttons[i];
    var attr = btn.parentNode.previousSibling.innerHTML;
    var val = btn.innerHTML;

    var possible = false;
    for (var j = 0; j < variants.length; j++) {
      var testSel = {};
      for (var k in selected) testSel[k] = selected[k];
      testSel[attr] = val;

      if (variantMatch(variants[j], testSel)) {
        possible = true;
        break;
      }
    }

    btn.disabled = !possible;
    btn.className = btn.className.replace(" btn-dark", "");
    if (selected[attr] === val) btn.className += " btn-dark";
  }

  currentVariant = null;
  for (var i = 0; i < variants.length; i++) {
    if (
      variantMatch(variants[i], selected) &&
      Object.keys(variants[i].attributes).length ===
        Object.keys(selected).length
    ) {
      currentVariant = variants[i];
    }
  }

  if (currentVariant) {
    document.getElementById("priceText").innerHTML =
      Number(currentVariant.price).toLocaleString() + " ₫";
    document.getElementById("variantIdInput").value = currentVariant.id;
    document.getElementById("addBtn").disabled = false;
  } else {
    document.getElementById("priceText").innerHTML = "—";
    document.getElementById("variantIdInput").value = "";
    document.getElementById("addBtn").disabled = true;
  }
}

var qtyInput = document.getElementById("qtyInput");
var qtySubmit = document.getElementById("qtySubmit");

document.getElementById("incQty").onclick = function () {
  qtyInput.value++;
  qtySubmit.value = qtyInput.value;
};

document.getElementById("decQty").onclick = function () {
  if (qtyInput.value > 1) {
    qtyInput.value--;
    qtySubmit.value = qtyInput.value;
  }
};
