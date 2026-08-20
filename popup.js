const findInput = document.getElementById("find");
const replaceInput = document.getElementById("replace");
const swapBtn = document.getElementById("swap");
const replaceBtn = document.getElementById("replaceBtn");
const statusEl = document.getElementById("status");

function setStatus(text, className) {
  statusEl.textContent = text;
  statusEl.className = className || "";
}

function loadSavedValues() {
  chrome.storage.local.get(["findValue", "replaceValue"], (data) => {
    if (data.findValue !== undefined) findInput.value = data.findValue;
    if (data.replaceValue !== undefined) replaceInput.value = data.replaceValue;
  });
}

let saveTimeout;
function saveValues() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    chrome.storage.local.set({
      findValue: findInput.value,
      replaceValue: replaceInput.value,
    });
  }, 300);
}

findInput.addEventListener("input", saveValues);
replaceInput.addEventListener("input", saveValues);

swapBtn.addEventListener("click", () => {
  const tmp = findInput.value;
  findInput.value = replaceInput.value;
  replaceInput.value = tmp;
  saveValues();
});

function getAllBookmarks(nodes) {
  let bookmarks = [];
  for (const node of nodes) {
    if (node.url) {
      bookmarks.push(node);
    }
    if (node.children) {
      bookmarks = bookmarks.concat(getAllBookmarks(node.children));
    }
  }
  return bookmarks;
}

replaceBtn.addEventListener("click", async () => {
  const find = findInput.value;
  const replace = replaceInput.value;

  if (!find) {
    setStatus("Enter text to find.", "status-error");
    return;
  }

  if (find === replace) {
    setStatus("Find and Replace are identical.", "status-info");
    return;
  }

  const tree = await chrome.bookmarks.getTree();
  const allBookmarks = getAllBookmarks(tree);

  const matches = allBookmarks.filter((b) => b.url.includes(find));

  if (matches.length === 0) {
    setStatus("No matching bookmarks found.", "status-info");
    return;
  }

  const confirmed = confirm(
    `Found ${matches.length} bookmark(s) containing "${find}".\n\nProceed with replacement?`
  );

  if (!confirmed) {
    setStatus("Cancelled.", "status-info");
    return;
  }

  let updated = 0;
  for (const bm of matches) {
    const newUrl = bm.url.replaceAll(find, replace);
    if (newUrl !== bm.url) {
      await chrome.bookmarks.update(bm.id, { url: newUrl });
      updated++;
    }
  }

  setStatus(`Done. ${updated} bookmark(s) updated.`, "status-success");
});

loadSavedValues();
