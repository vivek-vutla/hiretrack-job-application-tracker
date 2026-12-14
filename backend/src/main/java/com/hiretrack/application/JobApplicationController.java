package com.hiretrack.application;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;

@Validated
@RestController
@RequestMapping("/api/applications")
public class JobApplicationController {

    private final JobApplicationService applicationService;

    public JobApplicationController(JobApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @GetMapping
    public List<JobApplicationResponse> list(Authentication authentication) {
        return applicationService.list(authentication.getName());
    }

    @GetMapping("/{id}")
    public JobApplicationResponse get(Authentication authentication, @PathVariable UUID id) {
        return applicationService.get(authentication.getName(), id);
    }

    @PostMapping
    public ResponseEntity<JobApplicationResponse> create(
            Authentication authentication, @Valid @RequestBody JobApplicationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(applicationService.create(authentication.getName(), request));
    }

    @PutMapping("/{id}")
    public JobApplicationResponse update(
            Authentication authentication, @PathVariable UUID id, @Valid @RequestBody JobApplicationRequest request) {
        return applicationService.update(authentication.getName(), id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(Authentication authentication, @PathVariable UUID id) {
        applicationService.delete(authentication.getName(), id);
        return ResponseEntity.noContent().build();
    }
}
