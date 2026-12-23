package be.davidopdebeeck.rcaasapi.drivingport.project;

import app.dodb.smd.api.query.Query;
import be.davidopdebeeck.rcaasapi.transferobject.project.ProjectTO;

import java.util.Optional;

import static java.util.Objects.requireNonNull;

public record FindProjectByIdQuery(String projectId) implements Query<Optional<ProjectTO>> {

    public FindProjectByIdQuery {
        requireNonNull(projectId);
    }
}
