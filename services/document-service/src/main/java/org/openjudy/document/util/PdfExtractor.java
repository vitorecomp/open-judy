package org.openjudy.document.util;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.Inflater;

public final class PdfExtractor {

    private static final Pattern PAGE_OBJECT_PATTERN = Pattern.compile("/Type\\s*/Page\\b(?!s)");
    private static final Pattern PAGES_COUNT_PATTERN = Pattern.compile("/Type\\s*/Pages\\b[^>]*?/Count\\s+(\\d+)", Pattern.DOTALL);
    private static final Pattern HEX_TOKEN_PATTERN = Pattern.compile("<([0-9A-Fa-f\\s]+)>");

    private PdfExtractor() {}

    public record ExtractionResult(int pageCount, String contentText) {}

    public static ExtractionResult extract(byte[] pdfBytes, String fallbackTitle, String fallbackDescription) {
        if (pdfBytes == null || pdfBytes.length == 0) {
            return new ExtractionResult(1, buildFallbackText(fallbackTitle, fallbackDescription));
        }

        String rawLatin1 = new String(pdfBytes, StandardCharsets.ISO_8859_1);
        int pageCount = detectPageCount(rawLatin1);
        String extractedText = extractAllStreamsText(pdfBytes, rawLatin1);

        if (extractedText.isBlank()) {
            extractedText = buildFallbackText(fallbackTitle, fallbackDescription);
        }

        return new ExtractionResult(Math.max(1, pageCount), extractedText.trim());
    }

    private static int detectPageCount(String rawLatin1) {
        int count = 0;
        Matcher m = PAGE_OBJECT_PATTERN.matcher(rawLatin1);
        while (m.find()) {
            count++;
        }
        if (count > 0) {
            return count;
        }
        Matcher countMatcher = PAGES_COUNT_PATTERN.matcher(rawLatin1);
        int maxCount = 0;
        while (countMatcher.find()) {
            try {
                int parsed = Integer.parseInt(countMatcher.group(1));
                if (parsed > maxCount) {
                    maxCount = parsed;
                }
            } catch (NumberFormatException ignored) {}
        }
        return Math.max(1, maxCount);
    }

    private static String extractAllStreamsText(byte[] pdfBytes, String rawLatin1) {
        StringBuilder fullText = new StringBuilder();
        int searchFrom = 0;

        while (searchFrom < rawLatin1.length()) {
            int streamIdx = rawLatin1.indexOf("stream", searchFrom);
            if (streamIdx < 0) {
                break;
            }
            // Verify "stream" is not part of "endstream"
            if (streamIdx >= 3 && rawLatin1.startsWith("end", streamIdx - 3)) {
                searchFrom = streamIdx + 6;
                continue;
            }

            int dataStart = streamIdx + 6;
            if (dataStart < pdfBytes.length && pdfBytes[dataStart] == '\r') {
                dataStart++;
            }
            if (dataStart < pdfBytes.length && pdfBytes[dataStart] == '\n') {
                dataStart++;
            }

            int endStreamIdx = rawLatin1.indexOf("endstream", dataStart);
            if (endStreamIdx < 0) {
                break;
            }

            int dataEnd = endStreamIdx;
            while (dataEnd > dataStart && (pdfBytes[dataEnd - 1] == '\n' || pdfBytes[dataEnd - 1] == '\r')) {
                dataEnd--;
            }

            if (dataEnd > dataStart) {
                byte[] streamBytes = new byte[dataEnd - dataStart];
                System.arraycopy(pdfBytes, dataStart, streamBytes, 0, streamBytes.length);

                // Check dictionary before stream to see if it's an image/font stream we should skip
                int dictStart = Math.max(0, streamIdx - 300);
                String dictHeader = rawLatin1.substring(dictStart, streamIdx);
                boolean isNonTextStream = dictHeader.contains("/Subtype/Image")
                        || dictHeader.contains("/Subtype /Image")
                        || dictHeader.contains("/Subtype/Form")
                        || dictHeader.contains("/FontFile");

                if (!isNonTextStream) {
                    String decodedContent = decodeStreamBytes(streamBytes, dictHeader.contains("FlateDecode"));
                    if (decodedContent != null && !decodedContent.isBlank()) {
                        String parsedOps = parsePdfTextOperators(decodedContent);
                        if (!parsedOps.isBlank()) {
                            if (fullText.length() > 0) {
                                fullText.append("\n");
                            }
                            fullText.append(parsedOps.trim());
                        }
                    }
                }
            }

            searchFrom = endStreamIdx + 9;
        }

        // If no stream text was found, also check top-level uncompressed BT...ET blocks
        if (fullText.isEmpty() && rawLatin1.contains("BT") && rawLatin1.contains("ET")) {
            String fallbackOps = parsePdfTextOperators(rawLatin1);
            if (!fallbackOps.isBlank()) {
                fullText.append(fallbackOps.trim());
            }
        }

        return fullText.toString()
                .replaceAll("[ \\t]+", " ")
                .replaceAll("\\n{3,}", "\n\n")
                .trim();
    }

