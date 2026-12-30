### Room

One record is: one room.
Delete: maybe

| Field | Type | Required | Why |
|---|---|---|---|
| name | text, 100 | yes | P1 |
| colour | text, 20 | perhaps | assumed |
| floor | whole number | no | |
| building | reference to Building | no | P9 |
| owner | reference to Company of Helpdesk | no | P2 |
| keeper | reference to the person | no | P2 |
| booking | reference to Booking | no | P2 |
| part of | reference to Room | no | P2 |

### Lamp

One record is: one lamp.
Example: the lamp by the door.
Delete: for good

| Field | Type | Required | Why |
|---|---|---|---|
| name | text, 100 | yes | assumed, confirmed |
