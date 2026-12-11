package org.openjudy.document.resource;

import com.fasterxml.jackson.databind.JsonNode;
import io.quarkus.runtime.Startup;
import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import org.jboss.logging.Logger;
import org.jboss.resteasy.reactive.RestForm;
import org.jboss.resteasy.reactive.multipart.FileUpload;
import org.openjudy.document.util.PdfExtractor;

import javax.sql.DataSource;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.sql.*;
import java.time.Instant;
import java.util.*;

@Path("/api/v1/documents")
@ApplicationScoped
@Startup
@Produces(MediaType.APPLICATION_JSON)
public class DocumentResource {

    private static final Logger LOG = Logger.getLogger(DocumentResource.class);

    @Inject
    DataSource dataSource;

    private java.nio.file.Path storageDir;

    @PostConstruct
    void init() {
        String configuredDir = System.getenv().getOrDefault("DOCUMENTS_STORAGE_DIR", "/data/documents");
        try {
            storageDir = Paths.get(configuredDir);
            Files.createDirectories(storageDir);
        } catch (Exception e) {
            try {
                storageDir = Paths.get("/tmp/open-judy-documents");
                Files.createDirectories(storageDir);
            } catch (Exception ignored) {}
        }

        try {
            ensureSchema();
        } catch (Exception e) {
            LOG.warnf("Failed to initialize tb_documents schema on startup: %s", e.getMessage());
        }
    }

    private void ensureSchema() throws SQLException {
        try (Connection conn = dataSource.getConnection();
             Statement stmt = conn.createStatement()) {
            stmt.execute("""
                CREATE TABLE IF NOT EXISTS tb_documents (
                    id UUID PRIMARY KEY,
                    title VARCHAR(500) NOT NULL,
                    filename VARCHAR(500) NOT NULL,
                    document_type VARCHAR(100) DEFAULT 'DOCUMENTO PDF',
                    description TEXT,
                    content_text TEXT,
                    page_count INTEGER DEFAULT 1,
                    file_size BIGINT DEFAULT 0,
                    mime_type VARCHAR(100) DEFAULT 'application/pdf',
                    storage_path VARCHAR(1000),
                    sha256_hash VARCHAR(128),
                    case_id UUID NULL,
                    case_number VARCHAR(100) NULL,
                    uploaded_by VARCHAR(255),
                    status VARCHAR(50) DEFAULT 'INDEXADO',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """);
            stmt.execute("CREATE INDEX IF NOT EXISTS idx_documents_case_id ON tb_documents(case_id)");
            stmt.execute("CREATE INDEX IF NOT EXISTS idx_documents_document_type ON tb_documents(document_type)");
            stmt.execute("CREATE INDEX IF NOT EXISTS idx_documents_created_at ON tb_documents(created_at DESC)");
        }
    }

