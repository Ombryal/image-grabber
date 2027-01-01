const elements = {
  scanForm: document.getElementById("scan-form"),
  pageUrl: document.getElementById("page-url"),
  scanButton: document.getElementById("scan-button"),
  scanButtonText: document.getElementById("scan-button-text"),
  scanSpinner: document.getElementById("scan-spinner"),

  errorMessage: document.getElementById("error-message"),

  resultsSection: document.getElementById("results-section"),
  welcomeSection: document.getElementById("welcome-section"),

  totalCount: document.getElementById("total-count"),
  visibleCount: document.getElementById("visible-count"),
  selectedCount: document.getElementById("selected-count"),

  formatFilter: document.getElementById("format-filter"),
  minWidth: document.getElementById("min-width"),
  imageSearch: document.getElementById("image-search"),

  imageGrid: document.getElementById("image-grid"),
  emptyResults: document.getElementById("empty-results"),

  selectAllButton: document.getElementById("select-all-button"),
  clearSelectionButton: document.getElementById("clear-selection-button"),

  downloadButton: document.getElementById("download-button"),
  downloadSelectionCount: document.getElementById("download-selection-count")
};

const state = {
  images: [],
  selected: new Set(),
  scanning: false,
  downloading: false
};

function getExtension(url) {
  try {
    const pathname = new URL(url).pathname;
    const match = pathname.match(/\.([a-z0-9]{2,5})$/i);

    return match ? match[1].toLowerCase() : "unknown";
  } catch {
    return "unknown";
  }
}

function getFilename(url) {
  try {
    const pathname = new URL(url).pathname;
    const filename = pathname.split("/").filter(Boolean).pop();

    return filename
      ? decodeURIComponent(filename)
      : "image";
  } catch {
    return "image";
  }
}

function showError(message) {
  elements.errorMessage.textContent = message;
  elements.errorMessage.classList.remove("hidden");
}

function clearError() {
  elements.errorMessage.textContent = "";
  elements.errorMessage.classList.add("hidden");
}

function setScanning(value) {
  state.scanning = value;

  elements.scanButton.disabled = value;
  elements.scanSpinner.classList.toggle("hidden", !value);

  elements.scanButtonText.textContent = value
    ? "Scanning..."
    : "Scan website";
}

function updateSelectionUI() {
  const selectedCount = state.selected.size;

  elements.selectedCount.textContent = selectedCount;

  elements.downloadSelectionCount.textContent =
    `${selectedCount} selected`;

  elements.downloadButton.disabled =
    selectedCount === 0 || state.downloading;

  elements.downloadButton.textContent =
    state.downloading
      ? "Preparing download..."
      : "Download selected";
}

function updateVisibleCount() {
  const count = elements.imageGrid.children.length;

  elements.visibleCount.textContent = count;

  elements.emptyResults.classList.toggle(
    "hidden",
    count !== 0
  );
}

function getFilteredImages() {
  const format = elements.formatFilter.value;
  const search = elements.imageSearch.value.trim().toLowerCase();
  const minimumWidth = Number(elements.minWidth.value);

  return state.images.filter(image => {
    if (
      format !== "all" &&
      getExtension(image.url) !== format
    ) {
      return false;
    }

    if (
      search &&
      !image.url.toLowerCase().includes(search)
    ) {
      return false;
    }

    // Unknown dimensions remain visible until loaded.
    if (
      minimumWidth > 0 &&
      image.width !== undefined &&
      image.width < minimumWidth
    ) {
      return false;
    }

    return true;
  });
}

function createImageCard(image) {
  const card = document.createElement("article");
  card.className = "image-card";
  card.dataset.imageId = String(image.id);

  if (state.selected.has(image.id)) {
    card.classList.add("selected");
  }

  const preview = document.createElement("div");
  preview.className = "image-preview";

  const img = document.createElement("img");

  img.loading = "lazy";
  img.alt = getFilename(image.url);

  img.src =
    `/img?preview=1&url=${encodeURIComponent(image.url)}`;

  const checkbox = document.createElement("span");
  checkbox.className = "image-checkbox";

  preview.append(img, checkbox);

  const details = document.createElement("div");
  details.className = "image-details";

  const name = document.createElement("div");
  name.className = "image-name";
  name.textContent = getFilename(image.url);
  name.title = image.url;

  const meta = document.createElement("div");
  meta.className = "image-meta";

  const format = document.createElement("span");
  format.textContent = getExtension(image.url).toUpperCase();

  const dimensions = document.createElement("span");
  dimensions.textContent =
    image.width && image.height
      ? `${image.width} × ${image.height}`
      : "Dimensions unknown";

  meta.append(format, dimensions);

  const sources = document.createElement("div");
  sources.className = "image-sources";

  sources.textContent = Array.isArray(image.sources)
    ? image.sources.join(", ")
    : "Image";

  details.append(name, meta, sources);
  card.append(preview, details);

  img.addEventListener("load", () => {
    image.width = img.naturalWidth;
    image.height = img.naturalHeight;

    dimensions.textContent =
      `${image.width} × ${image.height}`;

    const minimumWidth = Number(elements.minWidth.value);

    if (
      minimumWidth > 0 &&
      image.width < minimumWidth
    ) {
      card.remove();

      updateVisibleCount();
    }

  }, { once: true });

  img.addEventListener("error", () => {
    img.remove();

    const placeholder = document.createElement("span");
    placeholder.className = "image-placeholder";
    placeholder.textContent = "Preview unavailable";

    preview.appendChild(placeholder);
  }, { once: true });

  card.addEventListener("click", () => {
    toggleSelection(image.id);
  });

  return card;
}

