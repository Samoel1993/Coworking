
package com.coworking.modules.space.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "space_resources")
public class SpaceResource {

    @EmbeddedId
    private SpaceResourceId id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("spaceId")
    @JoinColumn(name = "space_id", nullable = false)
    private Space space;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId("resourceId")
    @JoinColumn(name = "resource_id", nullable = false)
    private Resource resource;

    @Column(nullable = false)
    private Integer quantity;

    protected SpaceResource() {
    }

    public SpaceResource(
            Space space,
            Resource resource,
            Integer quantity) {

        this.id = new SpaceResourceId(
                space.getId(),
                resource.getId());

        this.space = space;
        this.resource = resource;
        this.quantity = quantity;
    }

    public void updateQuantity(Integer quantity) {
        this.quantity = quantity;
    }

    public SpaceResourceId getId() {
        return id;
    }

    public Space getSpace() {
        return space;
    }

    public Resource getResource() {
        return resource;
    }

    public Integer getQuantity() {
        return quantity;
    }
}