    @POST
    @Consumes(MediaType.MULTIPART_FORM_DATA)
    public Response uploadDocumentMultipart(
            @RestForm("file") FileUpload file,
            @RestForm("title") String title,
            @RestForm("documentType") String documentType,
            @RestForm("description") String description,
            @RestForm("caseId") String caseId,
            @RestForm("caseNumber") String caseNumber,
            @RestForm("processNumber") String processNumber,
            @RestForm("uploadedBy") String uploadedBy,
            @RestForm("contentText") String contentTextOverride
    ) {
        try {
            UUID id = UUID.randomUUID();
            String rawFilename = (file != null && file.fileName() != null && !file.fileName().isBlank())
                    ? file.fileName().trim()
                    : "documento-" + id.toString().substring(0, 8) + ".pdf";
            if (!rawFilename.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
                rawFilename = rawFilename + ".pdf";
            }

            String resolvedTitle = (title != null && !title.isBlank())
                    ? title.trim()
                    : rawFilename.replaceFirst("(?i)\\.pdf$", "").replace('_', ' ');

            String resolvedDocType = (documentType != null && !documentType.isBlank())
                    ? documentType.trim().toUpperCase(Locale.ROOT)
                    : "DOCUMENTO PDF";

            String resolvedDescription = (description != null && !description.isBlank())
                    ? description.trim()
                    : null;

            String resolvedUploadedBy = (uploadedBy != null && !uploadedBy.isBlank())
                    ? uploadedBy.trim()
                    : "Magistrado / Secretaria Judicial";

            UUID resolvedCaseId = parseNullableUuid(caseId);
            String resolvedCaseNumber = firstNonBlank(caseNumber, processNumber);
            if (resolvedCaseId != null && (resolvedCaseNumber == null || resolvedCaseNumber.isBlank())) {
                resolvedCaseNumber = lookupCaseNumber(resolvedCaseId);
            }
            if (resolvedCaseNumber != null && (resolvedCaseNumber.isBlank() || "null".equalsIgnoreCase(resolvedCaseNumber))) {
                resolvedCaseNumber = null;
            }

            byte[] pdfBytes;
            if (file != null && file.uploadedFile() != null && Files.exists(file.uploadedFile())) {
                pdfBytes = Files.readAllBytes(file.uploadedFile());
            } else {
                pdfBytes = PdfExtractor.generateMinimalPdfBytes(resolvedTitle, firstNonBlank(contentTextOverride, resolvedDescription, resolvedTitle));
            }

            java.nio.file.Path targetPath = storageDir.resolve(id + ".pdf");
            Files.write(targetPath, pdfBytes);

            String sha256 = computeSha256(pdfBytes);
            PdfExtractor.ExtractionResult extracted = PdfExtractor.extract(pdfBytes, resolvedTitle, resolvedDescription);
            int pageCount = extracted.pageCount();
            String contentText = extracted.contentText();
            if (contentTextOverride != null && !contentTextOverride.isBlank()) {
                contentText = contentTextOverride.trim() + "\n" + contentText;
            }

            long fileSize = pdfBytes.length;
            String mimeType = "application/pdf";
            Timestamp now = Timestamp.from(Instant.now());

            try (Connection conn = dataSource.getConnection();
                 PreparedStatement ps = conn.prepareStatement("""
                     INSERT INTO tb_documents (
                         id, title, filename, document_type, description, content_text,
                         page_count, file_size, mime_type, storage_path, sha256_hash,
                         case_id, case_number, uploaded_by, status, created_at, updated_at
                     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'INDEXADO', ?, ?)
                 """)) {
                ps.setObject(1, id);
                ps.setString(2, resolvedTitle);
                ps.setString(3, rawFilename);
                ps.setString(4, resolvedDocType);
                ps.setString(5, resolvedDescription);
                ps.setString(6, contentText);
                ps.setInt(7, pageCount);
                ps.setLong(8, fileSize);
                ps.setString(9, mimeType);
                ps.setString(10, targetPath.toString());
                ps.setString(11, sha256);
                if (resolvedCaseId != null) {
                    ps.setObject(12, resolvedCaseId);
                } else {
                    ps.setNull(12, Types.OTHER);
                }
                ps.setString(13, resolvedCaseNumber);
                ps.setString(14, resolvedUploadedBy);
                ps.setTimestamp(15, now);
                ps.setTimestamp(16, now);
                ps.executeUpdate();
            }

            Map<String, Object> created = getDocumentByIdInternal(id, null);
            return Response.status(Response.Status.CREATED).entity(created).build();
        } catch (Exception e) {
            LOG.error("Error uploading PDF document", e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Falha ao processar e armazenar documento PDF: " + e.getMessage()))
                    .build();
        }
    }

    @POST
    @Consumes(MediaType.APPLICATION_JSON)
    public Response createDocumentJson(JsonNode body) {
        try {
            UUID id = UUID.randomUUID();
            String title = getJsonText(body, "title", "Documento Judicial PDF");
            String filename = getJsonText(body, "filename", getJsonText(body, "fileName", "documento-" + id.toString().substring(0, 8) + ".pdf"));
            if (!filename.toLowerCase(Locale.ROOT).endsWith(".pdf")) {
                filename = filename + ".pdf";
            }
            String documentType = getJsonText(body, "documentType", "DOCUMENTO PDF").toUpperCase(Locale.ROOT);
            String description = getJsonText(body, "description", null);
            String contentTextInput = getJsonText(body, "contentText", description);
            String uploadedBy = getJsonText(body, "uploadedBy", "Magistrado / Secretaria Judicial");
            UUID caseId = parseNullableUuid(getJsonText(body, "caseId", null));
            String caseNumber = firstNonBlank(getJsonText(body, "caseNumber", null), getJsonText(body, "processNumber", null));
            if (caseId != null && (caseNumber == null || caseNumber.isBlank())) {
                caseNumber = lookupCaseNumber(caseId);
            }

            byte[] pdfBytes = PdfExtractor.generateMinimalPdfBytes(title, firstNonBlank(contentTextInput, description, title));
            java.nio.file.Path targetPath = storageDir.resolve(id + ".pdf");
            Files.write(targetPath, pdfBytes);

            String sha256 = computeSha256(pdfBytes);
            PdfExtractor.ExtractionResult extracted = PdfExtractor.extract(pdfBytes, title, description);
            String finalContentText = (contentTextInput != null && !contentTextInput.isBlank())
                    ? contentTextInput.trim()
                    : extracted.contentText();
            Timestamp now = Timestamp.from(Instant.now());

            try (Connection conn = dataSource.getConnection();
                 PreparedStatement ps = conn.prepareStatement("""
                     INSERT INTO tb_documents (
                         id, title, filename, document_type, description, content_text,
                         page_count, file_size, mime_type, storage_path, sha256_hash,
                         case_id, case_number, uploaded_by, status, created_at, updated_at
                     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'application/pdf', ?, ?, ?, ?, ?, 'INDEXADO', ?, ?)
                 """)) {
                ps.setObject(1, id);
                ps.setString(2, title);
                ps.setString(3, filename);
                ps.setString(4, documentType);
                ps.setString(5, description);
                ps.setString(6, finalContentText);
                ps.setInt(7, Math.max(1, extracted.pageCount()));
                ps.setLong(8, pdfBytes.length);
                ps.setString(9, targetPath.toString());
                ps.setString(10, sha256);
                if (caseId != null) {
                    ps.setObject(11, caseId);
                } else {
                    ps.setNull(11, Types.OTHER);
                }
                ps.setString(12, caseNumber);
                ps.setString(13, uploadedBy);
                ps.setTimestamp(14, now);
                ps.setTimestamp(15, now);
                ps.executeUpdate();
            }

            Map<String, Object> created = getDocumentByIdInternal(id, null);
            return Response.status(Response.Status.CREATED).entity(created).build();
        } catch (Exception e) {
            LOG.error("Error creating PDF document from JSON", e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Falha ao criar documento PDF: " + e.getMessage()))
                    .build();
        }
    }

    @GET
    public Response listDocuments(
            @QueryParam("q") String q,
            @QueryParam("caseId") String caseId,
            @QueryParam("documentType") String documentType
    ) {
        try {
            List<Map<String, Object>> results = new ArrayList<>();
            UUID filterCaseId = parseNullableUuid(caseId);
            boolean filterUnlinkedOnly = "UNLINKED".equalsIgnoreCase(caseId) || "NONE".equalsIgnoreCase(caseId);
            String filterDocType = (documentType != null && !documentType.isBlank() && !"ALL".equalsIgnoreCase(documentType))
                    ? documentType.trim()
                    : null;
            String trimmedQuery = (q != null && !q.isBlank()) ? q.trim() : null;

            StringBuilder sql = new StringBuilder("""
                SELECT id, title, filename, document_type, description, content_text,
                       page_count, file_size, mime_type, storage_path, sha256_hash,
                       case_id, case_number, uploaded_by, status, created_at, updated_at
                FROM tb_documents
                WHERE 1=1
            """);
            List<Object> params = new ArrayList<>();

            if (filterUnlinkedOnly) {
                sql.append(" AND case_id IS NULL");
            } else if (filterCaseId != null) {
                sql.append(" AND case_id = ?");
                params.add(filterCaseId);
            }

            if (filterDocType != null) {
                sql.append(" AND UPPER(document_type) = UPPER(?)");
                params.add(filterDocType);
            }

            sql.append(" ORDER BY created_at DESC");

            try (Connection conn = dataSource.getConnection();
                 PreparedStatement ps = conn.prepareStatement(sql.toString())) {
                for (int i = 0; i < params.size(); i++) {
                    ps.setObject(i + 1, params.get(i));
                }
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        Map<String, Object> doc = mapRow(rs, trimmedQuery);
                        if (trimmedQuery != null) {
                            int matchCount = (int) doc.getOrDefault("matchCount", 0);
                            if (matchCount > 0) {
                                results.add(doc);
                            }
                        } else {
                            results.add(doc);
                        }
                    }
                }
            }

            if (trimmedQuery != null) {
                results.sort((a, b) -> Integer.compare(
                        (int) b.getOrDefault("matchCount", 0),
                        (int) a.getOrDefault("matchCount", 0)
                ));
            }

            return Response.ok(results).build();
        } catch (Exception e) {
            LOG.error("Error listing documents", e);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Falha ao listar documentos: " + e.getMessage()))
                    .build();
        }
    }

