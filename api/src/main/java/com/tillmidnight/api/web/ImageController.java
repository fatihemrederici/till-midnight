package com.tillmidnight.api.web;

import com.tillmidnight.api.story.StoryLoader;
import java.time.Duration;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

// Serves the card photos: /stories/first-day/images/bus.jpg
@RestController
public class ImageController {

    // Photos are treated as unchanging: the browser does not ask again for a day.
    private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofDays(1)).cachePublic();

    // A card's photo. 404 if missing.
    @GetMapping("/stories/{chapterId}/images/{file}")
    public ResponseEntity<byte[]> image(@PathVariable String chapterId, @PathVariable String file) {
        // Read the file; 404 if missing.
        return StoryLoader.readImage(chapterId, file)
                .map(bytes -> ResponseEntity.ok().contentType(MediaType.IMAGE_JPEG).cacheControl(CACHE).body(bytes))
                .orElse(ResponseEntity.notFound().build());
    }
}
