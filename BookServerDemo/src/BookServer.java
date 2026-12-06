import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

public class BookServer {

    // 1. Lớp đối tượng Book
    static class Book {
        int id;
        String title;
        String author;
        String category;
        int price;

        Book(int id, String title, String author, String category, int price) {
            this.id = id;
            this.title = title;
            this.author = author;
            this.category = category;
            this.price = price;
        }

        // Chuyển object thành chuỗi JSON
        String toJson() {
            return "{\"id\":" + id
                    + ",\"title\":\"" + title + "\""
                    + ",\"author\":\"" + author + "\""
                    + ",\"category\":\"" + category + "\""
                    + ",\"price\":" + price + "}";
        }
    }

    static List<Book> books = new ArrayList<>();
    static int nextId = 5;

    public static void main(String[] args) throws IOException {
        // 2. Dữ liệu mẫu khớp với giao diện
        books.add(new Book(1, "Đắc nhân tâm", "Dale Carnegie", "Tâm lý - Kỹ năng", 1500));
        books.add(new Book(2, "Tắt đèn", "Ngô Tất Tố", "Văn học Việt Nam", 800));
        books.add(new Book(3, "Dế Mèn phiêu lưu ký", "Tô Hoài", "Văn học thiếu nhi", 1200));
        books.add(new Book(4, "Hoàng tử bé", "Antoine de Saint-Exupéry", "Văn học nước ngoài", 2000));

        // 3. Khởi tạo server tại port 8080
        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);
        server.createContext("/api/books", new BookHandler());
        server.start();
        System.out.println("Java Server đang chạy tại http://localhost:8080");
    }

    // 4. Bộ xử lý mọi request gửi vào /api/books
    static class BookHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            // Cấu hình CORS cho Frontend
            exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
            exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
            exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type");

            String method = exchange.getRequestMethod();
            String path = exchange.getRequestURI().getPath();

            if (method.equals("OPTIONS")) {
                sendJson(exchange, 200, "{}");
                return;
            }

            // Trường hợp A: /api/books
            if (path.equals("/api/books")) {
                if (method.equals("GET")) {
                    String jsonList = "[";
                    for (int i = 0; i < books.size(); i++) {
                        jsonList += books.get(i).toJson();
                        if (i < books.size() - 1) {
                            jsonList += ",";
                        }
                    }
                    jsonList += "]";
                    sendJson(exchange, 200, jsonList);
                    return;
                }

                if (method.equals("POST")) {
                    String body = readBody(exchange);
                    String title = getJsonValue(body, "title");
                    String author = getJsonValue(body, "author");
                    String category = getJsonValue(body, "category");
                    String priceStr = getJsonValue(body, "price");

                    if (title.isEmpty() || author.isEmpty() || category.isEmpty() || priceStr.isEmpty()) {
                        sendJson(exchange, 400, "{\"error\":\"Dữ liệu không hợp lệ\"}");
                        return;
                    }

                    Book newBook = new Book(nextId++, title, author, category, Integer.parseInt(priceStr));
                    books.add(newBook);
                    sendJson(exchange, 201, newBook.toJson());
                    return;
                }

                sendJson(exchange, 405, "{\"error\":\"Method không được hỗ trợ\"}");
                return;
            }

            // Trường hợp B: /api/books/{id}
            if (path.startsWith("/api/books/")) {
                String idStr = path.substring("/api/books/".length());
                int id;
                try {
                    id = Integer.parseInt(idStr);
                } catch (NumberFormatException e) {
                    sendJson(exchange, 400, "{\"error\":\"ID phải là số\"}");
                    return;
                }

                int foundIndex = -1;
                for (int i = 0; i < books.size(); i++) {
                    if (books.get(i).id == id) {
                        foundIndex = i;
                        break;
                    }
                }

                if (foundIndex == -1) {
                    sendJson(exchange, 404, "{\"error\":\"Không tìm thấy sách\"}");
                    return;
                }

                if (method.equals("GET")) {
                    sendJson(exchange, 200, books.get(foundIndex).toJson());
                    return;
                }

                if (method.equals("PUT")) {
                    String body = readBody(exchange);
                    String title = getJsonValue(body, "title");
                    String author = getJsonValue(body, "author");
                    String category = getJsonValue(body, "category");
                    String priceStr = getJsonValue(body, "price");

                    if (title.isEmpty() || author.isEmpty() || category.isEmpty() || priceStr.isEmpty()) {
                        sendJson(exchange, 400, "{\"error\":\"Dữ liệu không hợp lệ\"}");
                        return;
                    }

                    Book b = books.get(foundIndex);
                    b.title = title;
                    b.author = author;
                    b.category = category;
                    b.price = Integer.parseInt(priceStr);
                    sendJson(exchange, 200, b.toJson());
                    return;
                }

                if (method.equals("DELETE")) {
                    books.remove(foundIndex);
                    sendJson(exchange, 200, "{\"message\":\"Xóa sách thành công\"}");
                    return;
                }

                sendJson(exchange, 405, "{\"error\":\"Method không được hỗ trợ\"}");
                return;
            }

            sendJson(exchange, 404, "{\"error\":\"Endpoint không tồn tại\"}");
        }
    }

    // Hàm đọc chuỗi JSON gửi lên
    static String readBody(HttpExchange exchange) throws IOException {
        InputStream is = exchange.getRequestBody();
        byte[] bytes = is.readAllBytes();
        return new String(bytes, StandardCharsets.UTF_8);
    }

    // Hàm tách giá trị theo tên trường (key) từ chuỗi JSON đơn giản
    static String getJsonValue(String json, String key) {
        String search = "\"" + key + "\":";
        int start = json.indexOf(search);
        if (start == -1) return "";
        start += search.length();

        // Bỏ qua khoảng trắng nếu có
        while (start < json.length() && json.charAt(start) == ' ') {
            start++;
        }

        // Nếu giá trị là chuỗi (bắt đầu bằng dấu ")
        if (start < json.length() && json.charAt(start) == '"') {
            int end = json.indexOf('"', start + 1);
            if (end == -1) return "";
            return json.substring(start + 1, end);
        }

        // Nếu giá trị là số
        int end = start;
        while (end < json.length() && json.charAt(end) != ',' && json.charAt(end) != '}') {
            end++;
        }
        return json.substring(start, end).trim();
    }

    // Hàm trả dữ liệu JSON về Frontend
    static void sendJson(HttpExchange exchange, int statusCode, String json) throws IOException {
        byte[] responseBytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(statusCode, responseBytes.length);
        OutputStream os = exchange.getResponseBody();
        os.write(responseBytes);
        os.close();
    }
}