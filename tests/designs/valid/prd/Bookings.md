# Bookings

Who has which room and when.

## Requirements

- **B1.** Two bookings of one room never overlap, not even
  by a minute. (From: case 2, answer)
- **B2.** A person cancels only their own booking. (From: answer)
- **B3.** A booking may name one outside guest. (From: assumed, confirmed)

## Statuses

### Booking

| From | To | Who | What happens |
|---|---|---|---|
| - | Booked | a colleague | the room is taken |
| Booked | Cancelled | the person who booked | the room is free |

Final: Cancelled
