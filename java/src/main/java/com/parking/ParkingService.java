package com.parking;

import java.sql.SQLException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class ParkingService {
    private final DatabaseStore store;

    public ParkingService() {
        try {
            this.store = new DatabaseStore();
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to initialize parking database", ex);
        }
    }

    public DatabaseStore getStore() {
        return store;
    }

    public ParkingTicket issueTicket(String plate, VehicleType vehicleType, String slot) {
        ParkingTicket ticket = new ParkingTicket(plate, vehicleType, slot);
        try {
            store.insertTicket(ticket);
            return ticket;
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to save ticket", ex);
        }
    }

    public Optional<ParkingTicket> findActiveByPlate(String plate) {
        try {
            return store.findActiveByPlate(plate);
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to search ticket", ex);
        }
    }

    public TicketReceipt checkout(String ticketId) {
        try {
            Optional<ParkingTicket> existing = store.findActiveById(ticketId);
            if (existing.isEmpty()) {
                throw new IllegalArgumentException("Ticket not found");
            }
            ParkingTicket ticket = existing.get();
            LocalDateTime exitTime = LocalDateTime.now();
            long minutes = Duration.between(ticket.getEntryTime(), exitTime).toMinutes();
            long hours = minutes / 60;
            if (minutes % 60 > 0) {
                hours += 1;
            }
            if (hours < 1) {
                hours = 1;
            }
            double fee = ticket.getHourlyRate() * hours;
            store.checkout(ticketId, exitTime, fee);
            return new TicketReceipt(ticket, exitTime, fee);
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to checkout ticket", ex);
        }
    }

    public List<ParkingTicket> getActiveTickets() {
        try {
            List<ParkingTicket> tickets = new ArrayList<>();
            for (Map<String, Object> item : store.getActiveTickets()) {
                tickets.add(new ParkingTicket(
                        (String) item.get("id"),
                        (String) item.get("plate"),
                        VehicleType.valueOf((String) item.get("vehicleType")),
                        (String) item.get("slot"),
                        LocalDateTime.parse((String) item.get("entryTime")),
                        Double.parseDouble(String.valueOf(item.get("hourlyRate")))
                ));
            }
            return tickets;
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load active tickets", ex);
        }
    }

    public List<Map<String, Object>> getRecentVehicles() {
        try {
            return store.getRecentVehicles();
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load recent vehicles", ex);
        }
    }

    public Map<String, Object> getDashboardSummary(int totalSlots) {
        try {
            return store.getDashboardSummary(totalSlots);
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load dashboard summary", ex);
        }
    }

    public Optional<Map<String, Object>> authenticate(String username, String password) {
        try {
            return store.authenticate(username, password);
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to authenticate", ex);
        }
    }

    public Optional<Map<String, Object>> registerUser(String username, String password, String fullName) {
        try {
            return store.registerUser(username, password, fullName);
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to register user", ex);
        }
    }

    // ====== Real data delegates ======

    public List<Map<String, Object>> getAllVehicles() {
        try {
            return store.getAllVehicles();
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load vehicles", ex);
        }
    }

    public Map<String, Object> getOccupancyData() {
        try {
            return store.getOccupancyData(240);
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load occupancy data", ex);
        }
    }

    public List<Map<String, Object>> getZones() {
        try {
            return store.getZonesWithOccupancy();
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load zones", ex);
        }
    }

    public List<Map<String, Object>> getRevenueWeekly() {
        try {
            return store.getRevenueWeekly();
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load weekly revenue", ex);
        }
    }

    public List<Map<String, Object>> getRevenueByType() {
        try {
            return store.getRevenueByType();
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load revenue by type", ex);
        }
    }

    public List<Map<String, Object>> getPaymentMethods() {
        try {
            return store.getRevenueByType(); // Reuse same logic
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load payment methods", ex);
        }
    }

    public List<Map<String, Object>> getReportMetrics() {
        try {
            return store.getReportMetrics();
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load report metrics", ex);
        }
    }

    public List<Map<String, Object>> getSlotsStatus() {
        try {
            return store.getSlotsStatus(40);
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to load slot status", ex);
        }
    }

    public record TicketReceipt(ParkingTicket ticket, LocalDateTime exitTime, double fee) {
    }
}
