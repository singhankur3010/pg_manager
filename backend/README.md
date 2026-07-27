# Raj Homes — Backend (Node + Express + Sequelize + MySQL)

## 1. Create the database
```sql
CREATE DATABASE raj_homes;
```

## 2. Configure environment
```bash
cp .env.example .env
# edit .env with your MySQL username/password
```

## 3. Install dependencies
```bash
npm install
```

## 4. Seed the bootstrap room list
Creates rooms `001–009`, `101–113`, `201–213`, `301–313` (48 rooms total) with
realistic default rent/rate values, and runs `sequelize.sync()` to create all
tables. This is a one-time bootstrap — once seeded, rooms are fully managed
(create/edit/delete) from the **Manage Rooms** screen, so re-running this is
always safe (it never overwrites an existing room).
```bash
npm run seed
```

## 5. Run the server
```bash
npm run dev     # with nodemon, auto-restarts on changes
# or
npm start
```

API will be live at `http://localhost:5000/api`. Uploaded documents are
written to `backend/uploads/` (git-ignored) and are **never served as static
files** — they're only reachable through the `/api/documents` controller.

## API Reference

### Rooms
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/rooms` | List all rooms with their current tenant (if occupied) |
| GET | `/api/rooms/:id` | Room detail + current tenant (with documents) + full bill history |
| POST | `/api/rooms` | Create a new room `{ room_number, floor, rent, rate_per_unit }` |
| PUT | `/api/rooms/:id` | Update any of `room_number`, `floor`, `rent`, `rate_per_unit` |
| DELETE | `/api/rooms/:id` | Delete a room — **blocked (409)** if the room has ever had a tenant, to protect historical tenant/bill records |

### Tenants
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/tenants` | Move a tenant into a room (multipart form — see below) |
| POST | `/api/tenants/:id/documents` | Attach more documents to an existing tenant |
| POST | `/api/tenants/:id/checkout` | Move a tenant out without a replacement |
| GET | `/api/tenants/:id` | Tenant detail + bill history + documents |
| GET | `/api/tenants/room/:roomId/history` | Every tenant (past & current) who has lived in a room |

**POST /api/tenants** is `multipart/form-data`:
| Field | Type | Required | Notes |
|---|---|---|---|
| `room_id` | number | yes | Must reference an existing room |
| `name` | string | yes | 2–100 chars, letters/spaces only |
| `phone` | string | yes | 10-digit Indian mobile number |
| `email` | string | no | Valid email format if provided |
| `id_proof_number` | string | no | |
| `address` | string | no | |
| `move_in_date` | date | yes | ISO format |
| `initial_meter_reading` | number | yes | ≥ 0 |
| `aadhaar` | file(s) | no | Up to **2** files |
| `security_receipt` | file | no | Up to **1** file |

Every file field accepts **PDF, JPG, JPEG, or PNG only**, up to **5MB each**
(configurable via `MAX_UPLOAD_MB` in `.env`). Invalid type/size/count is
rejected with a clear message before anything touches the database or disk.

### Electricity Bills
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/bills` | Enter a new meter reading; auto-calculates units & amount |
| GET | `/api/bills/room/:roomId` | Full bill history for a room (across all tenants) |
| GET | `/api/bills/tenant/:tenantId` | Bill history for a specific tenant |
| GET | `/api/bills/meter-sheet?month=YYYY-MM` | **Dynamic** meter-reading sheet data for every room currently in the database, grouped by floor |

The bill logic: `units_consumed = current_reading − previous_reading`,
`amount = units_consumed × room.rate_per_unit`. The first reading for a new
tenant is compared against their `initial_meter_reading`; every reading after
that is compared against their own last reading.

`/api/bills/meter-sheet` builds its response by querying `Room.findAll()` at
request time — there is no hardcoded room count or layout anywhere in that
code path. Add or remove rooms via Manage Rooms and the sheet reflects it
immediately.

### Documents
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/documents/:id` | Document metadata |
| GET | `/api/documents/:id/view` | Stream the file inline (for in-browser preview) |
| GET | `/api/documents/:id/download` | Force a file download |

## Validation
All create/update endpoints run through `express-validator` chains
(`validators/`) before hitting a controller — required fields, correct types,
number ranges, date formats, and uniqueness checks (e.g. room number) are all
enforced server-side, independent of whatever the frontend does. Failed
validation returns:
```json
{ "success": false, "message": "...", "errors": { "field_name": "message" } }
```