    @GET
    @Path("/{id}")
    public Response getDocument(@PathParam("id") String idStr, @QueryParam("q") String q) {
        UUID id = parseNullableUuid(idStr);
        if (id == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "ID de documento inválido"))
                    .build();
        }
        try {
            Map<String, Object> doc = getDocumentByIdInternal(id, q);
            if (doc == null) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Map.of("error", "Documento não encontrado"))
                        .build();
            }
            return Response.ok(doc).build();
        } catch (Exception e) {
            LOG.errorf(e, "Error fetching document %s", idStr);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Erro ao consultar documento"))
                    .build();
        }
    }

    @GET
    @Path("/{id}/file")
    @Produces("application/pdf")
    public Response streamDocumentFile(@PathParam("id") String idStr) {
        return servePdfBinary(idStr, false);
    }

    @GET
    @Path("/{id}/download")
    @Produces("application/pdf")
    public Response downloadDocumentFile(@PathParam("id") String idStr) {
        return servePdfBinary(idStr, true);
    }

    private Response servePdfBinary(String idStr, boolean attachment) {
        UUID id = parseNullableUuid(idStr);
        if (id == null) {
            return Response.status(Response.Status.BAD_REQUEST).build();
        }
        try {
            Map<String, Object> doc = getDocumentByIdInternal(id, null);
            if (doc == null) {
                return Response.status(Response.Status.NOT_FOUND).build();
            }
            String filename = String.valueOf(doc.getOrDefault("filename", "documento.pdf"))
                    .replace("\"", "");
            String storagePath = (String) doc.get("storagePath");
            byte[] pdfBytes = null;
            if (storagePath != null && !storagePath.isBlank()) {
                java.nio.file.Path p = Paths.get(storagePath);
                if (Files.exists(p)) {
                    pdfBytes = Files.readAllBytes(p);
                }
            }
            if (pdfBytes == null || pdfBytes.length == 0) {
                pdfBytes = PdfExtractor.generateMinimalPdfBytes(
                        (String) doc.get("title"),
                        (String) doc.get("contentText")
                );
            }
            String disposition = (attachment ? "attachment" : "inline") + "; filename=\"" + filename + "\"";
            return Response.ok(pdfBytes, "application/pdf")
                    .header("Content-Disposition", disposition)
                    .header("Accept-Ranges", "bytes")
                    .header("Content-Length", pdfBytes.length)
                    .build();
        } catch (Exception e) {
            LOG.errorf(e, "Error serving PDF binary for %s", idStr);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR).build();
        }
    }

    @PUT
    @Path("/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response updateDocument(@PathParam("id") String idStr, JsonNode body) {
        return updateDocumentInternal(idStr, body);
    }

    @PATCH
    @Path("/{id}")
    @Consumes(MediaType.APPLICATION_JSON)
    public Response patchDocument(@PathParam("id") String idStr, JsonNode body) {
        return updateDocumentInternal(idStr, body);
    }

    private Response updateDocumentInternal(String idStr, JsonNode body) {
        UUID id = parseNullableUuid(idStr);
        if (id == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "ID de documento inválido"))
                    .build();
        }
        try {
            Map<String, Object> existing = getDocumentByIdInternal(id, null);
            if (existing == null) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Map.of("error", "Documento não encontrado"))
                        .build();
            }

            String title = body != null && body.has("title") && !body.get("title").isNull()
                    ? body.get("title").asText().trim()
                    : (String) existing.get("title");
            String documentType = body != null && body.has("documentType") && !body.get("documentType").isNull()
                    ? body.get("documentType").asText().trim().toUpperCase(Locale.ROOT)
                    : (String) existing.get("documentType");
            String description = body != null && body.has("description")
                    ? (body.get("description").isNull() ? null : body.get("description").asText())
                    : (String) existing.get("description");
            String status = body != null && body.has("status") && !body.get("status").isNull()
                    ? body.get("status").asText().trim()
                    : (String) existing.get("status");

            UUID caseId = parseNullableUuid((String) existing.get("caseId"));
            String caseNumber = (String) existing.get("caseNumber");

            if (body != null && body.has("caseId")) {
                if (body.get("caseId").isNull() || body.get("caseId").asText().isBlank() || "null".equalsIgnoreCase(body.get("caseId").asText())) {
                    caseId = null;
                    caseNumber = null;
                } else {
                    caseId = parseNullableUuid(body.get("caseId").asText());
                    if (caseId != null) {
                        String lookedUp = lookupCaseNumber(caseId);
                        if (lookedUp != null && !lookedUp.isBlank()) {
                            caseNumber = lookedUp;
                        }
                    }
                }
            }

            if (body != null && (body.has("caseNumber") || body.has("processNumber"))) {
                JsonNode cnNode = body.has("caseNumber") ? body.get("caseNumber") : body.get("processNumber");
                if (cnNode == null || cnNode.isNull() || cnNode.asText().isBlank() || "null".equalsIgnoreCase(cnNode.asText())) {
                    if (caseId == null) {
                        caseNumber = null;
                    }
                } else {
                    caseNumber = cnNode.asText().trim();
                }
            }

            try (Connection conn = dataSource.getConnection();
                 PreparedStatement ps = conn.prepareStatement("""
                     UPDATE tb_documents
                     SET title = ?,
                         document_type = ?,
                         description = ?,
                         case_id = ?,
                         case_number = ?,
                         status = ?,
                         updated_at = ?
                     WHERE id = ?
                 """)) {
                ps.setString(1, title);
                ps.setString(2, documentType);
                ps.setString(3, description);
                if (caseId != null) {
                    ps.setObject(4, caseId);
                } else {
                    ps.setNull(4, Types.OTHER);
                }
                ps.setString(5, caseNumber);
                ps.setString(6, status);
                ps.setTimestamp(7, Timestamp.from(Instant.now()));
                ps.setObject(8, id);
                ps.executeUpdate();
            }

            Map<String, Object> updated = getDocumentByIdInternal(id, null);
            return Response.ok(updated).build();
        } catch (Exception e) {
            LOG.errorf(e, "Error updating document %s", idStr);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Falha ao atualizar documento: " + e.getMessage()))
                    .build();
        }
    }

    @DELETE
    @Path("/{id}")
    public Response deleteDocument(@PathParam("id") String idStr) {
        UUID id = parseNullableUuid(idStr);
        if (id == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(Map.of("error", "ID de documento inválido"))
                    .build();
        }
        try {
            Map<String, Object> existing = getDocumentByIdInternal(id, null);
            if (existing == null) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity(Map.of("error", "Documento não encontrado"))
                        .build();
            }
            String storagePath = (String) existing.get("storagePath");
            try (Connection conn = dataSource.getConnection();
                 PreparedStatement ps = conn.prepareStatement("DELETE FROM tb_documents WHERE id = ?")) {
                ps.setObject(1, id);
                ps.executeUpdate();
            }
            if (storagePath != null && !storagePath.isBlank()) {
                try {
                    Files.deleteIfExists(Paths.get(storagePath));
                } catch (Exception ignored) {}
            }
            return Response.ok(Map.of("deleted", true, "id", id.toString())).build();
        } catch (Exception e) {
            LOG.errorf(e, "Error deleting document %s", idStr);
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(Map.of("error", "Falha ao excluir documento"))
                    .build();
        }
    }

    private Map<String, Object> getDocumentByIdInternal(UUID id, String query) throws SQLException {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("""
                 SELECT id, title, filename, document_type, description, content_text,
                        page_count, file_size, mime_type, storage_path, sha256_hash,
                        case_id, case_number, uploaded_by, status, created_at, updated_at
                 FROM tb_documents
                 WHERE id = ?
             """)) {
            ps.setObject(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRow(rs, query);
                }
            }
        }
        return null;
    }

    private Map<String, Object> mapRow(ResultSet rs, String query) throws SQLException {
        Map<String, Object> map = new LinkedHashMap<>();
        String id = rs.getObject("id").toString();
        String title = rs.getString("title");
        String filename = rs.getString("filename");
        String documentType = rs.getString("document_type");
        String description = rs.getString("description");
        String contentText = rs.getString("content_text");
        int pageCount = rs.getInt("page_count");
        long fileSize = rs.getLong("file_size");
        String mimeType = rs.getString("mime_type");
        String storagePath = rs.getString("storage_path");
        String sha256Hash = rs.getString("sha256_hash");
        Object caseIdObj = rs.getObject("case_id");
        String caseId = caseIdObj != null ? caseIdObj.toString() : null;
        String caseNumber = rs.getString("case_number");
        String uploadedBy = rs.getString("uploaded_by");
        String status = rs.getString("status");
        Timestamp createdAtTs = rs.getTimestamp("created_at");
        Timestamp updatedAtTs = rs.getTimestamp("updated_at");

        int matchCount = 0;
        String searchSnippet = buildSnippet(contentText, description, title, query);
        if (query != null && !query.isBlank()) {
            matchCount = countMatches(query, title, filename, description, contentText, documentType, sha256Hash, caseNumber);
        }

        map.put("id", id);
        map.put("title", title);
        map.put("filename", filename);
        map.put("fileName", filename);
        map.put("documentType", documentType);
        map.put("description", description);
        map.put("contentText", contentText);
        map.put("pageCount", pageCount);
        map.put("fileSize", fileSize);
        map.put("mimeType", mimeType != null ? mimeType : "application/pdf");
        map.put("storagePath", storagePath);
        map.put("sha256Hash", sha256Hash);
        map.put("caseId", caseId);
        map.put("caseNumber", caseNumber);
        map.put("processNumber", caseNumber);
        map.put("uploadedBy", uploadedBy != null ? uploadedBy : "Magistrado / Secretaria Judicial");
        map.put("status", status != null ? status : "INDEXADO");
        map.put("createdAt", createdAtTs != null ? createdAtTs.toInstant().toString() : Instant.now().toString());
        map.put("updatedAt", updatedAtTs != null ? updatedAtTs.toInstant().toString() : Instant.now().toString());
        map.put("fileUrl", "/api/v1/documents/" + id + "/file");
        map.put("downloadUrl", "/api/v1/documents/" + id + "/download");
        map.put("searchSnippet", searchSnippet);
        map.put("matchCount", matchCount);
        return map;
    }

    private int countMatches(String query, String... fields) {
        String qLower = query.toLowerCase(Locale.ROOT).trim();
        String[] terms = qLower.split("\\s+");
        String combined = String.join(" ", Arrays.stream(fields).filter(Objects::nonNull).toList()).toLowerCase(Locale.ROOT);

        // Ensure all terms appear at least once in the combined document fields
        for (String term : terms) {
            if (!term.isBlank() && !combined.contains(term)) {
                return 0;
            }
        }

        int total = 0;
        for (String term : terms) {
            if (term.isBlank()) continue;
            int idx = 0;
            while ((idx = combined.indexOf(term, idx)) >= 0) {
                total++;
                idx += term.length();
            }
        }
        return total;
    }

    private String buildSnippet(String contentText, String description, String title, String query) {
        String source = firstNonBlank(contentText, description, title, "");
        if (source.isBlank()) {
            return "";
        }
        String normalized = source.replaceAll("\\s+", " ").trim();
        int maxLen = 240;

        if (query != null && !query.isBlank()) {
            String lowerSource = normalized.toLowerCase(Locale.ROOT);
            String[] terms = query.toLowerCase(Locale.ROOT).trim().split("\\s+");
            int matchIdx = lowerSource.indexOf(query.toLowerCase(Locale.ROOT).trim());
            if (matchIdx < 0) {
                for (String term : terms) {
                    if (!term.isBlank()) {
                        matchIdx = lowerSource.indexOf(term);
                        if (matchIdx >= 0) break;
                    }
                }
            }
            if (matchIdx >= 0) {
                int start = Math.max(0, matchIdx - 70);
                int end = Math.min(normalized.length(), start + maxLen);
                String excerpt = normalized.substring(start, end).trim();
                if (start > 0) excerpt = "..." + excerpt;
                if (end < normalized.length()) excerpt = excerpt + "...";
                return excerpt;
            }
        }

        if (normalized.length() <= maxLen) {
            return normalized;
        }
        return normalized.substring(0, maxLen).trim() + "...";
    }

    private String lookupCaseNumber(UUID caseId) {
        try (Connection conn = dataSource.getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT case_number FROM tb_cases WHERE id = ?")) {
            ps.setObject(1, caseId);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return rs.getString("case_number");
                }
            }
        } catch (Exception ignored) {}
        return null;
    }

    private static UUID parseNullableUuid(String raw) {
        if (raw == null || raw.isBlank() || "null".equalsIgnoreCase(raw.trim())) {
            return null;
        }
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static String computeSha256(byte[] data) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        byte[] digest = md.digest(data);
        StringBuilder sb = new StringBuilder(digest.length * 2);
        for (byte b : digest) {
            sb.append(String.format("%02x", b));
        }
        return sb.toString();
    }

    private static String getJsonText(JsonNode node, String field, String defaultValue) {
        if (node != null && node.has(field) && !node.get(field).isNull()) {
            String val = node.get(field).asText();
            if (!val.isBlank() && !"null".equalsIgnoreCase(val)) {
                return val.trim();
            }
        }
        return defaultValue;
    }

    private static String firstNonBlank(String... values) {
        if (values == null) return null;
        for (String v : values) {
            if (v != null && !v.isBlank() && !"null".equalsIgnoreCase(v.trim())) {
                return v.trim();
            }
        }
        return null;
    }
}
