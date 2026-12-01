package fr.miage.blindbattle.service;

import java.util.List;

public record Theme(String id, String name, String category, List<Long> playlistIds) {
    public Theme(String id, String name, String category, long playlistId) {
        this(id, name, category, List.of(playlistId));
    }
}
