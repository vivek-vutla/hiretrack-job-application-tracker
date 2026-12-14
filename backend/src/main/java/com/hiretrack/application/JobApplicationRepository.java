package com.hiretrack.application;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface JobApplicationRepository extends JpaRepository<JobApplication, UUID> {

    List<JobApplication> findAllByUser_EmailOrderByAppliedDateDescCreatedAtDesc(String email);

    Optional<JobApplication> findByIdAndUser_Email(UUID id, String email);
}
