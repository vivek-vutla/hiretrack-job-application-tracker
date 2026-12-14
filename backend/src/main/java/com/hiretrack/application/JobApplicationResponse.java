package com.hiretrack.application;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record JobApplicationResponse(
        UUID id,
        String company,
        String jobTitle,
        String jobUrl,
        JobApplicationStatus status,
        LocalDate appliedDate,
        String notes,
        Instant createdAt,
        Instant updatedAt) {

    public static JobApplicationResponse from(JobApplication application) {
        return new JobApplicationResponse(application.getId(), application.getCompany(), application.getJobTitle(),
                application.getJobUrl(), application.getStatus(), application.getAppliedDate(), application.getNotes(),
                application.getCreatedAt(), application.getUpdatedAt());
    }
}
