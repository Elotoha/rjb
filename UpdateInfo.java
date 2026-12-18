package fr.elotoha.veille;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import javax.net.ssl.HttpsURLConnection;

final class UpdateInfo {
    private static final String FEED =
        "https://raw.githubusercontent.com/Elotoha/rjb/main/downloads/latest.txt";
    final int code;
    final String name;

    private UpdateInfo(int code, String name) {
        this.code = code;
        this.name = name;
    }

    String downloadUrl() {
        return "https://github.com/Elotoha/rjb/raw/main/downloads/Veille-" + name + ".apk";
    }

    static UpdateInfo read(InputStream input, int installed) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        byte[] buffer = new byte[512];
        int n;
        while ((n = input.read(buffer)) != -1) {
            if (bytes.size() + n > 2048) return null;
            bytes.write(buffer, 0, n);
        }
        return parse(new String(bytes.toByteArray(), StandardCharsets.UTF_8), installed);
    }

    static UpdateInfo parse(String text, int installed) {
        String[] fields = text
            .trim().split("\\r?\\n", 3);
        if (fields.length != 2 || !fields[0].matches("[1-9][0-9]{0,8}")
                || !fields[1].matches("[0-9]{1,4}(\\.[0-9]{1,4}){1,2}")) return null;
        int code = Integer.parseInt(fields[0]);
        if (code <= installed) return null;
        return new UpdateInfo(code, fields[1]);
    }

    static UpdateInfo check(int installed) throws IOException {
        URL url = new URL(FEED + "?minute=" + System.currentTimeMillis() / 60000);
        HttpsURLConnection connection = (HttpsURLConnection) url.openConnection();
        connection.setUseCaches(false);
        connection.setInstanceFollowRedirects(false);
        connection.setConnectTimeout(3500);
        connection.setReadTimeout(3500);
        try {
            if (connection.getResponseCode() != 200) return null;
            try (InputStream input = connection.getInputStream()) {
                return read(input, installed);
            }
        } finally {
            connection.disconnect();
        }
    }
}
