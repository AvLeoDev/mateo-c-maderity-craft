// Maderity Craft Game Logic

// Element Icons Mapping
const ELEMENT_ICONS = {
  "madera": "🪵",
  "palo": "🥢",
  "hoja": "🍃",
  "crema de cacante": "🥜",
  "bate": "🏏",
  "tung tung sahur": "🥁",
  "tablon": "🪵",
  "arbol": "🌳",
  "hola hola": "🖐️",
  "pasa pasa": "🚶‍♂️",
  "adrity": "✨",
  "amamos a pedito": "❤️",
  "bosque": "🌲",
  "casa": "🏠",
  "cabaña": "🛖",
  "planta": "🌿",
  "manjar": "🍮",
  "saludo": "🤝",
  "puente": "🌉",
  "leyenda": "👑",
  "dios supremo": "⚡",
  "espada": "🗡️",
  "escudo": "🛡️",
  "castillo": "🏰",
  "salchichas jumbo con queso": "🌭"
};

// Initial Unlocked Elements
const INITIAL_ELEMENTS = ["madera", "palo", "hoja", "crema de cacante"];

// Crafting Recipes
// Key format: sorted lowercase names joined with " + "
const RECIPES = {
  "madera + palo": "bate",
  "bate + madera": "tung tung sahur",
  "madera + madera": "tablon",
  "hoja + madera": "arbol",
  "crema de cacante + madera": "hola hola",
  "crema de cacante + palo": "pasa pasa",
  "hola hola + pasa pasa": "adrity",
  "adrity + crema de cacante": "amamos a pedito",
  
  // Extra bonus recipes
  "arbol + palo": "bosque",
  "tablon + tablon": "casa",
  "arbol + casa": "cabaña",
  "hoja + hoja": "planta",
  "crema de cacante + planta": "manjar",
  "hola hola + madera": "saludo",
  "pasa pasa + tablon": "puente",
  "amamos a pedito + bosque": "leyenda",
  "adrity + tung tung sahur": "dios supremo",
  "bate + palo": "espada",
  "espada + madera": "escudo",
  "casa + escudo": "castillo",
  "adrity + bate": "salchichas jumbo con queso"
};

// State
let unlockedElements = JSON.parse(localStorage.getItem('maderity_unlocked')) || [...INITIAL_ELEMENTS];
let canvasItems = [];
let nextItemId = 1;

// DOM Elements
const elementsListEl = document.getElementById('elements-list');
const unlockedCountEl = document.getElementById('unlocked-count');
const searchInput = document.getElementById('search-input');
const dropZone = document.getElementById('drop-zone');
const clearBtn = document.getElementById('clear-btn');
const resetBtn = document.getElementById('reset-btn');
const toastEl = document.getElementById('toast');

// Initialize Game
function init() {
  renderSidebar();
  setupEventListeners();
}

// Render Sidebar Elements
function renderSidebar(filter = '') {
  elementsListEl.innerHTML = '';
  const filtered = unlockedElements.filter(name => name.toLowerCase().includes(filter.toLowerCase()));
  
  filtered.sort((a, b) => a.localeCompare(b)).forEach(name => {
    const chip = createChipElement(name);
    chip.addEventListener('click', (e) => {
      // Spawn element near center or random spot in canvas
      const rect = dropZone.getBoundingClientRect();
      const x = rect.width / 2 - 50 + (Math.random() * 60 - 30);
      const y = rect.height / 2 - 20 + (Math.random() * 60 - 30);
      spawnCanvasItem(name, x, y);
    });
    
    // Enable dragging from sidebar
    chip.setAttribute('draggable', 'true');
    chip.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', name);
    });

    elementsListEl.appendChild(chip);
  });

  unlockedCountEl.textContent = unlockedElements.length;
}

// Create Element Chip HTML
function createChipElement(name) {
  const chip = document.createElement('div');
  chip.className = 'element-chip';
  const icon = ELEMENT_ICONS[name.toLowerCase()] || '✨';
  chip.innerHTML = `<span>${icon}</span> <span>${name}</span>`;
  return chip;
}

// Spawn Item on Canvas
function spawnCanvasItem(name, x, y, animate = false) {
  const id = `item-${nextItemId++}`;
  const wrapper = document.createElement('div');
  wrapper.className = 'canvas-item';
  wrapper.id = id;
  if (animate) wrapper.classList.add('combine-anim');

  const chip = createChipElement(name);
  wrapper.appendChild(chip);

  wrapper.style.left = `${x}px`;
  wrapper.style.top = `${y}px`;

  dropZone.appendChild(wrapper);

  const itemObj = { id, name, element: wrapper, x, y };
  canvasItems.push(itemObj);

  // Make Draggable with Pointer Events
  makeDraggable(itemObj);

  // Double click to remove
  wrapper.addEventListener('dblclick', () => {
    removeCanvasItem(itemObj);
  });

  return itemObj;
}

