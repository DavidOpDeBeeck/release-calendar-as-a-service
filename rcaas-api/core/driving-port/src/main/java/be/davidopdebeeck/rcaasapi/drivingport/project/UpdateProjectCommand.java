package be.davidopdebeeck.rcaasapi.drivingport.project;

import app.dodb.smd.api.command.Command;
import be.davidopdebeeck.rcaasapi.transferobject.project.ProjectIdTO;
import be.davidopdebeeck.rcaasapi.transferobject.project.release.ReleaseSpecificationTO;

import java.util.List;
import java.util.Optional;

import static java.util.Objects.requireNonNull;

public record UpdateProjectCommand(String projectId, String name, List<ReleaseSpecificationTO> specifications) implements Command<ProjectIdTO> {

    public UpdateProjectCommand {
        requireNonNull(projectId);
        requireNonNull(specifications);
    }

    public Optional<String> getName() {
        return Optional.ofNullable(name);
    }
}
