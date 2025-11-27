package com.example.oidcdemo.controller;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.Map;

@RestController
public class UserController {

    @GetMapping("/api/user")
    public Map<String, Object> getUser(@AuthenticationPrincipal OidcUser user) {
        Map<String, Object> userInfo = new HashMap<>();

        if (user != null) {
            userInfo.put("name", user.getFullName());
            userInfo.put("email", user.getEmail());
            userInfo.put("picture", user.getPicture());
            userInfo.put("sub", user.getSubject());
            userInfo.put("authenticated", true);
        } else {
            userInfo.put("authenticated", false);
        }

        return userInfo;
    }

    @GetMapping("/api/protected")
    public Map<String, String> getProtectedData() {
        Map<String, String> response = new HashMap<>();
        response.put("message", "This is protected data! You are authenticated.");
        response.put("timestamp", String.valueOf(System.currentTimeMillis()));
        return response;
    }
}
