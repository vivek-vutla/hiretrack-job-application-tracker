package com.hiretrack.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.hiretrack.error.NotFoundException;
import com.hiretrack.user.User;
import com.hiretrack.user.UserRepository;

@ExtendWith(MockitoExtension.class)
class JobApplicationServiceTest {

    @Mock JobApplicationRepository applicationRepository;
    @Mock UserRepository userRepository;

    @Test
    void createsApplicationForAuthenticatedUser() {
        User user = new User("user@example.com", "hashed-password");
        when(userRepository.findByEmail("user@example.com")).thenReturn(Optional.of(user));
        when(applicationRepository.save(any(JobApplication.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        JobApplicationService service = new JobApplicationService(applicationRepository, userRepository);

        JobApplicationResponse response = service.create("user@example.com", request());

        assertThat(response.company()).isEqualTo("Acme");
        assertThat(response.jobTitle()).isEqualTo("Engineer");
    }

    @Test
    void cannotUpdateApplicationOwnedByAnotherUser() {
        UUID id = UUID.randomUUID();
        when(applicationRepository.findByIdAndUser_Email(id, "other@example.com"))
                .thenReturn(Optional.empty());
        JobApplicationService service = new JobApplicationService(applicationRepository, userRepository);

        assertThatThrownBy(() -> service.update("other@example.com", id, request()))
                .isInstanceOf(NotFoundException.class)
                .hasMessage("Job application not found");
    }

    private JobApplicationRequest request() {
        return new JobApplicationRequest("Acme", "Engineer", "https://acme.example/jobs/1",
                JobApplicationStatus.APPLIED, LocalDate.of(2026, 12, 14), LocalDate.of(2026, 12, 21), "Follow up next week");
    }
}
