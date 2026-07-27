package com.parking;

import java.time.LocalDateTime;
import java.util.UUID;

public class ParkingTicket {
    private final String id;
    private final String plate;
    private final VehicleType vehicleType;
    private final String slot;
    private final LocalDateTime entryTime;
    private final double hourlyRate;

    public ParkingTicket(String plate, VehicleType vehicleType, String slot) {
        this("PK-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(), plate, vehicleType, slot, LocalDateTime.now(), calculateRate(vehicleType));
    }

    public ParkingTicket(String id, String plate, VehicleType vehicleType, String slot, LocalDateTime entryTime, double hourlyRate) {
        this.id = id;
        this.plate = plate.toUpperCase();
        this.vehicleType = vehicleType;
        this.slot = slot;
        this.entryTime = entryTime;
        this.hourlyRate = hourlyRate;
    }

    private static double calculateRate(VehicleType vehicleType) {
        return switch (vehicleType) {
            case SUV -> 60.0;
            case TRUCK -> 120.0;
            case BIKE -> 20.0;
            default -> 40.0;
        };
    }

    public String getId() {
        return id;
    }

    public String getPlate() {
        return plate;
    }

    public VehicleType getVehicleType() {
        return vehicleType;
    }

    public String getSlot() {
        return slot;
    }

    public LocalDateTime getEntryTime() {
        return entryTime;
    }

    public double getHourlyRate() {
        return hourlyRate;
    }
}