    private static String decodeStreamBytes(byte[] streamBytes, boolean flateHint) {
        if (flateHint) {
            byte[] inflated = tryInflate(streamBytes, false);
            if (inflated == null) {
                inflated = tryInflate(streamBytes, true);
            }
            if (inflated != null) {
                return new String(inflated, StandardCharsets.ISO_8859_1);
            }
        }
        // Try inflating anyway in case FlateDecode was indirect
        byte[] inflated = tryInflate(streamBytes, false);
        if (inflated != null && inflated.length > 0) {
            return new String(inflated, StandardCharsets.ISO_8859_1);
        }
        return new String(streamBytes, StandardCharsets.ISO_8859_1);
    }

    private static byte[] tryInflate(byte[] data, boolean nowrap) {
        Inflater inflater = new Inflater(nowrap);
        try {
            inflater.setInput(data);
            ByteArrayOutputStream out = new ByteArrayOutputStream(Math.max(1024, data.length * 2));
            byte[] buf = new byte[4096];
            int loops = 0;
            while (!inflater.finished() && loops++ < 10000) {
                int count = inflater.inflate(buf);
                if (count > 0) {
                    out.write(buf, 0, count);
                } else if (inflater.needsInput() || inflater.needsDictionary()) {
                    break;
                }
            }
            return out.size() > 0 ? out.toByteArray() : null;
        } catch (Exception e) {
            return null;
        } finally {
            inflater.end();
        }
    }

    private static String parsePdfTextOperators(String streamContent) {
        StringBuilder out = new StringBuilder();
        int len = streamContent.length();
        int i = 0;
        boolean inTextObject = !streamContent.contains("BT");

        while (i < len) {
            if (!inTextObject) {
                int bt = streamContent.indexOf("BT", i);
                if (bt < 0) break;
                inTextObject = true;
                i = bt + 2;
                continue;
            }

            char c = streamContent.charAt(i);

            // Check for ET (end of text object)
            if (c == 'E' && i + 1 < len && streamContent.charAt(i + 1) == 'T'
                    && (i == 0 || !Character.isLetterOrDigit(streamContent.charAt(i - 1)))
                    && (i + 2 >= len || !Character.isLetterOrDigit(streamContent.charAt(i + 2)))) {
                inTextObject = false;
                if (out.length() > 0 && out.charAt(out.length() - 1) != '\n') {
                    out.append('\n');
                }
                i += 2;
                continue;
            }

            // Check for line-positioning operators Td, TD, T*
            if (c == 'T' && i + 1 < len) {
                char next = streamContent.charAt(i + 1);
                if ((next == 'd' || next == 'D' || next == '*')
                        && (i == 0 || Character.isWhitespace(streamContent.charAt(i - 1)))) {
                    if (out.length() > 0 && out.charAt(out.length() - 1) != '\n' && out.charAt(out.length() - 1) != ' ') {
                        out.append(' ');
                    }
                    i += 2;
                    continue;
                }
            }

            // Literal string (...)
            if (c == '(') {
                StringBuilder literal = new StringBuilder();
                int depth = 1;
                i++;
                while (i < len && depth > 0) {
                    char ch = streamContent.charAt(i);
                    if (ch == '\\' && i + 1 < len) {
                        char esc = streamContent.charAt(i + 1);
                        if (esc >= '0' && esc <= '7') {
                            StringBuilder oct = new StringBuilder();
                            oct.append(esc);
                            i += 2;
                            int k = 0;
                            while (i < len && k < 2 && streamContent.charAt(i) >= '0' && streamContent.charAt(i) <= '7') {
                                oct.append(streamContent.charAt(i));
                                i++;
                                k++;
                            }
                            try {
                                literal.append((char) Integer.parseInt(oct.toString(), 8));
                            } catch (NumberFormatException ignored) {}
                            continue;
                        } else {
                            switch (esc) {
                                case 'n' -> literal.append('\n');
                                case 'r' -> literal.append('\r');
                                case 't' -> literal.append('\t');
                                case 'b' -> literal.append('\b');
                                case 'f' -> literal.append('\f');
                                case '(' -> literal.append('(');
                                case ')' -> literal.append(')');
                                case '\\' -> literal.append('\\');
                                default -> literal.append(esc);
                            }
                            i += 2;
                            continue;
                        }
                    } else if (ch == '(') {
                        depth++;
                        literal.append(ch);
                    } else if (ch == ')') {
                        depth--;
                        if (depth > 0) {
                            literal.append(ch);
                        }
                    } else {
                        literal.append(ch);
                    }
                    i++;
                }
                String decoded = decodePdfString(literal.toString());
                if (!decoded.isEmpty()) {
                    out.append(decoded);
                }
                continue;
            }

            // Hex string <...> inside text block
            if (c == '<' && (i + 1 < len && streamContent.charAt(i + 1) != '<')) {
                int close = streamContent.indexOf('>', i + 1);
                if (close > i + 1) {
                    String hex = streamContent.substring(i + 1, close).replaceAll("\\s+", "");
                    if (hex.matches("[0-9A-Fa-f]+")) {
                        String decoded = decodeHexPdfString(hex);
                        if (!decoded.isBlank()) {
                            out.append(decoded);
                        }
                    }
                    i = close + 1;
                    continue;
                }
            }

            i++;
        }

        return out.toString();
    }

