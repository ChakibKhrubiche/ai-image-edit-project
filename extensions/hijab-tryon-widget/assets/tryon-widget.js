(function () {
  'use strict';

  // Prevent double initialization: the <script> tag lives inside the app block,
  // so if the block is present more than once on the page the script loads
  // multiple times. Without this guard each load would append another button.
  if (window.__hijabTryonInitialized) return;
  window.__hijabTryonInitialized = true;

  // Get or create a stable anonymous customer ID stored in localStorage
  function getCustomerId(root) {
    // Logged-in Shopify customer. The id rendered by Liquid in the app block is the reliable source;
    // window.Shopify.customerId is not a documented global and is often missing.
    var fromLiquid = root && root.dataset.customerId;
    if (fromLiquid) return { id: String(fromLiquid), anonymous: false };
    if (window.Shopify && window.Shopify.customerId) {
      return { id: String(window.Shopify.customerId), anonymous: false };
    }
    // Anonymous visitor — use localStorage UUID
    var key = 'hijab_tryon_uid';
    var uid = localStorage.getItem(key);
    if (!uid) {
      uid = 'anon-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
      localStorage.setItem(key, uid);
    }
    return { id: uid, anonymous: true };
  }

  // Shopify may return a protocol-relative or absolute URL depending on the theme/filter.
  function normalizeImageUrl(url) {
    url = String(url || '');
    if (url.indexOf('//') === 0) url = 'https:' + url;
    return url.replace(/^https:(?=https?:)/, '');
  }

  // Same image regardless of size/version parameters.
  function imageKey(url) {
    return normalizeImageUrl(url).split('?')[0];
  }

  function init() {
    var root = document.getElementById('hijab-tryon-root');
    if (!root) return;

    var shopDomain      = root.dataset.shop;
    var productImageUrl = root.dataset.productImage;
    var productId       = root.dataset.productId || 'unknown';
    var backendUrl      = (root.dataset.backendUrl || 'https://hijabtryon.com').replace(/\/$/, '');
    var buttonText      = root.dataset.buttonText || 'Try it on';

    if (!shopDomain || !productImageUrl) return;

    var customer = getCustomerId(root);

    var galleryImages = [];
    try { galleryImages = JSON.parse(root.dataset.productImages || '[]').map(normalizeImageUrl); } catch (e) { /* no picker */ }

    var btn = document.createElement('button');
    btn.className = 'hijab-tryon-btn';
    btn.textContent = buttonText;
    var variantImages = {};
    try { variantImages = JSON.parse(root.dataset.variantImages || '{}'); } catch (e) { /* use default image */ }

    // The variant the shopper has selected right now. Themes keep the cart form's "id" field up to date;
    // the ?variant= URL parameter is the fallback; otherwise the variant that was selected at page load.
    function currentVariantId() {
      var field = document.querySelector('form[action*="/cart/add"] [name="id"]');
      if (field && field.value) return String(field.value);
      var fromUrl = new URLSearchParams(window.location.search).get('variant');
      return fromUrl || root.dataset.defaultVariant || '';
    }

    // Image of the selected variant when it has its own, otherwise the page-load image (main product image).
    function resolveProductImage() {
      return normalizeImageUrl(variantImages[currentVariantId()] || productImageUrl);
    }

    btn.addEventListener('click', function () {
      openModal(shopDomain, resolveProductImage(), productId, backendUrl, customer, galleryImages);
    });

    // Place the button directly after the theme's Buy buttons when possible,
    // otherwise fall back to the app block's own location.
    // Some themes (e.g. Ritual) have a hidden cart form first (installments, inside the price block), and
    // recommendation cards have their own quick-add forms: only accept a form with a visible Buy button.
    var buyButtons = Array.prototype.find.call(
      document.querySelectorAll('.product-form__buttons, form[action*="/cart/add"]'),
      function (el) {
        if (el.closest('[class*="quick-add"]')) return false;
        var visible = el.matches('form') ? el.querySelector('[type="submit"], button[name="add"]') : el;
        return !!visible && visible.getClientRects().length > 0;
      }
    );
    if (buyButtons && buyButtons.parentNode) {
      buyButtons.parentNode.insertBefore(btn, buyButtons.nextSibling);
    } else {
      root.appendChild(btn);
    }

    // The button always opens the modal, even when the shopper has no credit left. Credits are per shopper for the
    // whole store (not per product), so a greyed-out button with no explanation on every other product looked
    // broken; the modal now explains it (and, for logged-in customers, how to get more try-ons).
  }

  function openModal(shopDomain, productImageUrl, productId, backendUrl, customer, galleryImages) {
    // The photo sent to the AI: the variant/main image by default, changeable in the picker below.
    var selectedImage = productImageUrl;
    var overlay = document.createElement('div');
    overlay.className = 'hijab-tryon-overlay';
    overlay.innerHTML =
      '<div class="hijab-tryon-modal">' +
        '<button class="hijab-tryon-close" aria-label="Close">&times;</button>' +
        '<h2>See it on you</h2>' +
        /* Messages (no credit left, product not supported, errors) sit at the top so they are always seen. */
        '<div class="hijab-tryon-error" id="hijab-tryon-error" role="alert"></div>' +
        '<div class="hijab-tryon-columns">' +
        '<div class="hijab-tryon-col-left">' +
        '<p class="hijab-tryon-credits" id="hijab-tryon-credits" style="font-size:13px;color:#6b7280;margin:0 0 12px;text-align:right"></p>' +
        '<p class="hijab-tryon-credits-note" id="hijab-tryon-credits-note"></p>' +
        '<div class="hijab-tryon-product">' +
          '<img id="hijab-tryon-product-img" alt="Product used for the try-on" />' +
          '<span>Product used for the try-on</span>' +
        '</div>' +
        '<div class="hijab-tryon-gallery" id="hijab-tryon-gallery">' +
          '<p class="hijab-tryon-gallery-label">Not the right photo? Pick another one:</p>' +
          '<div class="hijab-tryon-gallery-row" id="hijab-tryon-gallery-row"></div>' +
        '</div>' +
        '<div class="hijab-tryon-upload">' +
          '<label class="hijab-tryon-upload-label">' +
            '<span class="hijab-tryon-upload-icon">📷</span>' +
            '<span>Choose my photo</span>' +
            '<small>JPG, PNG — max 10 MB</small>' +
            '<input type="file" id="hijab-tryon-file" accept="image/jpeg,image/png,image/webp" />' +
          '</label>' +
          '<img class="hijab-tryon-preview" id="hijab-tryon-preview" alt="Preview" />' +
        '</div>' +
        '<button class="hijab-tryon-generate" id="hijab-tryon-generate" disabled>Generate try-on</button>' +
        '<div class="hijab-tryon-loading" id="hijab-tryon-loading">' +
          '<p class="hijab-tryon-loading-text">Generating… <span id="hijab-tryon-pct">0%</span></p>' +
          '<div id="hijab-tryon-track" style="width:100%;height:14px;background:linear-gradient(to right,#7c3aed 0%,#e5e7eb 0%);border-radius:99px;margin-top:10px"></div>' +
        '</div>' +
        '</div>' + /* end left column */
        '<div class="hijab-tryon-col-right">' +
        '<div class="hijab-tryon-result" id="hijab-tryon-result">' +
          '<div class="hijab-tryon-regen" id="hijab-tryon-regen">' +
            'Not quite right? AI results can vary — ' +
            '<button type="button" id="hijab-tryon-regen-btn">Regenerate</button> for a fresh attempt ✨' +
            '<small>A regeneration uses 1 try-on.</small>' +
          '</div>' +
          '<img id="hijab-tryon-result-img" alt="Try-on result" />' +
          '<div class="hijab-tryon-actions">' +
            '<button class="hijab-tryon-download" id="hijab-tryon-download">⬇ Download</button>' +
            '<button class="hijab-tryon-share" id="hijab-tryon-share">↗ Share</button>' +
          '</div>' +
          '<div class="hijab-tryon-share-menu" id="hijab-tryon-share-menu" style="display:none"></div>' +
        '</div>' + /* end result */
        '</div>' + /* end right column */
        '</div>' + /* end columns */
      '</div>';

    document.body.appendChild(overlay);

    var modal       = overlay.querySelector('.hijab-tryon-modal');
    var closeBtn    = overlay.querySelector('.hijab-tryon-close');
    var fileInput   = overlay.querySelector('#hijab-tryon-file');
    var preview     = overlay.querySelector('#hijab-tryon-preview');
    var generateBtn = overlay.querySelector('#hijab-tryon-generate');
    var loading     = overlay.querySelector('#hijab-tryon-loading');
    var progressBar = overlay.querySelector('#hijab-tryon-track');
    var result      = overlay.querySelector('#hijab-tryon-result');
    var resultImg   = overlay.querySelector('#hijab-tryon-result-img');
    var downloadBtn = overlay.querySelector('#hijab-tryon-download');
    var shareBtn    = overlay.querySelector('#hijab-tryon-share');
    var shareMenu   = overlay.querySelector('#hijab-tryon-share-menu');
    var errorBox    = overlay.querySelector('#hijab-tryon-error');
    var creditsLabel = overlay.querySelector('#hijab-tryon-credits');
    var creditsNote  = overlay.querySelector('#hijab-tryon-credits-note');
    var productImg  = overlay.querySelector('#hijab-tryon-product-img');
    var regenBox    = overlay.querySelector('#hijab-tryon-regen');
    var regenBtn    = overlay.querySelector('#hijab-tryon-regen-btn');

    // Show the shopper which product photo the AI will use (set as a property, never as HTML).
    productImg.src = productImageUrl;

    // Photo picker: only when the product has several photos. Built with DOM calls, never with HTML strings.
    var gallery    = overlay.querySelector('#hijab-tryon-gallery');
    var galleryRow = overlay.querySelector('#hijab-tryon-gallery-row');
    if (galleryImages && galleryImages.length > 1) {
      var thumbs = [];
      galleryImages.forEach(function (src) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hijab-tryon-gallery-thumb';
        b.setAttribute('aria-label', 'Use this product photo');
        var im = document.createElement('img');
        im.alt = '';
        im.src = src.replace(/width=\d+/, 'width=160');
        b.appendChild(im);
        if (imageKey(src) === imageKey(selectedImage)) b.className += ' is-selected';
        b.addEventListener('click', function () {
          selectedImage = src;
          productImg.src = src;
          // Another product photo means another try: let the shopper generate again if a photo is loaded and credit remains.
          if (customerPhotoBase64 && (remainingCredits === null || remainingCredits > 0)) generateBtn.disabled = false;
          thumbs.forEach(function (t) { t.className = 'hijab-tryon-gallery-thumb'; });
          b.className += ' is-selected';
        });
        thumbs.push(b);
        galleryRow.appendChild(b);
      });
      gallery.style.display = 'block';
    }

    // A regeneration is a normal new generation: it needs and deducts 1 try-on credit (no other limit).

    var customerPhotoBase64 = null;
    var progressInterval = null;
    var progressValue = 0;
    var generatedImageUrl = null;
    var remainingCredits = null;
    var needsWatermark = false;
    var brandName = null; // store branding shown on the photo (null = disabled)

    function closeModal() {
      if (progressInterval) clearInterval(progressInterval);
      document.body.removeChild(overlay);
    }

    var pctLabel = overlay.querySelector('#hijab-tryon-pct');

    function setBarWidth(pct) {
      var p = pct.toFixed(1) + '%';
      progressBar.style.setProperty('background', 'linear-gradient(to right,#7c3aed ' + p + ',#e5e7eb ' + p + ')');
      if (pctLabel) pctLabel.textContent = Math.round(pct) + '%';
    }

    function startProgress() {
      progressValue = 0;
      setBarWidth(0);
      progressInterval = setInterval(function () {
        if (progressValue < 95) {
          progressValue = Math.min(progressValue + (Math.random() * 3), 95);
          setBarWidth(progressValue);
        }
      }, 500);
    }

    function completeProgress() {
      if (progressInterval) { clearInterval(progressInterval); progressInterval = null; }
      setBarWidth(100);
    }

    function updateCreditsLabel(n) {
      if (creditsLabel) {
        creditsLabel.textContent = n === 1
          ? '1 try-on left'
          : n + ' try-ons left';
        creditsLabel.style.color = n <= 1 ? '#ef4444' : '#6b7280';
      }
    }

    function formatMoney(n) {
      var cur = window.Shopify && window.Shopify.currency && window.Shopify.currency.active;
      try {
        return new Intl.NumberFormat(undefined, cur ? { style: 'currency', currency: cur } : {}).format(n);
      } catch (e) {
        return String(n);
      }
    }

    // Tell logged-in customers how to get more try-ons: a paid order tops the balance up to the store's
    // allowance (set by the merchant in the dashboard). Anonymous visitors are not linked to their orders.
    function showPurchaseNote(perCustomer, minPurchase) {
      if (!creditsNote || customer.anonymous || !perCustomer) return;
      var text = 'Place an order and your balance is topped up to ' + perCustomer + ' try-on' + (perCustomer === 1 ? '' : 's') + '.';
      if (minPurchase) text += ' (Orders of ' + formatMoney(minPurchase) + ' or more.)';
      creditsNote.textContent = text;
      creditsNote.style.display = 'block';
    }

    // Load credits on modal open
    fetch(backendUrl + '/api/shopify/tryon/credits'
      + '?shop=' + encodeURIComponent(shopDomain)
      + '&customerId=' + encodeURIComponent(customer.id)
      + '&anonymous=' + customer.anonymous)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        remainingCredits = data.credits;
        updateCreditsLabel(data.credits);
        showPurchaseNote(data.creditsPerCustomer, data.minPurchaseForReset);
        if (!data.allowed) {
          generateBtn.disabled = true;
          // Anonymous visitors on a store that doesn't allow them get no allowance record at all (no
          // creditsPerCustomer in the answer): ask them to log in instead of claiming their credits ran out.
          showError(customer.anonymous && typeof data.creditsPerCustomer === 'undefined'
            ? 'Please log in to your account to use the try-on.'
            : 'You have used all your try-ons for this store.');
        }
      })
      .catch(function () { /* non-blocking */ });

    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeModal();
    });

    fileInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;

      var reader = new FileReader();
      reader.onload = function (ev) {
        customerPhotoBase64 = ev.target.result;
        preview.src = customerPhotoBase64;
        preview.style.display = 'block';
        // Only enable generate if credits are available
        if (remainingCredits === null || remainingCredits > 0) {
          generateBtn.disabled = false;
        }
        hideError();
        // A new photo makes the previous result stale: hide it and go back to the narrow, single-column modal.
        result.style.display = 'none';
        modal.classList.remove('hijab-tryon-modal--wide');
      };
      reader.readAsDataURL(file);
    });

    // Message shown to the shopper when a generation fails. Never exposes the store's plan or quota details.
    function friendlyError(err) {
      if (err && err.code === 'UNSUPPORTED_PRODUCT') {
        return "Try-on isn't available for this product. It works for hijabs and modest clothing, not for accessories.";
      }
      if (err && err.status === 429) return 'The try-on is temporarily unavailable. Please try again later.';
      if (err && err.status === 403) return 'The try-on is not available right now. Please try again later.';
      if (err instanceof TypeError) return 'Network problem. Please check your connection and try again.';
      // Server-side failures carry technical messages (e.g. provider errors): don't show those to shoppers.
      if (err && err.status >= 500) return 'Something went wrong while generating your try-on. Please try again.';
      return (err && err.message) || 'Something went wrong. Please try again.';
    }

    // Single place that ends a failed generation: message, progress bar, buttons. It is reached from the promise
    // chain and from a try/catch around the success code, so the Generate button can never stay disabled.
    function handleFailure(err) {
      if (progressInterval) { clearInterval(progressInterval); progressInterval = null; }
      loading.style.display = 'none';
      showError(friendlyError(err));
      generateBtn.disabled = !(remainingCredits === null || remainingCredits > 0);
      // A failed regeneration leaves the previous result in place: un-dim it and offer the retry again.
      result.classList.remove('is-busy');
      if (modal.classList.contains('hijab-tryon-modal--wide') && (remainingCredits === null || remainingCredits > 0)) {
        regenBox.style.display = 'block';
      }
    }

    function runGeneration() {
      if (!customerPhotoBase64) return;

      // Re-check credits before generating
      if (remainingCredits !== null && remainingCredits <= 0) {
        showError('You have used all your try-ons for this store.');
        return;
      }

      generateBtn.disabled = true;
      loading.style.display = 'block';
      // In the wide layout keep the previous result visible (dimmed) while regenerating, so the modal doesn't jump.
      if (modal.classList.contains('hijab-tryon-modal--wide')) result.classList.add('is-busy');
      else result.style.display = 'none';
      regenBox.style.display = 'none';
      hideError();
      startProgress();

      // Bring the progress bar into view (same behaviour as hijabtryon.com). The modal scrolls on its own
      // (overflow-y), so this works on small screens where the bar sits below the fold.
      setTimeout(function () {
        if (loading.scrollIntoView) loading.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);

      fetch(backendUrl + '/api/shopify/tryon', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shop-Domain': shopDomain,
        },
        body: JSON.stringify({
          customerPhoto: customerPhotoBase64,
          productImageUrl: selectedImage,
          productId: productId,
        }),
      })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (data) {
            data._status = res.status;
            return data;
          });
        })
        .then(function (data) {
          if (!data.success) {
            // Thrown here, inside the promise chain, so handleFailure runs. (It used to be thrown inside the
            // setTimeout below, where nothing could catch it: no message and the Generate button stayed disabled.)
            var apiError = new Error(data.error || 'Generation failed');
            apiError.status = data._status;
            apiError.code = data.code;
            throw apiError;
          }
          completeProgress();
          setTimeout(function () {
            try {
            loading.style.display = 'none';

            generatedImageUrl = data.imageUrl;
            needsWatermark = !!data.watermark;
            var branding = data.branding || {};
            brandName = (branding.enabled && branding.name) ? String(branding.name) : null;

            // Compose the trial watermark and/or store branding onto the photo.
            if (needsWatermark || brandName) {
              finalizeImage(backendUrl, data.imageUrl, { watermark: needsWatermark, brandName: brandName }, function (finalDataUrl) {
                resultImg.src = finalDataUrl;
                generatedImageUrl = finalDataUrl; // download/share the branded version
              });
            } else {
              resultImg.src = data.imageUrl;
            }
            result.style.display = 'block';
            result.classList.remove('is-busy');
            modal.classList.add('hijab-tryon-modal--wide'); // enlarge: inputs on the left, result on the right
            // Phones only: bring the generated photo into view (no effect on desktop).
            scrollToResultOnPhone();
            if (shareMenu) { shareMenu.style.display = 'none'; shareMenu.innerHTML = ''; }

            // Offer a regeneration after every result (hidden below once no credit is left), and let the shopper
            // generate again (e.g. after picking another product photo). Disabled below if no credit remains.
            regenBox.style.display = 'block';
            generateBtn.disabled = false;

            // Deduct 1 credit after successful generation (a regeneration counts like any other try-on)
            fetch(backendUrl + '/api/shopify/tryon/credits/deduct', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                shop: shopDomain,
                customerId: customer.id,
                anonymous: customer.anonymous,
              }),
            })
              .then(function (r) { return r.json(); })
              .then(function (d) {
                if (typeof d.credits === 'number') {
                  remainingCredits = d.credits;
                  updateCreditsLabel(d.credits);
                  if (d.credits <= 0) {
                    generateBtn.disabled = true;
                    regenBox.style.display = 'none'; // a regeneration needs a try-on credit
                  }
                }
              })
              .catch(function () { /* non-blocking */ });
            } catch (e) {
              handleFailure(e); // an unexpected error while showing the result must not leave the UI stuck
            }
          }, 350);
        })
        .catch(handleFailure);
    }

    generateBtn.addEventListener('click', runGeneration);
    regenBtn.addEventListener('click', runGeneration);

    // Force download via blob — handles both external URLs and data: URLs (watermarked)
    downloadBtn.addEventListener('click', function () {
      if (!generatedImageUrl) return;

      if (generatedImageUrl.startsWith('data:')) {
        // Already a data URL (watermarked canvas) — download directly
        var a = document.createElement('a');
        a.href = generatedImageUrl;
        a.download = 'hijab-tryon.jpg';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }

      fetch(generatedImageUrl)
        .then(function (res) { return res.blob(); })
        .then(function (blob) {
          var blobUrl = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = blobUrl;
          a.download = 'hijab-tryon.jpg';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(blobUrl);
        })
        .catch(function () {
          // Fallback: open in new tab
          window.open(generatedImageUrl, '_blank');
        });
    });

    // Share the generated (branded) photo.
    // Mobile: native Web Share with the actual image file. Desktop / unsupported:
    // reveal social buttons that share the store link (image can be downloaded).
    shareBtn.addEventListener('click', function () {
      if (!generatedImageUrl) return;
      var shareText = brandName
        ? ('My virtual try-on from ' + brandName + ' ✨')
        : 'Check out my virtual try-on ✨';
      var pageUrl = window.location.href;

      getShareBlob(backendUrl, generatedImageUrl, function (blob) {
        if (blob && navigator.canShare) {
          try {
            var file = new File([blob], 'tryon.jpg', { type: 'image/jpeg' });
            if (navigator.canShare({ files: [file] })) {
              navigator
                .share({ files: [file], title: shareText, text: shareText })
                .catch(function () { /* user cancelled */ });
              return;
            }
          } catch (e) { /* fall through to desktop fallback */ }
        }
        openShareFallback(shareMenu, pageUrl, shareText, generatedImageUrl);
      });
    });

    // On phones the result is stacked above the inputs while the modal is still scrolled down to the progress bar:
    // scroll the generated photo into view once it has loaded (its height is unknown before). Desktop is untouched.
    function scrollToResultOnPhone() {
      if (!window.matchMedia || !window.matchMedia('(max-width: 720px)').matches) return;
      function go() {
        setTimeout(function () {
          if (resultImg.scrollIntoView) resultImg.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 50);
      }
      if (resultImg.complete && resultImg.naturalHeight > 0) go();
      else resultImg.addEventListener('load', go, { once: true });
    }

    function showError(msg) {
      errorBox.textContent = msg;
      errorBox.style.display = 'block';
      // The message is at the top of the modal, which may be scrolled down (progress bar): bring it into view.
      if (modal.scrollTo) modal.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function hideError() {
      errorBox.style.display = 'none';
    }
  }

  // Loads imageUrl through our same-origin proxy and composites optional overlays
  // onto a canvas: the store branding badge (top-left) and/or the trial watermark
  // strip (bottom). Returns a data URL. Falls back to the raw URL if canvas/proxy
  // fails (better a clean image than a broken one).
  function finalizeImage(backendUrl, imageUrl, opts, callback) {
    var proxyUrl = backendUrl + '/api/shopify/tryon/proxy?url=' + encodeURIComponent(imageUrl);
    var img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = function () {
      try {
        var canvas = document.createElement('canvas');
        canvas.width  = img.naturalWidth  || img.width;
        canvas.height = img.naturalHeight || img.height;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        var w = canvas.width;
        var h = canvas.height;

        // Store branding badge (top-left pill)
        if (opts.brandName) {
          drawBrandBadge(ctx, w, opts.brandName);
        }

        // Trial watermark strip (bottom, full width)
        if (opts.watermark) {
          var fontSize = Math.max(16, Math.round(w / 22));
          ctx.fillStyle = 'rgba(0,0,0,0.30)';
          ctx.fillRect(0, h - fontSize * 2.4, w, fontSize * 2.4);
          ctx.font = 'bold ' + fontSize + 'px Arial, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.90)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('HijabTryOn.com', w / 2, h - fontSize * 1.2);
        }

        callback(canvas.toDataURL('image/jpeg', 0.92));
      } catch (e) {
        callback(imageUrl); // canvas tainted / security error
      }
    };

    img.onerror = function () { callback(imageUrl); };
    img.src = proxyUrl;
  }

  // Draws a rounded white "brand name" pill in the top-left corner.
  function drawBrandBadge(ctx, w, name) {
    var pad = Math.round(w * 0.03);
    var fontSize = Math.max(18, Math.round(w / 26));
    ctx.font = '600 ' + fontSize + 'px Arial, sans-serif';
    var text = String(name);
    var padX = fontSize * 0.7;
    var padY = fontSize * 0.5;
    var boxW = ctx.measureText(text).width + padX * 2;
    var boxH = fontSize + padY * 2;
    var x = pad;
    var y = pad;
    var r = boxH / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = Math.round(fontSize * 0.4);
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    roundRectPath(ctx, x, y, boxW, boxH, r);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#111827';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX, y + boxH / 2 + 1);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Returns a Blob for the generated image (data URL → decode, raw URL → proxy fetch).
  function getShareBlob(backendUrl, urlOrData, cb) {
    if (urlOrData.indexOf('data:') === 0) {
      try { cb(dataURLToBlob(urlOrData)); } catch (e) { cb(null); }
      return;
    }
    fetch(backendUrl + '/api/shopify/tryon/proxy?url=' + encodeURIComponent(urlOrData))
      .then(function (r) { return r.blob(); })
      .then(function (b) { cb(b); })
      .catch(function () { cb(null); });
  }

  function dataURLToBlob(dataUrl) {
    var parts = dataUrl.split(',');
    var mime = parts[0].match(/:(.*?);/)[1];
    var bin = atob(parts[1]);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  // Desktop / no-file-share fallback: show social buttons that share the store link.
  function openShareFallback(menu, pageUrl, text, imageUrl) {
    if (!menu) return;
    var enc = encodeURIComponent;
    var pinMedia = (imageUrl && imageUrl.indexOf('data:') !== 0) ? ('&media=' + enc(imageUrl)) : '';
    var links = [
      { label: 'Facebook', url: 'https://www.facebook.com/sharer/sharer.php?u=' + enc(pageUrl) },
      { label: 'X', url: 'https://twitter.com/intent/tweet?text=' + enc(text) + '&url=' + enc(pageUrl) },
      { label: 'WhatsApp', url: 'https://wa.me/?text=' + enc(text + ' ' + pageUrl) },
      { label: 'Pinterest', url: 'https://pinterest.com/pin/create/button/?url=' + enc(pageUrl) + '&description=' + enc(text) + pinMedia }
    ];

    menu.innerHTML = '';
    var hint = document.createElement('p');
    hint.className = 'hijab-tryon-share-hint';
    hint.textContent = 'Download the photo above to post it, or share your store:';
    menu.appendChild(hint);

    var row = document.createElement('div');
    row.className = 'hijab-tryon-share-row';
    links.forEach(function (l) {
      var b = document.createElement('button');
      b.className = 'hijab-tryon-share-net';
      b.textContent = l.label;
      b.addEventListener('click', function () { window.open(l.url, '_blank', 'noopener'); });
      row.appendChild(b);
    });
    menu.appendChild(row);
    menu.style.display = 'block';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
