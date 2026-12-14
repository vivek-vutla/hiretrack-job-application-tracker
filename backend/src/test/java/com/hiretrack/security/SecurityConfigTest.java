package com.hiretrack.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.hiretrack.HealthController;
import com.hiretrack.user.UserRepository;

@WebMvcTest(HealthController.class)
@AutoConfigureMockMvc(addFilters = true)
@Import({SecurityConfig.class, RestSecurityExceptionHandler.class, JwtAuthenticationFilter.class})
class SecurityConfigTest {

    @Autowired MockMvc mockMvc;
    @Autowired ApplicationContext applicationContext;
    @MockitoBean JwtService jwtService;
    @MockitoBean UserRepository userRepository;

    @Test
    void applicationUsesRepositoryBackedUserDetailsServiceInsteadOfGeneratedDefaultUser() {
        assertThat(applicationContext.getBeansOfType(UserDetailsService.class))
                .containsKey("userDetailsService");
        assertThat(applicationContext.containsBean("inMemoryUserDetailsManager")).isFalse();
    }

    @Test
    void healthEndpointIsPublic() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk());
    }

    @Test
    void unprotectedApiRouteRequiresAuthentication() throws Exception {
        mockMvc.perform(get("/api/protected"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentication is required"));
    }
}
