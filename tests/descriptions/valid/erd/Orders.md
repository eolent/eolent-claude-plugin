# Orders

### Order

Source table: `shop_order`
Legacy key: id

| Field | Type | Required | Source |
|---|---|---|---|
| customer | reference to Customer | yes | `shop_order.customer_id` |
| total | amount of money, CZK | yes | `shop_order.total` |

### OrderLine

Source table: `shop_orderline`
Legacy key: id

| Field | Type | Required | Source |
|---|---|---|---|
| order | reference to Order | yes | `shop_orderline.order_id` |
| quantity | whole number | yes | `shop_orderline.quantity` |
| note | text, 200 | no | new |
