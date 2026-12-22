package be.davidopdebeeck.rcaasapi.application;

import be.davidopdebeeck.rcaasapi.application.observability.ObservabilityConfiguration;
import be.davidopdebeeck.rcaasapi.core.usecase.UseCaseConfiguration;
import be.davidopdebeeck.rcaasapi.drivenadapter.DrivenAdapterConfiguration;
import be.davidopdebeeck.rcaasapi.drivingadapter.DrivingAdapterConfiguration;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.SpringBootConfiguration;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Import;

@SpringBootConfiguration
@EnableAutoConfiguration
@Import({
    DrivingAdapterConfiguration.class,
    UseCaseConfiguration.class,
    DrivenAdapterConfiguration.class,
    ObservabilityConfiguration.class
})
public class RcaasApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(RcaasApiApplication.class, args);
    }
}
