
package com.coworking.modules.space.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class SpaceResourceId implements Serializable {

    @Column(name = "space_id")
    private UUID spaceId;

    @Column(name = "resource_id")
    private UUID resourceId;

    protected SpaceResourceId() {
    }

    public SpaceResourceId(UUID spaceId, UUID resourceId) {
        this.spaceId = spaceId;
        this.resourceId = resourceId;
    }

    public UUID getSpaceId() {
        return spaceId;
    }

    public UUID getResourceId() {
        return resourceId;
    }

    @Override
    public boolean equals(Object object) {
        if (this == object) {
            return true;
        }

        if (!(object instanceof SpaceResourceId that)) {
            return false;
        }

        return Objects.equals(spaceId, that.spaceId)
                && Objects.equals(resourceId, that.resourceId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(spaceId, resourceId);
    }
}
