# Customers

### Customer

Source table: `shop_customer`
Joined: `shop_profile` on `customer_id`
Legacy key: id

| Field | Type | Required | Source |
|---|---|---|---|
| name | text, 100 | yes | `shop_customer.name` |
| phone | text, 30 | no | `shop_profile.phone` |
| referrer | reference to Customer | no | `shop_customer.referrer_id` |