// Remove item from canvas
function removeCanvasItem(itemObj) {
  if (itemObj.element && itemObj.element.parentNode) {
    itemObj.element.parentNode.removeChild(itemObj.element);
  }
  canvasItems = canvasItems.filter(i => i.id !== itemObj.id);
}

// Pointer Draggable Logic
function makeDraggable(itemObj) {
  const elem = itemObj.element;
  let isDragging = false;
  let startX, startY;
  let initialLeft, initialTop;

  const onPointerDown = (e) => {
    if (e.button !== 0) return; // Only main click
    isDragging = true;
    elem.classList.add('dragging');
    elem.setPointerCapture(e.pointerId);

    startX = e.clientX;
    startY = e.clientY;
    initialLeft = itemObj.x;
    initialTop = itemObj.y;

    // Bring to front
    elem.style.zIndex = 100;
  };

  const onPointerMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    itemObj.x = initialLeft + dx;
    itemObj.y = initialTop + dy;

    elem.style.left = `${itemObj.x}px`;
    elem.style.top = `${itemObj.y}px`;
  };

  const onPointerUp = (e) => {
    if (!isDragging) return;
    isDragging = false;
    elem.classList.remove('dragging');
    elem.style.zIndex = 20;

    try {
      elem.releasePointerCapture(e.pointerId);
    } catch (err) {}

    // Check collision with other canvas items
    checkCollisions(itemObj);
  };

  elem.addEventListener('pointerdown', onPointerDown);
  elem.addEventListener('pointermove', onPointerMove);
  elem.addEventListener('pointerup', onPointerUp);
}

// Check Collision between dragged item and other items
function checkCollisions(draggedItem) {
  const r1 = draggedItem.element.getBoundingClientRect();

  for (let otherItem of canvasItems) {
    if (otherItem.id === draggedItem.id) continue;

    const r2 = otherItem.element.getBoundingClientRect();

    // Check bounding box overlap
    const overlap = !(r1.right < r2.left || 
                      r1.left > r2.right || 
                      r1.bottom < r2.top || 
                      r1.top > r2.bottom);

    if (overlap) {
      // Attempt combination
      tryCombine(draggedItem, otherItem);
      break;
    }
  }
}

// Combine two elements
function tryCombine(item1, item2) {
  const key = [item1.name.toLowerCase().trim(), item2.name.toLowerCase().trim()].sort().join(' + ');
  const result = RECIPES[key];

  if (result) {
    // Calculate mid position
    const midX = (item1.x + item2.x) / 2;
    const midY = (item1.y + item2.y) / 2;

    // Remove old items
    removeCanvasItem(item1);
    removeCanvasItem(item2);

    // Spawn new item
    spawnCanvasItem(result, midX, midY, true);

    // Check if new element unlocked
    if (!unlockedElements.includes(result)) {
      unlockedElements.push(result);
      localStorage.setItem('maderity_unlocked', JSON.stringify(unlockedElements));
      renderSidebar(searchInput.value);
      showToast(`🎉 ¡Nuevo descubrimiento: ${result.toUpperCase()}!`);
    }
  }
}

// HTML5 Drag and Drop into Canvas Zone
dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  const elemName = e.dataTransfer.getData('text/plain');
  if (elemName) {
    const rect = dropZone.getBoundingClientRect();
    const x = e.clientX - rect.left - 40;
    const y = e.clientY - rect.top - 15;
    spawnCanvasItem(elemName, x, y);
  }
});

// Toast Notification
let toastTimeout;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2500);
}

// Event Listeners
function setupEventListeners() {
  searchInput.addEventListener('input', (e) => {
    renderSidebar(e.target.value);
  });

  clearBtn.addEventListener('click', () => {
    canvasItems.forEach(item => {
      if (item.element && item.element.parentNode) {
        item.element.parentNode.removeChild(item.element);
      }
    });
    canvasItems = [];
  });

  resetBtn.addEventListener('click', () => {
    if (confirm('¿Estás seguro de reiniciar todo el progreso?')) {
      localStorage.removeItem('maderity_unlocked');
      unlockedElements = [...INITIAL_ELEMENTS];
      renderSidebar();
      clearBtn.click();
      showToast('Juego reiniciado');
    }
  });
}

// Run on load
document.addEventListener('DOMContentLoaded', init);
