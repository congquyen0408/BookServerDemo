const serverSelectEl = document.getElementById("server-select");
const reloadBtnEl = document.getElementById("btn-reload");
const bookFormEl = document.getElementById("book-form");
const titleInputEl = document.getElementById("title");
const authorInputEl = document.getElementById("author");
const categoryInputEl = document.getElementById("category");
const priceInputEl = document.getElementById("price");
const submitBtnEl = document.getElementById("btn-submit");
const cancelBtnEl = document.getElementById("btn-cancel");
const tableBodyEl = document.getElementById("book-table-body");
const statusMsgEl = document.getElementById("status-msg");

// Lưu ID sách đang sửa (nếu bằng null nghĩa là đang ở chế độ Thêm mới)
let editingBookId = null;

function getBaseUrl() {
  return serverSelectEl.value;
}

function setStatus(text, isError = false) {
  statusMsgEl.textContent = text;
  statusMsgEl.style.color = isError ? "#ff8a80" : "#a5d6a7";
}

function formatYen(amount) {
  return "¥" + Number(amount).toLocaleString("en-US");
}

function resetForm() {
  editingBookId = null;
  bookFormEl.reset();
  submitBtnEl.textContent = "+ Thêm sách";
  submitBtnEl.className = "btn-green";
  cancelBtnEl.style.display = "none";
}

// 1. GET /api/books: Lấy danh sách sách và vẽ lên bảng
async function fetchBooks() {
  const url = getBaseUrl() + "/api/books";
  try {
    const res = await fetch(url);
    const data = await res.json();

    if (!res.ok) {
      setStatus(`Lỗi ${res.status}: ${data.error || "Không tải được danh sách"}`, true);
      return;
    }

    renderTable(data);
    setStatus(`GET /api/books -> ${res.status} OK (${getBaseUrl()})`);
  } catch (err) {
    tableBodyEl.innerHTML = "";
    setStatus(`Không kết nối được tới ${getBaseUrl()}. Hãy kiểm tra server đã bật chưa.`, true);
  }
}

function renderTable(books) {
  tableBodyEl.innerHTML = "";

  for (let i = 0; i < books.length; i++) {
    const book = books[i];
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${book.id}</td>
      <td>${book.title}</td>
      <td>${book.author}</td>
      <td>${book.category}</td>
      <td>${formatYen(book.price)}</td>
      <td>
        <button class="btn-blue" type="button" onclick="startEdit(${book.id})">Sửa</button>
        <button class="btn-red" type="button" onclick="deleteBook(${book.id})">Xóa</button>
      </td>
    `;

    tableBodyEl.appendChild(tr);
  }
}

// 2. GET /api/books/{id}: Lấy chi tiết sách để đưa lên form sửa
async function startEdit(id) {
  const url = getBaseUrl() + "/api/books/" + id;
  try {
    const res = await fetch(url);
    const book = await res.json();

    if (!res.ok) {
      setStatus(`Lỗi ${res.status}: ${book.error || "Không tìm thấy sách"}`, true);
      return;
    }

    editingBookId = book.id;
    titleInputEl.value = book.title;
    authorInputEl.value = book.author;
    categoryInputEl.value = book.category;
    priceInputEl.value = book.price;

    submitBtnEl.textContent = "Lưu cập nhật";
    submitBtnEl.className = "btn-blue";
    cancelBtnEl.style.display = "inline-block";
    setStatus(`Đang sửa sách ID #${book.id} (${res.status} OK)`);
  } catch (err) {
    setStatus("Lỗi khi lấy thông tin sách để sửa.", true);
  }
}

// 3. POST /api/books hoặc PUT /api/books/{id}
bookFormEl.addEventListener("submit", async function (e) {
  e.preventDefault();

  const payload = {
    title: titleInputEl.value.trim(),
    author: authorInputEl.value.trim(),
    category: categoryInputEl.value.trim(),
    price: Number(priceInputEl.value)
  };

  const isEditing = editingBookId !== null;
  const url = isEditing
    ? getBaseUrl() + "/api/books/" + editingBookId
    : getBaseUrl() + "/api/books";
  const method = isEditing ? "PUT" : "POST";

  try {
    const res = await fetch(url, {
      method: method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if (!res.ok) {
      setStatus(`Lỗi ${res.status}: ${data.error || "Thao tác thất bại"}`, true);
      return;
    }

    resetForm();
    await fetchBooks();
    setStatus(`${method} ${url.replace(getBaseUrl(), "")} -> ${res.status}`);
  } catch (err) {
    setStatus("Lỗi khi gửi dữ liệu lên Server.", true);
  }
});

// 4. DELETE /api/books/{id}
async function deleteBook(id) {
  const url = getBaseUrl() + "/api/books/" + id;
  try {
    const res = await fetch(url, {
      method: "DELETE"
    });
    const data = await res.json();

    if (!res.ok) {
      setStatus(`Lỗi ${res.status}: ${data.error || "Xóa thất bại"}`, true);
      return;
    }

    if (editingBookId === id) {
      resetForm();
    }
    await fetchBooks();
    setStatus(`DELETE /api/books/${id} -> ${res.status} OK`);
  } catch (err) {
    setStatus("Lỗi khi xóa sách.", true);
  }
}

cancelBtnEl.addEventListener("click", resetForm);
reloadBtnEl.addEventListener("click", fetchBooks);
serverSelectEl.addEventListener("change", function () {
  resetForm();
  fetchBooks();
});

// Tự động tải danh sách khi mở trang
fetchBooks();