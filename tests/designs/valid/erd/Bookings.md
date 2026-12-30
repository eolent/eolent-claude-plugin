# Bookings

### Booking

One record is: one room taken by one person for one time.
Example: Room 12, Eva Example, 3 March from 9:00 to 10:30.
Delete: never (a booking is cancelled)

| Field | Type | Required | Why |
|---|---|---|---|
| room | reference to Room | yes | B1 |
| bookedBy | reference to a user | yes | B2 |
| from | moment | yes | B1 |
| to | moment | yes | B1 |
| guest | reference to Person of Parties | no | B3 |
| status | one of Booked, Cancelled | yes | B2 |
| note | text, 500 | no | assumed, confirmed |