    private static String decodePdfString(String raw) {
        if (raw.length() >= 2 && raw.charAt(0) == '\u00FE' && raw.charAt(1) == '\u00FF') {
            byte[] bytes = raw.substring(2).getBytes(StandardCharsets.ISO_8859_1);
            return new String(bytes, StandardCharsets.UTF_16BE);
        }
        return raw;
    }

    private static String decodeHexPdfString(String hex) {
        if (hex.length() % 2 != 0) {
            hex = hex + "0";
        }
        byte[] bytes = new byte[hex.length() / 2];
        for (int i = 0; i < bytes.length; i++) {
            bytes[i] = (byte) Integer.parseInt(hex.substring(i * 2, i * 2 + 2), 16);
        }
        if (bytes.length >= 2 && (bytes[0] & 0xFF) == 0xFE && (bytes[1] & 0xFF) == 0xFF) {
            return new String(bytes, 2, bytes.length - 2, StandardCharsets.UTF_16BE);
        }
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            int v = b & 0xFF;
            if (v >= 32 && v <= 126 || v >= 160) {
                sb.append((char) v);
            }
        }
        return sb.toString();
    }

    private static String buildFallbackText(String title, String description) {
        List<String> parts = new ArrayList<>();
        if (title != null && !title.isBlank()) {
            parts.add(title.trim());
        }
        if (description != null && !description.isBlank()) {
            parts.add(description.trim());
        }
        return parts.isEmpty() ? "Documento PDF indexado no acervo digital do Tribunal." : String.join(" — ", parts);
    }

    public static byte[] generateMinimalPdfBytes(String title, String bodyText) {
        String safeTitle = sanitizePdfLiteral(title != null ? title : "Documento Judicial");
        String safeBody = sanitizePdfLiteral(bodyText != null ? bodyText : "");
        String contentStream = "BT /F1 14 Tf 50 760 Td (" + safeTitle + ") Tj 0 -24 Td /F1 11 Tf (" + safeBody + ") Tj ET";
        String pdf = "%PDF-1.4\n"
                + "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n"
                + "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n"
                + "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n"
                + "4 0 obj << /Length " + contentStream.length() + " >>\nstream\n"
                + contentStream + "\nendstream\nendobj\n"
                + "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n"
                + "xref\n0 6\n0000000000 65535 f \n"
                + "trailer << /Size 6 /Root 1 0 R >>\nstartxref\n0\n%%EOF\n";
        return pdf.getBytes(StandardCharsets.ISO_8859_1);
    }

    private static String sanitizePdfLiteral(String text) {
        if (text == null) return "";
        String cleaned = text.replace('\n', ' ').replace('\r', ' ');
        if (cleaned.length() > 300) {
            cleaned = cleaned.substring(0, 300);
        }
        return cleaned.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)");
    }
}
