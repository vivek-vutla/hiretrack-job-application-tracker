package com.hiretrack.application;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record JobApplicationRequest(
        @NotBlank @Size(max = 255) String company,
        @NotBlank @Size(max = 255) String jobTitle,
        @Size(max = 2048)
        @Pattern(regexp = "^$|https?://\\S+$", message = "must be a valid HTTP or HTTPS URL") String jobUrl,
        @NotNull JobApplicationStatus status,
        @NotNull LocalDate appliedDate,
        LocalDate followUpDate,
        @Size(max = 10000) String notes) {
}
