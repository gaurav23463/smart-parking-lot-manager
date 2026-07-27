package com.parking;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public class DatabaseStore implements AutoCloseable {
    private final Connection connection;

    public DatabaseStore() throws SQLException {
        String url = "jdbc:h2:file:./data/parking-db;AUTO_SERVER=TRUE;DB_CLOSE_DELAY=-1";
        this.connection = DriverManager.getConnection(url, "sa", "");
        initializeSchema();
    }

    private void initializeSchema() throws SQLException {
        try (Statement statement = connection.createStatement()) {
            statement.execute("""
                CREATE TABLE IF NOT EXISTS users (
                    id BIGINT AUTO_INCREMENT PRIMARY KEY,
                    username VARCHAR(100) UNIQUE NOT NULL,
                    password_hash VARCHAR(255) NOT NULL,
                    full_name VARCHAR(255)
                )
                """);
            statement.execute("""
                CREATE TABLE IF NOT EXISTS tickets (
                    id VARCHAR(50) PRIMARY KEY,
                    plate VARCHAR(50) NOT NULL,
                    vehicle_type VARCHAR(20) NOT NULL,
                    slot VARCHAR(20) NOT NULL,
                    entry_time TIMESTAMP NOT NULL,
                    hourly_rate DOUBLE NOT NULL,
                    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
                    exit_time TIMESTAMP,
                    fee DOUBLE
                )
                """);
            statement.execute("""
                MERGE INTO users(username, password_hash, full_name)
                KEY(username)
                VALUES ('admin', 'admin123', 'Administrator')
                """);
        }
    }

    public void insertTicket(ParkingTicket ticket) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("""
            INSERT INTO tickets(id, plate, vehicle_type, slot, entry_time, hourly_rate, status)
            VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')
            """)) {
            statement.setString(1, ticket.getId());
            statement.setString(2, ticket.getPlate());
            statement.setString(3, ticket.getVehicleType().name());
            statement.setString(4, ticket.getSlot());
            statement.setObject(5, ticket.getEntryTime());
            statement.setDouble(6, ticket.getHourlyRate());
            statement.executeUpdate();
        }
    }

    public Optional<ParkingTicket> findActiveByPlate(String plate) throws SQLException {
        String normalized = plate.trim().toUpperCase();
        try (PreparedStatement statement = connection.prepareStatement("""
            SELECT id, plate, vehicle_type, slot, entry_time, hourly_rate
            FROM tickets
            WHERE status = 'ACTIVE' AND UPPER(plate) = ?
            ORDER BY entry_time DESC
            LIMIT 1
            """)) {
            statement.setString(1, normalized);
            try (ResultSet resultSet = statement.executeQuery()) {
                if (!resultSet.next()) {
                    return Optional.empty();
                }
                return Optional.of(mapTicket(resultSet));
            }
        }
    }

    public Optional<ParkingTicket> findActiveById(String ticketId) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("""
            SELECT id, plate, vehicle_type, slot, entry_time, hourly_rate
            FROM tickets
            WHERE status = 'ACTIVE' AND id = ?
            LIMIT 1
            """)) {
            statement.setString(1, ticketId);
            try (ResultSet resultSet = statement.executeQuery()) {
                if (!resultSet.next()) {
                    return Optional.empty();
                }
                return Optional.of(mapTicket(resultSet));
            }
        }
    }

    public void checkout(String ticketId, LocalDateTime exitTime, double fee) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("""
            UPDATE tickets
            SET status = 'CHECKED_OUT', exit_time = ?, fee = ?
            WHERE id = ? AND status = 'ACTIVE'
            """)) {
            statement.setObject(1, exitTime);
            statement.setDouble(2, fee);
            statement.setString(3, ticketId);
            statement.executeUpdate();
        }
    }

    public List<Map<String, Object>> getActiveTickets() throws SQLException {
        List<Map<String, Object>> tickets = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement("""
            SELECT id, plate, vehicle_type, slot, entry_time, hourly_rate
            FROM tickets
            WHERE status = 'ACTIVE'
            ORDER BY entry_time DESC
            """)) {
            try (ResultSet resultSet = statement.executeQuery()) {
                while (resultSet.next()) {
                    tickets.add(mapTicketAsMap(resultSet));
                }
            }
        }
        return tickets;
    }

    public List<Map<String, Object>> getRecentVehicles() throws SQLException {
        List<Map<String, Object>> vehicles = new ArrayList<>();
        try (PreparedStatement statement = connection.prepareStatement("""
            SELECT id, plate, vehicle_type, slot, entry_time, status, COALESCE(fee, 0) AS amount
            FROM tickets
            ORDER BY entry_time DESC
            LIMIT 8
            """)) {
            try (ResultSet resultSet = statement.executeQuery()) {
                while (resultSet.next()) {
                    Map<String, Object> item = new HashMap<>();
                    item.put("id", resultSet.getString("id"));
                    item.put("plate", resultSet.getString("plate"));
                    item.put("vehicleType", resultSet.getString("vehicle_type"));
                    item.put("slot", resultSet.getString("slot"));
                    item.put("entryTime", resultSet.getTimestamp("entry_time").toLocalDateTime().toString());
                    item.put("status", resultSet.getString("status"));
                    item.put("amount", resultSet.getDouble("amount"));
                    vehicles.add(item);
                }
            }
        }
        return vehicles;
    }

    public Map<String, Object> getDashboardSummary(int totalSlots) throws SQLException {
        Map<String, Object> summary = new HashMap<>();
        try (PreparedStatement stmt = connection.prepareStatement("""
            SELECT
                COUNT(CASE WHEN status = 'ACTIVE' THEN 1 END) AS occupied,
                COALESCE(SUM(CASE WHEN status = 'CHECKED_OUT' AND exit_time >= CURRENT_DATE THEN fee ELSE 0 END), 0) AS revenue_today,
                COALESCE(AVG(CASE WHEN status = 'CHECKED_OUT' THEN fee END), 0) AS avg_ticket
            FROM tickets
            """)) {
            try (ResultSet resultSet = stmt.executeQuery()) {
                if (resultSet.next()) {
                    int occupied = resultSet.getInt("occupied");
                    double revenueToday = resultSet.getDouble("revenue_today");
                    double avgTicket = resultSet.getDouble("avg_ticket");
                    double avgRate = 40.0;

                    try (PreparedStatement rateStmt = connection.prepareStatement(
                        "SELECT COALESCE(AVG(hourly_rate), 40.0) AS r FROM tickets WHERE status = 'ACTIVE'")) {
                        try (ResultSet rs = rateStmt.executeQuery()) {
                            if (rs.next()) avgRate = rs.getDouble("r");
                        }
                    }

                    summary.put("totalSlots", totalSlots);
                    summary.put("occupied", occupied);
                    summary.put("available", Math.max(0, totalSlots - occupied));
                    summary.put("revenueToday", revenueToday);
                    summary.put("occupancyRate", totalSlots > 0 ? Math.round((occupied * 100.0) / totalSlots) : 0);
                    summary.put("avgTicket", avgTicket);
                    summary.put("outstanding", Math.round(occupied * avgRate));
                }
            }
        }
        return summary;
    }

    public Optional<Map<String, Object>> authenticate(String username, String password) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement("""
            SELECT username, full_name
            FROM users
            WHERE username = ? AND password_hash = ?
            """)) {
            statement.setString(1, username);
            statement.setString(2, password);
            try (ResultSet resultSet = statement.executeQuery()) {
                if (!resultSet.next()) {
                    return Optional.empty();
                }
                Map<String, Object> user = new HashMap<>();
                user.put("username", resultSet.getString("username"));
                user.put("fullName", resultSet.getString("full_name"));
                return Optional.of(user);
            }
        }
    }

    public Optional<Map<String, Object>> registerUser(String username, String password, String fullName) throws SQLException {
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            return Optional.empty();
        }
        try (PreparedStatement statement = connection.prepareStatement("""
            INSERT INTO users(username, password_hash, full_name)
            VALUES (?, ?, ?)
            """)) {
            statement.setString(1, username.trim());
            statement.setString(2, password);
            statement.setString(3, fullName == null || fullName.isBlank() ? username.trim() : fullName.trim());
            statement.executeUpdate();
        } catch (SQLException ex) {
            return Optional.empty();
        }
        return authenticate(username.trim(), password);
    }

    // ====== Real data query methods (no hardcoded seed) ======

    public List<Map<String, Object>> getAllVehicles() throws SQLException {
        List<Map<String, Object>> vehicles = new ArrayList<>();
        try (PreparedStatement stmt = connection.prepareStatement("""
            SELECT id, plate, vehicle_type AS type, slot, entry_time,
                   status, COALESCE(fee, 0) AS amount
            FROM tickets
            ORDER BY entry_time DESC
            """)) {
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> v = new LinkedHashMap<>();
                    v.put("id", rs.getString("id"));
                    v.put("plate", rs.getString("plate"));
                    v.put("type", rs.getString("type"));
                    v.put("slot", rs.getString("slot"));
                    LocalDateTime entryTime = rs.getTimestamp("entry_time").toLocalDateTime();
                    v.put("entry", entryTime.toLocalDate().toString() + " " +
                           String.format("%02d:%02d", entryTime.getHour(), entryTime.getMinute()));
                    String dbStatus = rs.getString("status");
                    v.put("status", "ACTIVE".equals(dbStatus) ? "Parked" : "Exited");
                    v.put("amount", Math.round(rs.getDouble("amount")));
                    vehicles.add(v);
                }
            }
        }
        return vehicles;
    }

    public Map<String, Object> getOccupancyData(int totalSlots) throws SQLException {
        List<Map<String, Object>> hourlyData = new ArrayList<>();
        try (PreparedStatement stmt = connection.prepareStatement("""
            SELECT HOUR(entry_time) AS hr, COUNT(*) AS cnt
            FROM tickets
            GROUP BY HOUR(entry_time)
            ORDER BY hr
            """)) {
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> entry = new LinkedHashMap<>();
                    entry.put("hour", String.format("%02d", rs.getInt("hr")));
                    entry.put("value", rs.getInt("cnt"));
                    hourlyData.add(entry);
                }
            }
        }

        int activeCount = 0;
        try (PreparedStatement stmt = connection.prepareStatement(
            "SELECT COUNT(*) AS cnt FROM tickets WHERE status = 'ACTIVE'")) {
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) activeCount = rs.getInt("cnt");
            }
        }

        int rate = totalSlots > 0 ? (int) Math.round((activeCount * 100.0) / totalSlots) : 0;
        Map<String, Object> result = new HashMap<>();
        result.put("occupancyByHour", hourlyData);
        result.put("occupancyRate", rate);
        return result;
    }

    public List<Map<String, Object>> getZonesWithOccupancy() throws SQLException {
        Map<String, Integer> zoneOccupied = new HashMap<>();
        zoneOccupied.put("A", 0);
        zoneOccupied.put("B", 0);
        zoneOccupied.put("C", 0);
        zoneOccupied.put("D", 0);

        try (PreparedStatement stmt = connection.prepareStatement("""
            SELECT LEFT(slot, 1) AS zone_prefix, COUNT(*) AS cnt
            FROM tickets
            WHERE status = 'ACTIVE'
            GROUP BY LEFT(slot, 1)
            """)) {
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    zoneOccupied.put(rs.getString("zone_prefix"), rs.getInt("cnt"));
                }
            }
        }

        String[][] zoneDefs = {
            {"A", "Zone A", "Ground Level", "60"},
            {"B", "Zone B", "Ground Level", "60"},
            {"C", "Zone C", "Level 1", "60"},
            {"D", "Zone D", "Level 2", "60"},
        };

        List<Map<String, Object>> zones = new ArrayList<>();
        for (String[] z : zoneDefs) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", z[0]);
            m.put("name", z[1]);
            m.put("level", z[2]);
            m.put("capacity", Integer.parseInt(z[3]));
            m.put("occupied", zoneOccupied.getOrDefault(z[0], 0));
            zones.add(m);
        }
        return zones;
    }

    public List<Map<String, Object>> getRevenueWeekly() throws SQLException {
        // 1=Sunday .. 7=Saturday in H2 DAY_OF_WEEK
        Map<Integer, Double> dayTotals = new HashMap<>();
        try (PreparedStatement stmt = connection.prepareStatement("""
            SELECT DAY_OF_WEEK(exit_time) AS day_num, SUM(fee) AS total
            FROM tickets
            WHERE status = 'CHECKED_OUT' AND exit_time >= DATEADD('DAY', -7, CURRENT_DATE)
            GROUP BY DAY_OF_WEEK(exit_time)
            ORDER BY day_num
            """)) {
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    dayTotals.put(rs.getInt("day_num"), rs.getDouble("total"));
                }
            }
        }

        String[] dayNames = {"Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"};
        int[] order = {2, 3, 4, 5, 6, 7, 1}; // Mon → Sun
        List<Map<String, Object>> days = new ArrayList<>();
        for (int d : order) {
            Map<String, Object> entry = new LinkedHashMap<>();
            entry.put("day", dayNames[d % 7]);
            entry.put("value", Math.round(dayTotals.getOrDefault(d, 0.0)));
            days.add(entry);
        }
        return days;
    }

    public List<Map<String, Object>> getRevenueByType() throws SQLException {
        List<Map<String, Object>> items = new ArrayList<>();
        try (PreparedStatement stmt = connection.prepareStatement("""
            SELECT vehicle_type AS type, SUM(fee) AS value
            FROM tickets
            WHERE status = 'CHECKED_OUT'
            GROUP BY vehicle_type
            """)) {
            try (ResultSet rs = stmt.executeQuery()) {
                double total = 0;
                List<Map<String, Object>> temp = new ArrayList<>();
                while (rs.next()) {
                    Map<String, Object> item = new LinkedHashMap<>();
                    double val = rs.getDouble("value");
                    item.put("type", rs.getString("type"));
                    item.put("value", Math.round(val));
                    temp.add(item);
                    total += val;
                }
                for (Map<String, Object> item : temp) {
                    double val = ((Number) item.get("value")).doubleValue();
                    item.put("share", total > 0 ? (int) Math.round((val / total) * 100) : 0);
                    items.add(item);
                }
            }
        }
        return items;
    }

    public List<Map<String, Object>> getReportMetrics() throws SQLException {
        long totalSessions = 0;
        int activeCount = 0;
        int totalSlots = 240;
        double avgDurationMinutes = 0;

        try (PreparedStatement stmt = connection.prepareStatement("""
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'ACTIVE' THEN 1 ELSE 0 END) AS active,
                COALESCE(AVG(CASE WHEN status = 'CHECKED_OUT' THEN DATEDIFF('MINUTE', entry_time, exit_time) END), 0) AS avg_dur
            FROM tickets
            """)) {
            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    totalSessions = rs.getLong("total");
                    activeCount = rs.getInt("active");
                    avgDurationMinutes = rs.getDouble("avg_dur");
                }
            }
        }

        int peakOccupancy = totalSlots > 0 ? (int) Math.round((activeCount * 100.0) / totalSlots) : 0;
        double turnoverRate = totalSlots > 0 ? Math.round((totalSessions / (double) totalSlots) * 10.0) / 10.0 : 0;

        String avgDurStr;
        if (avgDurationMinutes > 0) {
            int hours = (int) avgDurationMinutes / 60;
            int mins = (int) avgDurationMinutes % 60;
            avgDurStr = hours > 0 ? hours + "h " + mins + "m" : mins + "m";
        } else {
            avgDurStr = "0m";
        }

        List<Map<String, Object>> metrics = new ArrayList<>();
        metrics.add(Map.of("label", "Total Sessions", "value", formatNumber(totalSessions), "delta", "—", "up", true));
        metrics.add(Map.of("label", "Avg. Duration", "value", avgDurStr, "delta", "—", "up", true));
        metrics.add(Map.of("label", "Peak Occupancy", "value", peakOccupancy + "%", "delta", "—", "up", true));
        metrics.add(Map.of("label", "Turnover Rate", "value", turnoverRate + "x", "delta", "—", "up", true));
        return metrics;
    }

    public List<Map<String, Object>> getSlotsStatus(int count) throws SQLException {
        Set<String> occupiedSlots = new HashSet<>();
        try (PreparedStatement stmt = connection.prepareStatement(
            "SELECT slot FROM tickets WHERE status = 'ACTIVE'")) {
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    occupiedSlots.add(rs.getString("slot"));
                }
            }
        }

        List<Map<String, Object>> slots = new ArrayList<>();
        for (int i = 0; i < count; i++) {
            String row = String.valueOf((char) ('A' + i / 10));
            String num = String.format("%02d", (i % 10) + 1);
            String slotId = row + "-" + num;
            String status = occupiedSlots.contains(slotId) ? "occupied" : "available";
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", slotId);
            m.put("status", status);
            slots.add(m);
        }
        return slots;
    }

    private String formatNumber(long n) {
        if (n >= 1000) return String.format("%,d", n);
        return String.valueOf(n);
    }

    private ParkingTicket mapTicket(ResultSet resultSet) throws SQLException {
        return new ParkingTicket(
                resultSet.getString("id"),
                resultSet.getString("plate"),
                VehicleType.valueOf(resultSet.getString("vehicle_type")),
                resultSet.getString("slot"),
                resultSet.getTimestamp("entry_time").toLocalDateTime(),
                resultSet.getDouble("hourly_rate")
        );
    }

    private Map<String, Object> mapTicketAsMap(ResultSet resultSet) throws SQLException {
        Map<String, Object> item = new HashMap<>();
        item.put("id", resultSet.getString("id"));
        item.put("plate", resultSet.getString("plate"));
        item.put("vehicleType", resultSet.getString("vehicle_type"));
        item.put("slot", resultSet.getString("slot"));
        item.put("entryTime", resultSet.getTimestamp("entry_time").toLocalDateTime().toString());
        item.put("hourlyRate", resultSet.getDouble("hourly_rate"));
        return item;
    }

    @Override
    public void close() throws SQLException {
        connection.close();
    }
}
