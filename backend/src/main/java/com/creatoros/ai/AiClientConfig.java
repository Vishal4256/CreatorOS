package com.creatoros.ai;

import java.net.http.HttpClient;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/**
 * Configures isolated HTTP clients with explicit connect and response timeouts for AI providers.
 */
@Configuration
public class AiClientConfig {

    @Bean
    @Qualifier("geminiRestClient")
    public RestClient geminiRestClient(AiProperties properties) {
        int connectSeconds = Math.max(1, properties.getConnectTimeoutSeconds());
        int responseSeconds = Math.max(1, properties.getResponseTimeoutSeconds());

        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(connectSeconds))
                .build();

        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(responseSeconds));

        return RestClient.builder()
                .baseUrl(properties.getGemini().getBaseUrl())
                .requestFactory(requestFactory)
                .build();
    }
}
