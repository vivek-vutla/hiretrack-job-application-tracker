package com.hiretrack.application;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hiretrack.error.NotFoundException;
import com.hiretrack.user.User;
import com.hiretrack.user.UserRepository;

@Service
@Transactional
public class JobApplicationService {

    private final JobApplicationRepository applicationRepository;
    private final UserRepository userRepository;

    public JobApplicationService(JobApplicationRepository applicationRepository, UserRepository userRepository) {
        this.applicationRepository = applicationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<JobApplicationResponse> list(String email) {
        return applicationRepository.findAllByUser_EmailOrderByAppliedDateDescCreatedAtDesc(email)
                .stream().map(JobApplicationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public JobApplicationResponse get(String email, UUID id) {
        return JobApplicationResponse.from(findOwned(email, id));
    }

    public JobApplicationResponse create(String email, JobApplicationRequest request) {
        User user = userRepository.findByEmail(email).orElseThrow(() -> new NotFoundException("User not found"));
        return JobApplicationResponse.from(applicationRepository.save(new JobApplication(
                user, request.company().trim(), request.jobTitle().trim(), blankToNull(request.jobUrl()),
                request.status(), request.appliedDate(), request.followUpDate(), blankToNull(request.notes()))));
    }

    public JobApplicationResponse update(String email, UUID id, JobApplicationRequest request) {
        JobApplication application = findOwned(email, id);
        application.update(request.company().trim(), request.jobTitle().trim(), blankToNull(request.jobUrl()),
                request.status(), request.appliedDate(), request.followUpDate(), blankToNull(request.notes()));
        return JobApplicationResponse.from(applicationRepository.save(application));
    }

    public void delete(String email, UUID id) {
        applicationRepository.delete(findOwned(email, id));
    }

    private JobApplication findOwned(String email, UUID id) {
        return applicationRepository.findByIdAndUser_Email(id, email)
                .orElseThrow(() -> new NotFoundException("Job application not found"));
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
