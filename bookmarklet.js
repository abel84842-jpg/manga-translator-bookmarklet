// Manga/Manhwa Translator Bookmarklet
// Translates all text on page using Google Translate API

(function() {
  const GOOGLE_TRANSLATE_API = 'https://translate.googleapis.com/translate_a/element.js';
  const TARGET_LANGUAGE = 'en';
  
  // Check if translation is already active
  if (window.mangaTranslatorActive) {
    console.log('Translator already running');
    return;
  }
  
  window.mangaTranslatorActive = true;

  // Load Google Translate Element
  function loadGoogleTranslate() {
    // Remove existing Google Translate if present
    const existingScript = document.querySelector('script[src*="translate_a/element"]');
    if (existingScript) {
      existingScript.remove();
    }

    // Create and load Google Translate script
    const script = document.createElement('script');
    script.src = GOOGLE_TRANSLATE_API;
    script.async = true;
    
    script.onload = function() {
      initGoogleTranslate();
    };
    
    document.head.appendChild(script);
  }

  // Initialize Google Translate
  function initGoogleTranslate() {
    if (typeof google !== 'undefined' && google.translate) {
      new google.translate.TranslateElement(
        {
          pageLanguage: 'auto',
          includedLanguages: 'ja,ko,zh-CN,zh-TW,en',
          layout: google.translate.TranslateElement.InlineLayout.SIMPLE
        },
        'google_translate_element'
      );
    } else {
      // Fallback: Use alternative translation method
      translatePageText();
    }
  }

  // Fallback: Manual text translation using alternative API
  async function translatePageText() {
    try {
      // Get all text nodes
      const textNodes = getAllTextNodes(document.body);
      
      if (textNodes.length === 0) {
        console.log('No text found to translate');
        return;
      }

      console.log(`Found ${textNodes.length} text nodes to translate`);
      
      // Group text for batch translation
      const textToTranslate = textNodes
        .map(node => node.textContent.trim())
        .filter(text => text.length > 0);

      // Use free translation service
      for (let i = 0; i < textToTranslate.length; i += 50) {
        const batch = textToTranslate.slice(i, i + 50);
        await translateBatch(batch, textNodes.slice(i, i + 50));
        await delay(500); // Rate limiting
      }
    } catch (error) {
      console.error('Translation error:', error);
      showNotification('Translation failed. Try refreshing the page.');
    }
  }

  // Get all text nodes from element
  function getAllTextNodes(element) {
    const textNodes = [];
    const walker = document.createTreeWalker(
      element,
      NodeFilter.SHOW_TEXT,
      null,
      false
    );

    let node;
    while (node = walker.nextNode()) {
      const text = node.textContent.trim();
      if (text.length > 0 && !isOnlyEnglish(text)) {
        textNodes.push(node);
      }
    }

    return textNodes;
  }

  // Check if text is only English
  function isOnlyEnglish(text) {
    return /^[a-zA-Z0-9\s\p{P}]*$/u.test(text);
  }

  // Translate batch of text
  async function translateBatch(batch, nodes) {
    try {
      const text = batch.join('\n');
      
      // Use MyMemory Translation API (free, no key required)
      const response = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=auto|${TARGET_LANGUAGE}`
      );
      
      const data = await response.json();
      
      if (data.responseStatus === 200) {
        const translations = data.responseData.translatedText.split('\n');
        
        translations.forEach((translation, index) => {
          if (nodes[index]) {
            nodes[index].textContent = translation;
          }
        });
      }
    } catch (error) {
      console.error('Batch translation error:', error);
    }
  }

  // Show notification
  function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #4CAF50;
      color: white;
      padding: 15px 20px;
      border-radius: 5px;
      font-size: 14px;
      z-index: 999999;
      box-shadow: 0 2px 5px rgba(0,0,0,0.2);
      animation: slideIn 0.3s ease-in;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);

    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  // Add CSS animations
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(400px); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOut {
      from { transform: translateX(0); opacity: 1; }
      to { transform: translateX(400px); opacity: 0; }
    }
  `;
  document.head.appendChild(style);

  // Create translation control panel
  function createControlPanel() {
    const panel = document.createElement('div');
    panel.id = 'manga-translator-panel';
    panel.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      background: #333;
      color: white;
      padding: 15px;
      border-radius: 8px;
      z-index: 999999;
      font-family: Arial, sans-serif;
      min-width: 200px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.3);
    `;

    panel.innerHTML = `
      <div style="margin-bottom: 10px; font-weight: bold;">🌐 Manga Translator</div>
      <button id="translate-btn" style="
        width: 100%;
        padding: 8px;
        background: #4CAF50;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        margin-bottom: 5px;
        font-size: 12px;
      ">Start Translation</button>
      <button id="stop-btn" style="
        width: 100%;
        padding: 8px;
        background: #f44336;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        margin-bottom: 5px;
        font-size: 12px;
      ">Stop</button>
      <button id="close-btn" style="
        width: 100%;
        padding: 8px;
        background: #666;
        color: white;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
      ">Close</button>
      <div id="status" style="margin-top: 10px; font-size: 11px; color: #ccc;">Ready</div>
    `;

    document.body.appendChild(panel);

    // Button handlers
    document.getElementById('translate-btn').onclick = function() {
      document.getElementById('status').textContent = 'Translating...';
      translatePageText();
    };

    document.getElementById('stop-btn').onclick = function() {
      window.mangaTranslatorActive = false;
      document.getElementById('status').textContent = 'Stopped';
    };

    document.getElementById('close-btn').onclick = function() {
      panel.remove();
      window.mangaTranslatorActive = false;
    };
  }

  // Utility delay function
  function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // Start the translator
  createControlPanel();
  showNotification('🌐 Manga Translator loaded! Click "Start Translation" to begin.');
})();
