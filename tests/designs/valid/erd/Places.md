# Places

### Room

One record is: one room that can be booked.
Example: Room 12, ten people.
Delete: undoable

| Field | Type | Required | Why |
|---|---|---|---|
| name | text, 100 | yes | P1 |
| seats | whole number | yes | P2 |
| part of | reference to Room | no | P3 |

Room to Room: empty for a room of its own; never in a circle; a room with parts cannot be deleted.
