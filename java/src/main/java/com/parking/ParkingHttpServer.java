package com.parking;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class ParkingHttpServer {
    private final ParkingService service = new ParkingService();

    public void start(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.createContext("/health", this::handleHealth);
        server.createContext("/api/parking/entry", this::handleEntry);
        server.createContext("/api/parking/exit", this::handleExit);
        server.createContext("/api/parking/search", this::handleSearch);
        server.createContext("/api/parking/active", this::handleActive);
        server.createContext("/api/parking/dashboard", this::handleDashboard);
        server.createContext("/api/parking/recent", this::handleRecent);
        server.createContext("/api/parking/occupancy", this::handleOccupancy);
        server.createContext("/api/parking/all-vehicles", this::handleAllVehicles);
        server.createContext("/api/parking/zones", this::handleZones);
        server.createContext("/api/parking/revenue-weekly", this::handleRevenueWeekly);
        server.createContext("/api/parking/revenue-by-type", this::handleRevenueByType);
        server.createContext("/api/parking/payment-methods", this::handlePaymentMethods);
        server.createContext("/api/parking/report-metrics", this::handleReportMetrics);
        server.createContext("/api/parking/slots-status", this::handleSlotsStatus);
        server.createContext("/api/auth/login", this::handleLogin);
        server.createContext("/api/auth/register", this::handleRegister);
        server.setExecutor(null);
        server.start();
        System.out.println("Parking server listening on http://localhost:" + port);
    }

    private void handleHealth(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        sendJson(exchange, 200, Map.of("status", "ok"));
    }

    private void handleEntry(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        if (!"POST".equals(exchange.getRequestMethod())) {
            sendJson(exchange, 405, Map.of("error", "Method not allowed"));
            return;
        }

        Map<String, Object> payload = readJson(exchange);
        String plate = (String) payload.getOrDefault("plate", "");
        String vehicleType = String.valueOf(payload.getOrDefault("vehicleType", "CAR")).toUpperCase();
        String slot = (String) payload.getOrDefault("slot", "A-01");

        try {
            ParkingTicket ticket = service.issueTicket(plate, VehicleType.valueOf(vehicleType), slot);
            sendJson(exchange, 200, Map.of(
                    "ticket", Map.of(
                            "id", ticket.getId(),
                            "plate", ticket.getPlate(),
                            "vehicleType", ticket.getVehicleType().name(),
                            "slot", ticket.getSlot(),
                            "entryTime", ticket.getEntryTime().toString(),
                            "hourlyRate", ticket.getHourlyRate()
                    )));
        } catch (IllegalArgumentException ex) {
            sendJson(exchange, 400, Map.of("error", ex.getMessage()));
        }
    }

    private void handleExit(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        if (!"POST".equals(exchange.getRequestMethod())) {
            sendJson(exchange, 405, Map.of("error", "Method not allowed"));
            return;
        }

        Map<String, Object> payload = readJson(exchange);
        String ticketId = String.valueOf(payload.getOrDefault("ticketId", ""));
        try {
            ParkingService.TicketReceipt receipt = service.checkout(ticketId);
            sendJson(exchange, 200, Map.of(
                    "receipt", Map.of(
                            "ticketId", receipt.ticket().getId(),
                            "plate", receipt.ticket().getPlate(),
                            "fee", receipt.fee(),
                            "exitTime", receipt.exitTime().toString()
                    )));
        } catch (IllegalArgumentException ex) {
            sendJson(exchange, 400, Map.of("error", ex.getMessage()));
        }
    }

    private void handleSearch(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        if (!"GET".equals(exchange.getRequestMethod())) {
            sendJson(exchange, 405, Map.of("error", "Method not allowed"));
            return;
        }

        String query = exchange.getRequestURI().getRawQuery();
        String plate = null;
        if (query != null && !query.isBlank()) {
            for (String param : query.split("&")) {
                String[] parts = param.split("=", 2);
                if (parts.length == 2 && "plate".equals(parts[0])) {
                    plate = URLDecoder.decode(parts[1], StandardCharsets.UTF_8);
                    break;
                }
            }
        }

        if (plate == null || plate.isBlank()) {
            sendJson(exchange, 400, Map.of("error", "Missing plate query"));
            return;
        }

        Optional<ParkingTicket> ticket = service.findActiveByPlate(plate.trim().toUpperCase());
        if (ticket.isPresent()) {
            sendJson(exchange, 200, Map.of("found", true, "ticket", Map.of(
                    "id", ticket.get().getId(),
                    "plate", ticket.get().getPlate(),
                    "vehicleType", ticket.get().getVehicleType().name(),
                    "slot", ticket.get().getSlot(),
                    "entryTime", ticket.get().getEntryTime().toString(),
                    "hourlyRate", ticket.get().getHourlyRate()
            )));
        } else {
            sendJson(exchange, 200, Map.of("found", false));
        }
    }

    private void handleActive(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("tickets", service.getActiveTickets()));
    }

    private void handleDashboard(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, service.getDashboardSummary(240));
    }

    private void handleRecent(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("vehicles", service.getRecentVehicles()));
    }

    private void handleOccupancy(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, service.getOccupancyData());
    }

    private void handleAllVehicles(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("vehicles", service.getAllVehicles()));
    }

    private void handleZones(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("zones", service.getZones()));
    }

    private void handleRevenueWeekly(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("revenueByDay", service.getRevenueWeekly()));
    }

    private void handleRevenueByType(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("revenueByType", service.getRevenueByType()));
    }

    private void handlePaymentMethods(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("paymentMethods", service.getPaymentMethods()));
    }

    private void handleReportMetrics(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("metrics", service.getReportMetrics()));
    }

    private void handleSlotsStatus(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        sendJson(exchange, 200, Map.of("slots", service.getSlotsStatus()));
    }

    private void handleLogin(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        if (!"POST".equals(exchange.getRequestMethod())) {
            sendJson(exchange, 405, Map.of("error", "Method not allowed"));
            return;
        }

        Map<String, Object> payload = readJson(exchange);
        String username = String.valueOf(payload.getOrDefault("username", ""));
        String password = String.valueOf(payload.getOrDefault("password", ""));
        Optional<Map<String, Object>> user = service.authenticate(username, password);
        if (user.isPresent()) {
            sendJson(exchange, 200, Map.of(
                    "ok", true,
                    "user", Map.of(
                            "username", user.get().get("username"),
                            "fullName", user.get().get("fullName")
                    )));
        } else {
            sendJson(exchange, 401, Map.of("error", "Invalid credentials"));
        }
    }

    private void handleRegister(HttpExchange exchange) throws IOException {
        addCorsHeaders(exchange);
        if (handlePreflight(exchange)) return;
        if (!"POST".equals(exchange.getRequestMethod())) {
            sendJson(exchange, 405, Map.of("error", "Method not allowed"));
            return;
        }

        Map<String, Object> payload = readJson(exchange);
        String username = String.valueOf(payload.getOrDefault("username", ""));
        String password = String.valueOf(payload.getOrDefault("password", ""));
        String fullName = String.valueOf(payload.getOrDefault("fullName", username));
        Optional<Map<String, Object>> user = service.registerUser(username, password, fullName);
        if (user.isPresent()) {
            sendJson(exchange, 200, Map.of(
                    "ok", true,
                    "user", Map.of(
                            "username", user.get().get("username"),
                            "fullName", user.get().get("fullName")
                    )));
        } else {
            sendJson(exchange, 400, Map.of("error", "Username already exists or is invalid"));
        }
    }

    private boolean handlePreflight(HttpExchange exchange) throws IOException {
        if ("OPTIONS".equals(exchange.getRequestMethod())) {
            exchange.sendResponseHeaders(204, -1);
            return true;
        }
        return false;
    }

    private Map<String, Object> readJson(HttpExchange exchange) throws IOException {
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        if (body.isBlank()) {
            return new HashMap<>();
        }
        return parseSimpleJson(body);
    }

    private Map<String, Object> parseSimpleJson(String body) {
        Map<String, Object> result = new HashMap<>();
        // Strip surrounding braces
        String inner = body.trim();
        if (inner.startsWith("{")) inner = inner.substring(1);
        if (inner.endsWith("}")) inner = inner.substring(0, inner.length() - 1);
        inner = inner.trim();
        if (inner.isBlank()) return result;

        // Split top-level key:value pairs (comma-separated, but not inside quoted strings)
        List<String> pairs = new ArrayList<>();
        int depth = 0;
        boolean inStr = false;
        StringBuilder current = new StringBuilder();
        for (int i = 0; i < inner.length(); i++) {
            char ch = inner.charAt(i);
            if (ch == '"' && (i == 0 || inner.charAt(i - 1) != '\\')) {
                inStr = !inStr;
            }
            if (!inStr && ch == ',') {
                pairs.add(current.toString().trim());
                current = new StringBuilder();
            } else {
                current.append(ch);
            }
        }
        String last = current.toString().trim();
        if (!last.isEmpty()) pairs.add(last);

        for (String pair : pairs) {
            int colonIdx = -1;
            inStr = false;
            for (int i = 0; i < pair.length(); i++) {
                char ch = pair.charAt(i);
                if (ch == '"' && (i == 0 || pair.charAt(i - 1) != '\\')) {
                    inStr = !inStr;
                }
                if (!inStr && ch == ':') {
                    colonIdx = i;
                    break;
                }
            }
            if (colonIdx > 0) {
                String key = pair.substring(0, colonIdx).trim().replace("\"", "");
                String value = pair.substring(colonIdx + 1).trim().replace("\"", "");
                result.put(key, value);
            }
        }
        return result;
    }

    private void addCorsHeaders(HttpExchange exchange) {
        exchange.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().add("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");
    }

    private void sendJson(HttpExchange exchange, int status, Object payload) throws IOException {
        byte[] response = payloadToJson(payload).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json");
        exchange.sendResponseHeaders(status, response.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(response);
        }
    }

    private String payloadToJson(Object payload) {
        if (payload instanceof Map<?, ?> map) {
            StringBuilder sb = new StringBuilder("{");
            boolean first = true;
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                if (!first) {
                    sb.append(",");
                }
                first = false;
                sb.append("\"").append(entry.getKey()).append("\":").append(payloadToJson(entry.getValue()));
            }
            return sb.append("}").toString();
        }
        if (payload instanceof String text) {
            return "\"" + text.replace("\\", "\\\\").replace("\"", "\\\"") + "\"";
        }
        if (payload instanceof Number || payload instanceof Boolean) {
            return String.valueOf(payload);
        }
        if (payload instanceof Iterable<?> iterable) {
            StringBuilder sb = new StringBuilder("[");
            boolean first = true;
            for (Object item : iterable) {
                if (!first) {
                    sb.append(",");
                }
                first = false;
                sb.append(payloadToJson(item));
            }
            return sb.append("]").toString();
        }
        return "null";
    }

    public static void main(String[] args) throws IOException {
        new ParkingHttpServer().start(8080);
    }
}
