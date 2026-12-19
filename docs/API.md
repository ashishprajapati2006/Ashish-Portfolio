# HTTP API

**Email-only deployment** — Leave DATABASE_URL unset. The API serves bundled content and uses Resend for contact requests. Success requires a provider ID and returns HTTP 202 with sent set to true. Rate limits reset on restart. The editor, inbox, media uploads and traffic history require optional storage. All database-specific instructions below apply only to the optional storage mode.

Use `/api` on the frontend origin. The portfolio sends JSON unless indicated otherwise. Browser requests never need the server-only proxy credential. Cross-origin browser access to Express is intentionally unavailable. The public health endpoint can also be called directly on the service.

| Method and path | Behavior |
| --- | --- |
| GET /api/health | Confirms the API can query the site table. Returns 200 or 503. |
| GET /api/projects | Published project records. |
| GET /api/achievements | Published achievement records. |
| GET /api/site | Internal server-to-server read of the public site and version. |
| GET /api/media/{id} | Public immutable image or PDF uploaded through the editor. |
| POST /api/views | Plain-text visible path. Increments the counter and returns 204. The client honors Do Not Track. |
| POST /api/contact | Validates and stores a visitor message. Returns 201 for a new record or 200 for a recognized retry. |
| POST /api/admin/login | JSON password. Sets a host-only, HttpOnly, SameSite Strict cookie under /api/admin, secure on HTTPS. |
| GET /api/admin | Authenticated editor data, inbox and counters. |
| GET /api/admin/messages | Authenticated inbox, latest 500 messages. |
| POST /api/admin/save | Authenticated JSON with site and version. A stale update returns 409. |
| POST /api/admin/upload | Authenticated multipart file and type fields. PNG, JPEG, WebP or PDF up to 4,000,000 bytes. |
| POST /api/admin/logout | Revokes the session and expires the cookie. |

## Contact payload

```json
{
  "name": "Visitor Name",
  "email": "visitor@example.org",
  "company": "",
  "opportunity": "General Inquiry",
  "subject": "Project collaboration",
  "message": "Could we discuss a project?",
  "website": ""
}
```

The hidden website field must stay empty. The JSON body limit is 25,000 bytes. The API validates the opportunity against the portfolio options and strips unexpected fields. It rejects control characters in single-line fields. Five attempts are allowed per fixed ten-minute window. The login limit is eight attempts per 15 minutes. A trusted frontend supplies the visitor IP for rate limits, otherwise requests share the local or proxy bucket.

The server derives a key from normalized fields and a ten-minute time bucket. Conflicting inserts reuse the stored result and avoid another notification. Replays across a bucket boundary can create a new record. The UI accepts a confirmed email or stored message. Notification status is independent of storage.

Missing credentials return 401, origin or proxy failures return 403, invalid payloads return 400, oversized bodies return 413, unsupported types return 415, excess attempts return 429 and unavailable services return 503. Admin sessions expire after eight hours. The browser client has a 20-second request timeout. The proxy uses 15 seconds, site reads use 2.2 seconds and notification calls use eight seconds.