function renderImages() {
  const filtered = getFilteredImages();

  elements.imageGrid.replaceChildren();

  for (const image of filtered) {
    elements.imageGrid.appendChild(
      createImageCard(image)
    );
  }

  elements.totalCount.textContent = state.images.length;

  updateVisibleCount();
  updateSelectionUI();
}

function toggleSelection(id) {
  if (state.selected.has(id)) {
    state.selected.delete(id);
  } else {
    state.selected.add(id);
  }

  const card = elements.imageGrid.querySelector(
    `[data-image-id="${CSS.escape(String(id))}"]`
  );

  if (card) {
    card.classList.toggle(
      "selected",
      state.selected.has(id)
    );
  }

  updateSelectionUI();
}

function selectAllShown() {
  const visible = getFilteredImages();

  for (const image of visible) {
    state.selected.add(image.id);
  }

  renderImages();
}

function clearSelection() {
  state.selected.clear();
  renderImages();
}

async function scanWebsite(event) {
  event.preventDefault();

  if (state.scanning) return;

  clearError();

  const target = elements.pageUrl.value.trim();

  if (!target) {
    showError("Enter a website URL first.");
    return;
  }

  try {
    const parsed = new URL(target);

    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("Only HTTP and HTTPS URLs are supported.");
    }

  } catch (error) {
    showError(error.message || "Enter a valid website URL.");
    return;
  }

  setScanning(true);

  state.images = [];
  state.selected.clear();

  renderImages();

  try {
    const endpoint =
      `/api?url=${encodeURIComponent(target)}`;

    const response = await fetch(endpoint, {
      method: "GET",
      headers: {
        accept: "application/json"
      }
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "The website scan failed."
      );
    }

    if (!Array.isArray(data.images)) {
      throw new Error(
        "The server returned an invalid image list."
      );
    }

    state.images = data.images.map((image, index) => ({
      id: image.id ?? index + 1,
      url: image.url,
      sources: image.sources || [],
      width: undefined,
      height: undefined
    })).filter(image =>
      typeof image.url === "string" &&
      /^https?:\/\//i.test(image.url)
    );

    elements.resultsSection.classList.remove("hidden");
    elements.welcomeSection.classList.add("hidden");

    renderImages();

    if (state.images.length === 0) {
      showError(
        "No images were found. The website may require JavaScript rendering or additional site-specific extraction."
      );
    }

  } catch (error) {
    showError(
      error.message || "An unexpected error occurred."
    );

  } finally {
    setScanning(false);
  }
}

async function downloadSelected() {
  if (
    state.downloading ||
    state.selected.size === 0
  ) {
    return;
  }

  if (!window.fflate) {
    showError(
      "The ZIP library could not be loaded. Check your connection and refresh the page."
    );

    return;
  }

  state.downloading = true;

  updateSelectionUI();
  clearError();

  try {
    const selectedImages = state.images.filter(image =>
      state.selected.has(image.id)
    );

    const files = {};
    const usedNames = new Set();

    for (
      let index = 0;
      index < selectedImages.length;
      index++
    ) {
      const image = selectedImages[index];

      const response = await fetch(
        `/img?url=${encodeURIComponent(image.url)}`
      );

      if (!response.ok) {
        console.warn(
          "Skipping failed image:",
          image.url
        );

        continue;
      }

      const buffer = await response.arrayBuffer();

      const extension = getExtension(image.url);

      const baseName = getFilename(image.url)
        .replace(/\.[^.]+$/, "")
        .replace(/[^\w.-]/g, "_")
        .slice(0, 100) || "image";

      const safeExtension =
        extension === "unknown" ? "jpg" : extension;

      let filename =
        `${String(index + 1).padStart(4, "0")}_${baseName}.${safeExtension}`;

      let suffix = 1;

      while (usedNames.has(filename)) {
        filename =
          `${String(index + 1).padStart(4, "0")}_${baseName}_${suffix++}.${safeExtension}`;
      }

      usedNames.add(filename);

      files[filename] = new Uint8Array(buffer);
    }

    const fileCount = Object.keys(files).length;

    if (fileCount === 0) {
      throw new Error(
        "None of the selected images could be downloaded."
      );
    }

    const zipped = window.fflate.zipSync(files, {
      level: 1
    });

    const blob = new Blob(
      [zipped],
      { type: "application/zip" }
    );

    const objectUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = objectUrl;
    link.download = "image-grabber-download.zip";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 30000);

    if (fileCount < selectedImages.length) {
      showError(
        `Downloaded ${fileCount} of ${selectedImages.length} selected images. Some images could not be retrieved.`
      );
    }

  } catch (error) {
    showError(
      error.message || "Could not create the ZIP archive."
    );

  } finally {
    state.downloading = false;
    updateSelectionUI();
  }
}

elements.scanForm.addEventListener(
  "submit",
  scanWebsite
);

elements.formatFilter.addEventListener(
  "change",
  renderImages
);

elements.minWidth.addEventListener(
  "change",
  renderImages
);

elements.imageSearch.addEventListener(
  "input",
  renderImages
);

elements.selectAllButton.addEventListener(
  "click",
  selectAllShown
);

elements.clearSelectionButton.addEventListener(
  "click",
  clearSelection
);

elements.downloadButton.addEventListener(
  "click",
  downloadSelected
);

updateSelectionUI();
