const http = require("http");

// 1. Dữ liệu mẫu khớp với giao diện mới (có thêm category)
let books = [
  { id: 1, title: "Đắc nhân tâm", author: "Dale Carnegie", category: "Tâm lý - Kỹ năng", price: 1500 },
  { id: 2, title: "Tắt đèn", author: "Ngô Tất Tố", category: "Văn học Việt Nam", price: 800 },
  { id: 3, title: "Dế Mèn phiêu lưu ký", author: "Tô Hoài", category: "Văn học thiếu nhi", price: 1200 },
  { id: 4, title: "Hoàng tử bé", author: "Antoine de Saint-Exupéry", category: "Văn học nước ngoài", price: 2000 }
];
let nextId = 5;

// 2. Hàm gửi phản hồi JSON về Frontend
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    "Content-Type": "application/json; charset=UTF-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  res.end(JSON.stringify(data));
}

// 3. Hàm đọc dữ liệu JSON từ Frontend gửi lên (POST, PUT)
function readBody(req, callback) {
  let body = "";
  req.on("data", function (chunk) {
    body += chunk.toString();
  });
  req.on("end", function () {
    try {
      const jsonData = JSON.parse(body);
      callback(null, jsonData);
    } catch (err) {
      callback(err, null);
    }
  });
}

// 4. Tạo server và xử lý từng request
const server = http.createServer(function (req, res) {
  const method = req.method;
  const url = req.url;

  // Cho phép trình duyệt kiểm tra kết nối trước khi gửi dữ liệu (CORS)
  if (method === "OPTIONS") {
    return sendJson(res, 200, {});
  }

  // Trường hợp A: Đường dẫn /api/books
  if (url === "/api/books") {
    if (method === "GET") {
      return sendJson(res, 200, books);
    }

    if (method === "POST") {
      return readBody(req, function (err, data) {
        if (err || !data.title || !data.author || !data.category || data.price === undefined) {
          return sendJson(res, 400, { error: "Dữ liệu không hợp lệ" });
        }
        const newBook = {
          id: nextId++,
          title: data.title,
          author: data.author,
          category: data.category,
          price: Number(data.price)
        };
        books.push(newBook);
        return sendJson(res, 201, newBook);
      });
    }

    return sendJson(res, 405, { error: "Method không được hỗ trợ" });
  }

  // Trường hợp B: Đường dẫn /api/books/{id}
  if (url.startsWith("/api/books/")) {
    const id = Number(url.split("/")[3]);
    let foundIndex = -1;

    for (let i = 0; i < books.length; i++) {
      if (books[i].id === id) {
        foundIndex = i;
        break;
      }
    }

    if (foundIndex === -1) {
      return sendJson(res, 404, { error: "Không tìm thấy sách" });
    }

    if (method === "GET") {
      return sendJson(res, 200, books[foundIndex]);
    }

    if (method === "PUT") {
      return readBody(req, function (err, data) {
        if (err || !data.title || !data.author || !data.category || data.price === undefined) {
          return sendJson(res, 400, { error: "Dữ liệu không hợp lệ" });
        }
        books[foundIndex].title = data.title;
        books[foundIndex].author = data.author;
        books[foundIndex].category = data.category;
        books[foundIndex].price = Number(data.price);
        return sendJson(res, 200, books[foundIndex]);
      });
    }

    if (method === "DELETE") {
      books.splice(foundIndex, 1);
      return sendJson(res, 200, { message: "Xóa sách thành công" });
    }

    return sendJson(res, 405, { error: "Method không được hỗ trợ" });
  }

  // Không khớp đường dẫn nào
  return sendJson(res, 404, { error: "Endpoint không tồn tại" });
});

// 5. Chạy server ở port 3000
server.listen(3000, function () {
  console.log("JS Server đang chạy tại http://localhost:3000");
});