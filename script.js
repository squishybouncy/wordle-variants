const select = document.getElementById('variant-select');
const container = document.getElementById('game-container');

// Map variant names to their folders
const variants = {
  classic: 'variants/classic/',
  warmle: 'variants/warmle/',
  hard: 'variants/hard/'
};

let currentVariant = null;

// Load a variant
async function loadVariant(name) {
  if (!variants[name]) return;
  
  // Clear previous content
  container.innerHTML = '';
  
  // Remove old variant CSS & JS if exists
  if (currentVariant) {
    const oldCSS = document.getElementById('variant-style');
    const oldJS = document.getElementById('variant-script');
    if (oldCSS) oldCSS.remove();
    if (oldJS) oldJS.remove();
  }
  
  const folder = variants[name];

  // Load variant-specific CSS
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = folder + 'style.css';
  link.id = 'variant-style';
  document.head.appendChild(link);

  // Load variant-specific HTML
  try {
    const response = await fetch(folder + 'content.html');
    const html = await response.text();
    container.innerHTML = html;
  } catch (err) {
    container.innerHTML = '<p style="color:red;">Failed to load variant content.</p>';
    console.error(err);
    return;
  }

  // Load variant-specific JS
  const script = document.createElement('script');
  script.src = folder + 'script.js';
  script.id = 'variant-script';
  document.body.appendChild(script);

  currentVariant = name;
}

// Handle dropdown change
select.addEventListener('change', () => {
  window.location.hash = select.value;
});

// Hash-based navigation (back/forward & initial load)
window.addEventListener('hashchange', () => loadVariant(window.location.hash.replace('#','')));
if (window.location.hash) loadVariant(window.location.hash.replace('#',''));
else loadVariant('classic');