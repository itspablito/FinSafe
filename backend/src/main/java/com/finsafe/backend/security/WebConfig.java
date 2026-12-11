package com.finsafe.backend.security;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Aplica la comprobación de dueño (R4) a toda la API. */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    private final PropietarioInterceptor propietarioInterceptor;

    public WebConfig(PropietarioInterceptor propietarioInterceptor) {
        this.propietarioInterceptor = propietarioInterceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(propietarioInterceptor).addPathPatterns("/api/**");
    }
}
